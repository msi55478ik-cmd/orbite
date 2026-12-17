import { useContext, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, Clock3, ShieldCheck, Undo2, X } from "lucide-react";
import { api, ApiError, StoreContext, type Bot, type Message, type OptionCardData } from "@/state/store";
import { shareLearnedSkillsMode } from "@/lib/feature-flags";
import { cn } from "@/lib/cn";
import { activeLocale, t, tFromServer } from "@/lib/i18n";
import { setPointedContext } from "@/lib/pointed-ask";
import { tapHaptic } from "@/lib/haptics";
import type { LocaleKey } from "@/locales";
import { SkillRequestPreview } from "@/components/SkillRequestPreview";
import { approvalDetailText, composioActionPhrase, outboundSummary } from "@/lib/approval-summary";
import { niceDate, niceTime, scheduleLabel } from "@/lib/schedule-label";
import { cronPresetText, cronText } from "@/lib/cron-text";
import { PROFILE_REQUEST_FIELDS, type ProfileRequestField } from "../../shared/profile-request";
import { RESERVED_MCP_NAMES } from "../../shared/mcp-name";
import type { RoutineRequestSchedule } from "../../shared/routine-request";
import { isSkillSwitchAction, type SkillShareRecord } from "../../shared/skill-request";
import { cardAutomation } from "@/lib/automations";
import { useOwnerOrAdmin } from "@/lib/use-owner-or-admin";
import { useCloudGuest } from "@/lib/cloud-guest";
import { yourComputerAsk } from "@/lib/your-computer";
import { computerAskWords } from "@/lib/computer-ask";
import { mcpRequestActionLabel } from "@/lib/mcp-request-label";
import { TriggerCard } from "./TriggerCard";
import { approvalGuarded } from "@/lib/approval-groups";
import { approvalContext } from "@/lib/approval-context";
import { OrbitalSignButton } from "./PendingApproval";
import { askPrimary } from "./AskCard";
import { CardHint } from "./CardHint";

interface ToolLabels {
  [tool: string]: LocaleKey;
}

/** Geste signature des approbations : glisser à droite autorise une fois,
 * à gauche refuse — les boutons restent. Les actions sensibles (paiement,
 * envoi, suppression) ne se décident jamais au glissement : il faut lire. */
function SwipeApproval({ threadId, requestId, tool, detail, children }: {
  threadId?: string; requestId: string; tool: string; detail: string; children: ReactNode;
}) {
  const store = useContext(StoreContext);
  const cardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startX: number; dx: number } | null>(null);
  const [armed, setArmed] = useState<"allow" | "deny" | null>(null);
  const guarded = approvalGuarded({ tool, detail } as Parameters<typeof approvalGuarded>[0]);
  if (!threadId || guarded || !store) return <>{children}</>;
  const decide = (behavior: "allow" | "deny") => {
    tapHaptic(behavior === "allow" ? 70 : 90);
    store.dispatch({ type: "decideRequest", threadId, requestId, behavior, message: behavior === "deny" ? "Denied by the user." : undefined });
  };
  const onPointerDown = (event: ReactPointerEvent) => {
    if ((event.target as Element).closest("button, a, input, textarea, select")) return;
    drag.current = { startX: event.clientX, dx: 0 };
    if (cardRef.current) cardRef.current.style.transition = "none";
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    const state = drag.current;
    if (!state || !cardRef.current) return;
    state.dx = Math.max(-140, Math.min(140, event.clientX - state.startX));
    cardRef.current.style.transform = `translateX(${state.dx}px)`;
    setArmed(state.dx >= 90 ? "allow" : state.dx <= -90 ? "deny" : null);
  };
  const end = () => {
    const state = drag.current;
    drag.current = null;
    setArmed(null);
    if (cardRef.current) {
      cardRef.current.style.transition = "transform 200ms cubic-bezier(0.2, 0, 0, 1)";
      cardRef.current.style.transform = "";
    }
    if (state && state.dx >= 90) decide("allow");
    else if (state && state.dx <= -90) decide("deny");
  };
  return (
    <div className="relative w-full overflow-hidden rounded-[18px]" data-swipe-approval="">
      <div aria-hidden="true" className={cn("absolute inset-0 flex items-center justify-between px-4 text-[13px] font-bold transition-opacity", armed ? "opacity-100" : "opacity-60")}>
        <span className="text-success">{t("approval.swipe.allow")}</span>
        <span className="text-danger">{t("approval.swipe.deny")}</span>
      </div>
      <div ref={cardRef} className="relative touch-pan-y bg-app" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={end} onPointerCancel={end}>
        {children}
      </div>
    </div>
  );
}

const ROUTINE_SETTLED_LABEL = {
  create: "approval.status.routineScheduled",
  update: "approval.status.routineUpdated",
  pause: "approval.status.routinePaused",
  resume: "approval.status.routineResumed",
  run_now: "approval.status.routineRunQueued",
  delete: "approval.status.routineDeleted",
} as const;

const SKILL_SETTLED_LABEL = {
  create: "approval.status.skillEnabled",
  update: "approval.status.skillUpdated",
  rename: "approval.status.skillUpdated",
  enable: "approval.status.skillTurnedOn",
  disable: "approval.status.skillTurnedOff",
  delete: "approval.status.skillDeleted",
} as const;

/** Schedules and webhooks alike are "automations" to a person. */
const AUTOMATION_APPLIED_LINE = {
  create: "approval.applied.automation.create",
  update: "approval.applied.automation.update",
  pause: "approval.applied.automation.pause",
  resume: "approval.applied.automation.resume",
  run_now: "approval.applied.automation.runNow",
  delete: "approval.applied.automation.delete",
} as const;
const WAIT_APPLIED_LINE = {
  waiting: "approval.applied.wait",
  fired: "approval.applied.waitFired",
  expired: "approval.applied.waitExpired",
  cancelled: "approval.applied.waitCancelled",
} as const;

const SKILL_APPLIED_LINE = {
  create: "approval.applied.skill.create",
  update: "approval.applied.skill.update",
  rename: "approval.applied.skill.update",
  enable: "approval.applied.skill.enable",
  disable: "approval.applied.skill.disable",
  delete: "approval.applied.skill.delete",
} as const;

const PROFILE_FIELD_LABEL: Record<ProfileRequestField, LocaleKey> = {
  name: "approval.applied.field.name",
  title: "approval.applied.field.title",
  description: "approval.applied.field.description",
  soul: "approval.applied.field.soul",
  cwd: "approval.applied.field.cwd",
  notifications: "approval.applied.field.notifications",
  speakReplies: "approval.applied.field.speakReplies",
};

/** A routine card no one answered is from before Triggers v2 applied changes on their own: nothing can confirm it now. */
const staleRoutineCard = (card: OptionCardData) => Boolean(card.routineRequest && !card.answered);

/** Cards whose server-written title and first option say what approving does. */
export const titledCard = (card: OptionCardData | undefined) =>
  Boolean(card?.teamSetupRequest || card?.mcpRequest || card?.lendingLift || isSkillSwitchAction(card?.skillRequest?.action) || card?.skillRequest?.allBots);

export function titledCardAction(card: OptionCardData): string {
  if (card.mcpRequest) return mcpRequestActionLabel(card.mcpRequest.action);
  if (card.teamSetupRequest) return t(card.teamSetupRequest.deletion ? "approval.action.deleteBot" : "approval.action.applySetup");
  return card.options[0] ?? t("approval.action.confirm");
}

export function approvalCardOutcome(card: OptionCardData): string | undefined {
  const isProposal = Boolean(card.routineRequest || card.skillRequest || card.profileRequest || card.modelRequest || titledCard(card));
  if (card.expired === true || staleRoutineCard(card)) return t(isProposal || !card.tool ? "approval.status.expired" : "approval.status.timedOut");
  if (!card.answered) return undefined;
  if (card.undone === true) return t("approval.status.undone");
  if (card.answered !== "allow") return isProposal ? t("approval.status.cancelled") : t("approval.status.denied");
  if (card.teamSetupRequest) return t(card.teamSetupRequest.deletion ? "approval.status.botDeleted" : "approval.status.teamApplied");
  const routineAction = card.routineRequest?.operation.action;
  if (routineAction) return t(ROUTINE_SETTLED_LABEL[routineAction]);
  const skillAction = card.skillRequest?.action;
  if (card.skillRequest?.teammates) return t("approval.status.teammateSkills");
  if (skillAction) return t(SKILL_SETTLED_LABEL[skillAction]);
  if (card.profileRequest) return t("approval.status.profileUpdated");
  if (card.modelRequest) return t("approval.status.modelChanged");
  if (card.routineRequest) return t("approval.status.routineConfirmed");
  if (card.skillRequest) return t("approval.status.skillConfirmed");
  return t("approval.status.allowed");
}

export function toolLabel(tool?: string): string {
  if (!tool) return t("approval.tool.takeAction");
  // MCP tool names are `mcp__<server>__<name>`; a server name may itself carry underscores, so the server is the
  // second `__`-split segment and everything after it is the tool.
  const mcp = tool.startsWith("mcp__") ? tool.split("__") : undefined;
  const server = mcp?.[1];
  const action = (mcp ? mcp.slice(2).join("__") : tool).replace(/_/g, " ");
  const nice: ToolLabels = {
    Bash: "approval.tool.runCommand",
    Read: "approval.tool.readFile",
    Write: "approval.tool.writeFile",
    Edit: "approval.tool.editFile",
    WebFetch: "approval.tool.fetchWebPage",
    WebSearch: "approval.tool.searchWeb",
    schedule_routine: "approval.tool.scheduleRoutine",
    manage_routine: "approval.tool.changeRoutine",
    stage_skill: "approval.tool.enableSkill",
    update_skill: "approval.tool.updateSkill",
    update_profile: "approval.tool.updateProfile",
    // ACP drivers may send the protocol's toolCall kind as the tool, so every kind maps to a phrase ("shell" is
    // execute; "tool" is no kind at all).
    shell: "approval.tool.runCommand",
    edit: "approval.tool.editFile",
    read: "approval.tool.readFile",
    fetch: "approval.tool.fetchWebPage",
    delete: "approval.tool.deleteFile",
    think: "approval.tool.think",
    other: "approval.tool.takeAction",
    tool: "approval.tool.useTool",
  };
  const key = nice[tool];
  if (key) return t(key);
  // A custom MCP server's tools read like the app's own unless the card names the server asking.
  const phrase = mcp ? composioActionPhrase(mcp.slice(2).join("__")) ?? action : action;
  return server && !RESERVED_MCP_NAMES.has(server) ? `${server} · ${phrase}` : phrase;
}

function plainWhen(schedule: RoutineRequestSchedule): string {
  if (schedule.type === "once") {
    return new Date(schedule.at).toDateString() === new Date().toDateString()
      ? t("approval.applied.today", { time: niceTime(schedule.at) })
      : `${niceDate(schedule.at)}, ${niceTime(schedule.at)}`;
  }
  if (schedule.type === "cron") {
    return cronPresetText(schedule) ? cronText(schedule) : "";
  }
  if (schedule.type === "interval") return scheduleLabel({ ...schedule, anchorAt: schedule.anchorAt ?? 0 });
  if (schedule.type === "limit_reset") return scheduleLabel({ ...schedule, at: null });
  return scheduleLabel(schedule);
}

export function appliedChange(card: OptionCardData, name: string): { line: string; canUndo: boolean; cancels?: boolean } | undefined {
  const setting = card.appSettingRequest;
  if (setting) return { line: t("approval.applied.appSetting", { name, title: `${setting.label}: ${approvalDetailText(card)}` }), canUndo: true };
  const routine = card.routineRequest;
  if (routine) {
    const operation = routine.operation;
    const undo = routine.undo;
    const when = undo?.schedule && operation.action !== "pause" && operation.action !== "delete" && operation.action !== "run_now"
      ? plainWhen(undo.schedule)
      : "";
    const title = [
      undo?.name ?? (operation.action === "create" ? operation.routine.name : ""),
      operation.forBot ? t("approval.applied.forBot", { target: `@${operation.forBot.name}` }) : "",
    ].filter(Boolean).join(" · ") + (when ? `, ${when}` : "");
    const canUndo = operation.action === "create" ? Boolean(routine.resultId)
      : operation.action === "update" ? Boolean(undo?.before && undo.appliedUpdatedAt !== undefined)
        : operation.action === "pause" || operation.action === "resume" ? undo?.appliedUpdatedAt !== undefined
          : operation.action === "delete" ? Boolean(undo?.before)
            : false;
    return { line: t(AUTOMATION_APPLIED_LINE[operation.action], { name, title }), canUndo };
  }
  const wait = card.waitRequest;
  if (wait) return { line: t(WAIT_APPLIED_LINE[wait.settled ?? "waiting"], { name, title: wait.label }), canUndo: !wait.settled, cancels: true };
  const webhook = card.webhookRequest;
  if (webhook) {
    const target = webhook.operation.forBot ? ` · ${t("approval.applied.forBot", { target: `@${webhook.operation.forBot.name}` })}` : "";
    return { line: t(AUTOMATION_APPLIED_LINE[webhook.operation.action], { name, title: `${webhook.undo?.name ?? ""}${target}` }), canUndo: webhook.operation.action !== "run_now" };
  }
  const skill = card.skillRequest;
  if (skill) {
    return {
      line: t(skill.teammates ? "approval.applied.skill.teammates" : SKILL_APPLIED_LINE[skill.action], { name, title: skill.allBots ? `${skill.name} · ${t("skills.allBots.tag")}` : skill.name }),
      canUndo: skill.action === "create" || skill.action === "rename" || skill.action === "enable" || skill.action === "disable" || Boolean(skill.previous),
    };
  }
  const profile = card.profileRequest;
  if (profile) {
    const title = PROFILE_REQUEST_FIELDS.filter((field) => profile.changes[field] !== undefined)
      .map((field) => t(PROFILE_FIELD_LABEL[field])).join(", ");
    const line = profile.targetBotId === profile.botId
      ? t("approval.applied.profileOwn", { name, title })
      : t("approval.applied.profileOther", { name, target: `@${profile.targetName}`, title });
    return { line, canUndo: Boolean(profile.undo) };
  }
  const model = card.modelRequest;
  if (model) {
    const title = model.selection.model;
    const line = model.targetBotId === model.botId
      ? t("approval.applied.modelOwn", { name, title })
      : t("approval.applied.modelOther", { name, target: `@${model.targetName}`, title });
    return { line, canUndo: true };
  }
  const setup = card.teamSetupRequest;
  if (setup?.deletion) return { line: t("approval.applied.botDeleted", { name, target: `@${setup.deletion.name}` }), canUndo: false };
  if (setup?.result) {
    const names = (action: "created" | "updated") => setup.result!.bots.filter((bot) => bot.action === action).map((bot) => `@${bot.name}`).join(", ");
    const title = [names("created") && t("approval.applied.teamAdded", { names: names("created") }),
      names("updated") && t("approval.applied.teamUpdated", { names: names("updated") })].filter(Boolean).join("; ");
    return { line: t("approval.applied.teamSetup", { name, title }), canUndo: Boolean(setup.undo) };
  }
  if (card.teamMemoryRequest) {
    const line = card.teamMemoryRequest.forget ? "approval.applied.teamMemoryForgotten" : "approval.applied.teamMemory";
    return { line: t(line, { name, title: card.subtitle.split(" — ")[0] ?? "" }), canUndo: Boolean(card.teamMemoryRequest.revision) };
  }
  return undefined;
}

/** What Details shows under an applied change: for a teammate skills batch, each teammate's change. */
export function appliedDetails(card: OptionCardData, name: string): string {
  if (activeLocale() !== "en" && card.waitRequest) return t("approval.applied.waitFollowUp", { name, followUp: card.waitRequest.followUp ?? "" });
  return card.skillRequest?.teammates && card.skillRequest.preview ? card.skillRequest.preview : card.subtitle;
}

function AppliedChangeLine({
  card,
  name,
  originalName,
  threadId,
  summary,
}: {
  card: OptionCardData;
  name: string;
  originalName?: string;
  threadId?: string;
  summary: { line: string; canUndo: boolean; cancels?: boolean };
}) {
  const [open, setOpen] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [error, setError] = useState<string>();
  const [sharing, setSharing] = useState(false);
  // Kept until the card's own patch arrives, so the Share button cannot come back in between.
  const [sharedNow, setSharedNow] = useState<{ requestId: string; shared: SkillShareRecord }>();
  const config = useContext(StoreContext)?.state.config ?? null;
  const reviewsTeamMemory = useOwnerOrAdmin() !== false;
  const canUndo = summary.canUndo && (!card.teamMemoryRequest || reviewsTeamMemory);
  const undone = card.undone === true;
  const cancels = summary.cancels === true;
  const skill = card.skillRequest;
  const shared = skill?.shared ?? (sharedNow && sharedNow.requestId === card.requestId ? sharedNow.shared : undefined);
  const canShare = Boolean(skill && !isSkillSwitchAction(skill.action) && !shared && !undone && threadId && card.requestId)
    && shareLearnedSkillsMode(config) === "ask";
  const share = () => {
    const requestId = card.requestId;
    if (!threadId || !requestId || sharing) return;
    setSharing(true);
    setError(undefined);
    api<{ shared: SkillShareRecord }>(`/api/threads/${threadId}/share-skill`, { method: "POST", body: JSON.stringify({ requestId }) })
      .then((response) => setSharedNow({ requestId, shared: response.shared }))
      .catch((failure: unknown) => {
        setError(t("approval.applied.shareFailed", { error: failure instanceof Error ? failure.message : String(failure) }));
      })
      .finally(() => setSharing(false));
  };
  const sharedNames = shared?.assigned.filter((bot) => bot.botId !== skill?.botId).map((bot) => bot.name) ?? [];
  const skippedNames = shared?.skipped.map((bot) => bot.name) ?? [];
  const undo = () => {
    if (!threadId || !card.requestId || undoing) return;
    setUndoing(true);
    setError(undefined);
    api(`/api/threads/${threadId}/undo`, { method: "POST", body: JSON.stringify({ requestId: card.requestId }) })
      .catch((failure: unknown) => {
        // A wait that had already ended answers 409, and its card then says how it ended.
        if (cancels && failure instanceof ApiError && failure.status === 409) return;
        setError(failure instanceof ApiError && failure.body?.code === "changed-since"
          ? t("approval.applied.changedSince")
          : cancels ? t("approval.applied.cancelFailed", { name })
            : t("approval.applied.undoFailed", { error: failure instanceof Error ? failure.message : String(failure) }));
      })
      .finally(() => setUndoing(false));
  };
  return (
    <div className="w-full max-w-[840px] text-[13px] text-ink-tertiary" data-applied-change={name}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 leading-5">
        {undone ? <Undo2 size={13} className="shrink-0 self-center" /> : <Check size={13} className="shrink-0 self-center text-success/80" />}
        <span className="min-w-0 break-words">
          {summary.line}
          {shared && !undone && (
            <span> · {sharedNames.length ? t("approval.applied.sharedSkill", { names: sharedNames.join(", ") }) : t("approval.applied.sharedSkillNobody")}</span>
          )}
          {undone && !cancels && <span> · {t("approval.applied.undone")}</span>}
        </span>
        {!undone && canUndo && threadId && (
          <button
            type="button"
            onClick={undo}
            disabled={undoing}
            className={cn(TEXT_ACTION, "text-accent disabled:opacity-60")}
          >
            {cancels ? t(undoing ? "approval.applied.cancelling" : "common.cancel") : t(undoing ? "approval.applied.undoing" : "approval.applied.undo")}
          </button>
        )}
        {canShare && (
          <button
            type="button"
            onClick={share}
            disabled={sharing}
            className="rounded-md px-1.5 py-0.5 font-medium text-accent hover:bg-inset disabled:opacity-60"
          >
            {sharing ? t("approval.applied.sharingSkill") : t("approval.applied.shareSkill")}
          </button>
        )}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className={cn(TEXT_ACTION, "text-ink-tertiary hover:text-ink-secondary")}
        >
          {open ? t("approval.applied.hideDetails") : t("approval.applied.details")}
        </button>
      </div>
      {shared && !undone && skippedNames.length > 0 && (
        <div className="mt-1 text-[13px] text-ink-tertiary">{t("approval.applied.shareSkipped", { names: skippedNames.join(", ") })}</div>
      )}
      {!error && !shared && !undone && skill?.shareError && (
        <div className="mt-1 text-[13px] text-warning">{t("approval.applied.shareFailed", { error: skill.shareError })}</div>
      )}
      {error && <div role="alert" className="mt-1 text-[13px] text-warning">{error}</div>}
      {open && (
        <pre
          tabIndex={0}
          aria-label={t("approval.aria.appliedDetails")}
          className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-2xl bg-inset px-4 py-3 font-mono text-[13px] leading-relaxed text-ink"
        >
          {appliedDetails(card, originalName ?? name)}
        </pre>
      )}
    </div>
  );
}

export const APPROVAL_CODE_CHIP =
  "inline-flex min-w-0 max-w-full items-baseline rounded-full bg-inset px-2 pb-px pt-[3px] font-mono text-[13px] leading-5 text-ink touch:min-h-12 touch:items-center touch:px-3";

const TEXT_ACTION =
  "inline-flex h-6 items-center rounded-full px-2 hover:bg-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus touch:h-12 touch:px-3";

/** The debit sheet's raw detail, read as lines a person can check: a JSON input becomes its description and scalar fields, never a dump. */
function ReadableDetail({ detail, className = "mt-2" }: { detail: string; className?: string }) {
  let lines: string[] = [];
  try {
    const parsed: unknown = JSON.parse(detail);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const record = parsed as Record<string, unknown>;
      const description = typeof record.description === "string" ? record.description : null;
      lines = [
        ...(description ? [description] : []),
        ...Object.entries(record)
          .filter(([key, value]) => !["description", "amount", "method"].includes(key) && (typeof value === "string" || typeof value === "number" || typeof value === "boolean"))
          .map(([key, value]) => `${key} : ${String(value)}`),
      ];
    }
  } catch { /* not JSON: the plain text below */ }
  if (!lines.length) lines = [detail];
  return (
    <div tabIndex={0} aria-label={t("approval.aria.details")} className={`${className} max-h-40 overflow-auto rounded-2xl bg-inset px-4 py-3`}>
      {lines.map((line, index) => (
        <p key={index} dir="auto" className="break-words text-[13px] leading-5 text-ink">{line}</p>
      ))}
    </div>
  );
}

function firstLineOf(text: string): string {
  const line = text.split("\n", 1)[0] ?? "";
  return line.length > 80 ? `${line.slice(0, 79)}…` : line;
}

function CompactApprovalRow({
  header,
  summary,
  detail,
  showDetailInline,
  outcome,
  allowed,
  expired = false,
  byVoice,
  waiting,
  answeredBelow,
  threadId,
  requestId,
  tool,
  botColor,
  at,
  allowKey,
  allowSession,
  botId,
}: {
  header: string;
  summary?: string;
  detail: string;
  showDetailInline: boolean;
  outcome?: string;
  allowed: boolean;
  expired?: boolean;
  byVoice: ReactNode;
  waiting: boolean;
  answeredBelow: boolean;
  threadId?: string;
  requestId?: string;
  tool?: string;
  botColor?: Bot["color"];
  at?: number;
  allowKey?: string;
  allowSession?: boolean;
  botId?: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((value) => !value);
  const store = useContext(StoreContext);
  const ctx = approvalContext(tool ?? "", detail);
  if (waiting && answeredBelow && threadId && requestId && store) {
    // Carte d'approbation inline dans le fil (référence Dots/Espresso) :
    // quoi, combien, pour qui — puis le geste. Le panneau du compositeur
    // reste la file ; décider ici ou là résout la même demande.
    const decide = (behavior: "allow" | "deny", scope?: "task" | "tool") => {
      tapHaptic(20);
      store.dispatch({
        type: "decideRequest", threadId, requestId, behavior,
        message: behavior === "deny" ? "Denied by the user." : undefined,
        always: scope === "task" ? true : undefined,
        alwaysAllow: scope === "tool" && botId && allowKey ? { botId, key: allowKey } : undefined,
      });
    };
    const guarded = approvalGuarded({ tool: tool ?? "", detail } as Parameters<typeof approvalGuarded>[0]);
    const primary = askPrimary(botColor);
    return (
      <div data-approval-row="pending" data-approval-inline="" data-approval-payment={ctx.payment ? "" : undefined} className="w-full max-w-[840px] rounded-[22px] border border-hairline bg-card p-4 shadow-(--shadow-float)">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/12 text-accent"><ShieldCheck size={18} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold leading-5 text-ink">{header}</p>
            {summary && <p className="mt-0.5 text-[13px] leading-5 text-ink-secondary">{summary}</p>}
          </div>
        </div>
        {(ctx.amount || ctx.host) && (
          <dl className="mt-3 grid grid-cols-2 gap-2" aria-label={t("approval.inline.context")}>
            {ctx.amount && (
              <div className="rounded-2xl bg-inset px-3 py-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">{t("approval.inline.amount")}</dt>
                <dd className="text-[16px] font-bold text-ink">{ctx.amount}</dd>
              </div>
            )}
            {ctx.host && (
              <div className="rounded-2xl bg-inset px-3 py-2">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-tertiary">{t("approval.inline.target")}</dt>
                <dd className="truncate text-[15px] font-semibold text-ink">{ctx.host}</dd>
              </div>
            )}
          </dl>
        )}
        {at !== undefined && <p className="mt-2 text-[12px] leading-4 text-ink-tertiary">{t("approval.inline.askedAt", { time: niceTime(at) })}</p>}
        {ctx.payment && <p className="mt-2 text-[12px] leading-4 text-ink-secondary">{t("approval.inline.paymentNote")}</p>}
        {ctx.signIn && !ctx.payment && <p className="mt-2 text-[12px] leading-4 text-ink-secondary">{t("approval.inline.signInNote")}</p>}
        {(detail || ctx.payment) && (
          <button type="button" aria-expanded={open} onClick={toggle} className="press-scale mt-2 flex min-h-12 items-center rounded-full px-3 text-[13px] font-medium text-ink-secondary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus">
            {open ? t("approval.applied.hideDetails") : ctx.payment ? t("approval.debit.title") : t("approval.inline.details")}
          </button>
        )}
        {open && detail && !ctx.payment && <ReadableDetail detail={detail} className="mt-1" />}
        {open && ctx.payment && createPortal(
          <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true" aria-label={t("approval.debit.title")}>
            <button type="button" aria-label={t("approval.debit.close")} onClick={toggle} className="absolute inset-0 bg-black/40" />
            <div data-approval-debit-sheet="" className="animate-sheet-in motion-reduce:animate-none relative w-full rounded-t-[28px] bg-card px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-(--shadow-float)">
              <div aria-hidden="true" className="flex justify-center pb-2"><span className="h-1 w-10 rounded-full bg-ink/20" /></div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-bold leading-6 text-ink">{t("approval.debit.title")}</h3>
                <button type="button" aria-label={t("approval.debit.close")} onClick={toggle} className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] focus-visible:outline-2 focus-visible:outline-focus"><X size={18} aria-hidden="true" /></button>
              </div>
              <dl className="mt-1 divide-y divide-hairline">
                <div className="flex min-h-12 items-center justify-between gap-3 py-1">
                  <dt className="shrink-0 text-[13px] text-ink-secondary">{t("approval.debit.merchant")}</dt>
                  <dd dir="auto" className="min-w-0 break-words text-right text-[14px] font-semibold text-ink">{ctx.host ?? summary ?? header}</dd>
                </div>
                {ctx.amount && (
                  <div className="flex min-h-12 items-center justify-between gap-3 py-1">
                    <dt className="shrink-0 text-[13px] text-ink-secondary">{t("approval.inline.amount")}</dt>
                    <dd className="text-right text-[14px] font-semibold text-ink">{ctx.amount}</dd>
                  </div>
                )}
                {ctx.method && (
                  <div className="flex min-h-12 items-center justify-between gap-3 py-1">
                    <dt className="shrink-0 text-[13px] text-ink-secondary">{t("approval.debit.method")}</dt>
                    <dd dir="auto" className="min-w-0 break-words text-right text-[14px] font-semibold text-ink">{ctx.method}</dd>
                  </div>
                )}
                <div className="flex min-h-12 items-center justify-between gap-3 py-1">
                  <dt className="shrink-0 text-[13px] text-ink-secondary">{t("approval.debit.fees")}</dt>
                  <dd className="text-right text-[13px] text-ink-secondary">{t("approval.debit.feesUnknown")}</dd>
                </div>
                {ctx.amount && (
                  <div className="flex min-h-12 items-center justify-between gap-3 py-1">
                    <dt className="shrink-0 text-[14px] font-semibold text-ink">{t("approval.debit.total")}</dt>
                    <dd className="text-right text-[17px] font-bold text-ink">{ctx.amount}</dd>
                  </div>
                )}
              </dl>
              <p className="mt-2 text-[12px] leading-4 text-ink-secondary">{t("approval.inline.paymentNote")}</p>
              {detail && <ReadableDetail detail={detail} />}
              <div className="mt-3 flex gap-2">
                <button type="button" data-approval-debit-action="deny" onClick={() => decide("deny")} className="press-scale flex h-12 flex-1 items-center justify-center rounded-full border border-ink/15 bg-ink/[0.06] text-[14px] font-semibold text-ink shadow-(--shadow-float) focus-visible:outline-2 focus-visible:outline-focus">
                  {t("approval.action.deny")}
                </button>
                <OrbitalSignButton
                  marked={{ "data-approval-debit-action": "allow" }}
                  label={t("approval.action.allowOnce")}
                  onSign={() => decide("allow")}
                  className={`${primary.className} press-scale flex h-12 flex-1 items-center justify-center rounded-full border border-black/20 text-[14px] font-bold shadow-(--shadow-float) active:brightness-95`}
                  style={primary.style}
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
        <div className="mt-3 flex gap-2">
          <button type="button" data-approval-inline-action="deny" onClick={() => decide("deny")} className="press-scale flex h-12 flex-1 items-center justify-center rounded-full border border-ink/15 bg-ink/[0.06] text-[14px] font-semibold text-ink shadow-(--shadow-float) focus-visible:outline-2 focus-visible:outline-focus">
            {t("approval.action.deny")}
          </button>
          <OrbitalSignButton
            marked={{ "data-approval-inline-action": "allow" }}
            label={t("approval.action.allowOnce")}
            onSign={() => decide("allow")}
            className={`${primary.className} press-scale flex h-12 flex-1 items-center justify-center rounded-full border border-black/20 text-[14px] font-bold shadow-(--shadow-float) active:brightness-95`}
            style={primary.style}
          />
        </div>
        {!guarded && (allowSession || (allowKey && botId)) && (
          <button type="button" data-approval-inline-action="allow-task" onClick={() => decide("allow", allowKey && botId ? "tool" : "task")} className="press-scale mt-2 flex min-h-12 w-full items-center justify-center rounded-full text-[13px] font-medium text-ink-secondary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus">
            {allowKey && botId ? t("approval.inline.allowTool") : t("approval.inline.allowTask")}
          </button>
        )}
      </div>
    );
  }
  if (waiting && answeredBelow) {
    return (
      <div data-approval-row="pending" className="sr-only">
        {header}{summary ? ` ${summary}` : ""}{detail && showDetailInline ? ` ${firstLineOf(detail)}` : ""}. {t("approval.status.waitingAnswer")}
      </div>
    );
  }
  return (
    <div
      data-tour={waiting ? "approval" : undefined}
      data-approval-row={waiting ? "pending" : "settled"}
      data-approval-receipt={!waiting ? (allowed ? "approved" : expired ? "expired" : "denied") : undefined}
      className={cn("w-full max-w-[840px] text-[13px]", waiting ? "text-ink-secondary" : "rounded-[22px] border border-hairline/60 bg-card px-4 py-3 text-ink-tertiary shadow-(--shadow-float)")}
    >
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 leading-5">
        {waiting
          ? <ShieldCheck size={14} className="shrink-0 self-center text-accent" aria-hidden="true" />
          : allowed
            ? <Check size={14} className="shrink-0 self-center text-success" aria-hidden="true" />
            : expired
              ? <Clock3 size={14} className="shrink-0 self-center" aria-hidden="true" />
              : <X size={14} className="shrink-0 self-center" aria-hidden="true" />}
        <span className={cn("min-w-0 break-words", waiting && "text-ink")}>{header}</span>
        {summary && <span className="min-w-0 break-words">{waiting ? summary : `· ${summary}`}</span>}
        {detail && showDetailInline && (
          <span role="group" aria-label={t("approval.aria.details")} className="min-w-0 max-w-full">
            <button
              type="button"
              aria-expanded={open}
              title={detail}
              onClick={toggle}
              className={cn(APPROVAL_CODE_CHIP, "text-left hover:bg-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus")}
            >
              <span className="truncate">{detail}</span>
            </button>
          </span>
        )}
        <span className="shrink-0" aria-live="polite">· {outcome ?? t("approval.status.waitingAnswer")}</span>
        {byVoice}
        {detail && !showDetailInline && (
          <button
            type="button"
            aria-expanded={open}
            onClick={toggle}
            className={cn(TEXT_ACTION, "text-ink-tertiary hover:text-ink-secondary")}
          >
            {open ? t("approval.applied.hideDetails") : t("approval.applied.details")}
          </button>
        )}
        {!waiting && allowed && store && (
          <button type="button" data-approval-receipt-calendar=""
            onClick={() => { tapHaptic(6); store.dispatch({ type: "showRoutines", section: "schedule" }); }}
            className="press-scale flex min-h-12 items-center rounded-full px-3 text-[13px] font-semibold text-accent outline-none hover:underline focus-visible:outline-2 focus-visible:outline-focus">
            {t("approval.inline.calendar")}
          </button>
        )}
      </div>
      {open && detail && <ReadableDetail detail={detail} className="mt-1.5" />}
    </div>
  );
}

/** A guest on someone's My Cloud sees why the card waits: only that Cloud's owner may answer it. `guest` overrides the session. */
export function CloudGuestApprovalNote({ guest, className }: { guest?: boolean; className?: string }) {
  const known = useCloudGuest();
  if (!(guest ?? known)) return null;
  return <p data-cloud-guest-note className={cn("text-[13px] text-ink-secondary", className)}>{t("chat.cloudGuest.ownerApproves")}</p>;
}

export function ApprovalCard({
  bot,
  message,
  threadId,
}: {
  bot?: { name: string; id?: string; color?: Bot["color"] };
  message: Message;
  threadId?: string;
}) {
  const card = message.card;
  if (!card) return null;
  if (cardAutomation(card)) return <TriggerCard card={card} threadId={threadId} />;
  const applied = card.autoApplied === true && card.answered === "allow" && !card.held
    ? appliedChange(card, bot?.name ?? t("approval.someone"))
    : undefined;
  if (applied) return <AppliedChangeLine card={card} name={bot?.name ?? t("approval.someone")} originalName={message.from?.name} threadId={threadId} summary={applied} />;
  const settled = card.answered;
  const expired = card.expired === true || staleRoutineCard(card);
  const via = card.answeredBy?.via;
  const byVoice = via ? <span className="text-ink-tertiary">· {t(via === "call" ? "approval.status.byVoice" : "approval.status.byReaction")}</span> : null;
  const isRoutineRequest = Boolean(card.routineRequest);
  const isSkillRequest = Boolean(card.skillRequest);
  const isProfileRequest = Boolean(card.profileRequest);
  const titled = titledCard(card);
  const routineAction = card.routineRequest?.operation.action;
  const skillAction = card.skillRequest?.action;
  const heldNote = tFromServer(card.heldCode, card.held);
  const outcome = approvalCardOutcome(card);
  const outbound = outboundSummary(card);
  const displayTool = isRoutineRequest
    ? routineAction === "create" ? "schedule_routine" : "manage_routine"
    : isSkillRequest
      ? skillAction === "update" ? "update_skill" : "stage_skill"
    : isProfileRequest
      ? "update_profile"
    // An ACP permission request without a tool kind carries the qualified MCP tool name as its title: label the
    // action with it instead of "use a tool".
    : (!card.tool || card.tool === "tool") && (card.title ?? "").startsWith("mcp__") ? card.title
    : card.tool;
  const profileHeader = isProfileRequest && card.profileRequest
    ? card.profileRequest.targetBotId === card.profileRequest.botId
      ? t("approval.card.profileWantsToOwn", { name: bot?.name ?? t("approval.someone") })
      : t("approval.card.profileWantsToOther", {
          name: bot?.name ?? t("approval.someone"),
          target: card.profileRequest.targetName,
        })
    : undefined;

  const turnOn = computerAskWords(card, bot?.name ?? t("approval.someone"));
  if (turnOn) {
    const state = card.computerAsk?.state;
    const waiting = state === "asking" || state === "failed";
    return (
      <div data-computer-ask={state} className="w-full">
        <CompactApprovalRow header={turnOn.line} summary={waiting ? turnOn.reason : undefined} detail="" showDetailInline={false} outcome={turnOn.outcome}
          allowed={state === "on" || state === "turning-on"} byVoice={byVoice} waiting={waiting} answeredBelow={waiting && !card.dismissed} />
      </div>
    );
  }
  if (!isRoutineRequest && !isSkillRequest && !isProfileRequest && !titled && !card.modelRequest) {
    const waiting = !settled && !expired;
    const ask = yourComputerAsk(card, bot?.name ?? t("approval.someone"));
    const header = ask ? ask.line : outbound
      ? waiting ? outbound.headline : outbound.headline.replace(/\s*[?？]$/, "")
      : bot
        ? t("approval.card.namedWantsTo", { name: bot.name, action: toolLabel(displayTool) })
        : t("approval.card.wantsTo", { action: toolLabel(displayTool) });
    const row = (
      <CompactApprovalRow
        header={header}
        summary={outbound?.summary || undefined}
        detail={ask?.detail ?? approvalDetailText(card)}
        showDetailInline={!outbound}
        outcome={outcome}
        allowed={settled === "allow" && !expired}
        expired={expired}
        byVoice={byVoice}
        waiting={waiting}
        answeredBelow={Boolean(card.requestId && card.tool && !card.dismissed)}
        threadId={threadId}
        requestId={card.requestId}
        tool={card.tool}
        botColor={bot?.color}
        allowKey={card.allowKey}
        allowSession={card.allowSession}
        botId={bot?.id}
        at={message.at}
      />
    );
    const askWhy = waiting && threadId ? (
      <button type="button" data-approval-ask-why=""
        onClick={() => { tapHaptic(6); setPointedContext(threadId, { kind: "approval", requestId: card.requestId ?? message.id, tool: toolLabel(displayTool) }); }}
        className="press-scale flex min-h-12 items-center self-start rounded-full px-3 text-[13px] font-medium text-ink-secondary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus">
        {t("approval.askWhy", { name: bot?.name ?? t("approval.someone") })}
      </button>
    ) : null;
    return waiting && card.requestId && card.tool ? <div className="flex w-full flex-col gap-1"><SwipeApproval threadId={threadId} requestId={card.requestId} tool={card.tool} detail={approvalDetailText(card)}>{row}</SwipeApproval>{askWhy}<CloudGuestApprovalNote /><CardHint id="spot.approval" /></div> : <div className="flex w-full flex-col gap-1">{row}{askWhy}</div>;
  }

  return (
    <div
      data-tour={settled || expired ? undefined : "approval"}
      className={cn(
        "w-full max-w-[840px] rounded-2xl border bg-card p-4",
        settled || expired ? "border-hairline/30 opacity-70" : "border-accent/40",
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-[15px] font-semibold text-ink">
          {titled ? card.title : outbound ? outbound.headline : profileHeader ?? (
            <>
              {bot
                ? t("approval.card.namedWantsTo", { name: bot.name, action: toolLabel(displayTool) })
                : t("approval.card.wantsTo", { action: toolLabel(displayTool) })}
            </>
          )}
        </div>
        {displayTool && !titled && !outbound && <span className="shrink-0 font-mono text-[11px] text-ink-secondary">{displayTool}</span>}
      </div>
      {outbound?.summary && <div className="mt-0.5 text-[13px] text-ink-secondary">{outbound.summary}</div>}

      <ReadableDetail detail={approvalDetailText(card)} />

      {card.skillRequest && <SkillRequestPreview request={card.skillRequest} />}

      {heldNote && (
        <div className="mt-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-[13px] text-warning">
          {heldNote}
        </div>
      )}

      <div className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-secondary">
        {outcome ? (
          <>
            {settled === "allow" && !expired ? <Check size={14} className="text-success" /> : <X size={14} />} {outcome}
            {byVoice}
          </>
        ) : (
          <>
            <ShieldCheck size={14} className="text-accent" />
            {isRoutineRequest || isSkillRequest || isProfileRequest || titled
              ? t("approval.status.waitingConfirmation")
              : t("approval.status.waitingAnswer")}
          </>
        )}
      </div>
      {!outcome && <CloudGuestApprovalNote className="mt-2" />}
    </div>
  );
}
