import { memo, useRef, useState, type ReactNode } from "react";
import { useStoreDispatch } from "@/state/store-select";
import { ChevronDown, Monitor, Send, ShieldCheck, TriangleAlert } from "lucide-react";
import { type Bot, type Message } from "@/state/store";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { toastInfo, toastSucces } from "@/lib/toast";
import { t, tFromServer } from "@/lib/i18n";
import type { LocaleKey } from "@/locales";
import { SkillRequestPreview } from "@/components/SkillRequestPreview";
import { titledCard, titledCardAction, toolLabel } from "./ApprovalCard";
import { ASK_DARK_PRIMARY, ASK_QUIET_ANSWER, ASK_QUIET_BUTTON, ASK_SECONDARY_BUTTON, AskDetail, AskHeader, AskKickerRow, askPrimary, type Asker } from "./AskCard";
import { approvalDetailText, outboundSummary } from "@/lib/approval-summary";
import { reviewedSkillSha256 } from "../../shared/skill-request";
import { useOwnerOrAdmin } from "@/lib/use-owner-or-admin";
import { useInboxOrigin } from "./InboxLine";
import { yourComputerAsk } from "@/lib/your-computer";
import { computerAskWords } from "@/lib/computer-ask";
import { DESKTOP_DOWNLOAD_URL } from "../../shared/computer-ask";

interface ApprovalLabels {
  [tool: string]: LocaleKey;
}

export interface Pending {
  message: Message;
  requestId: string;
  tool: string;
  allowKey?: string;
  allowSession?: boolean;
  commandAllowlist?: { command: string; cwd: string; providerInstanceId: string };
  detail: string;
  held?: string;
  heldCode?: string;
}

/** Security: the persisted payload is the marker; provider-authored tool names can collide with ours. */
export function isRoutineApproval(pending: Pending): boolean {
  return Boolean(pending.message.card?.routineRequest);
}

export function isSkillApproval(pending: Pending): boolean {
  return Boolean(pending.message.card?.skillRequest);
}

export function isProfileApproval(pending: Pending): boolean {
  return Boolean(pending.message.card?.profileRequest);
}

export function pendingApprovals(messages: Message[]): Pending[] {
  return messages
    // A routine card left open from before Triggers v2 can't be confirmed: trigger changes apply on their own.
    .filter((m) => m.kind === "options" && m.card?.requestId && m.card.tool && !m.card.answered && !m.card.dismissed && !m.card.expired && !m.card.routineRequest)
    .map((m) => ({
      message: m,
      requestId: m.card!.requestId!,
      tool: m.card!.tool!,
      allowKey: m.card!.allowKey,
      allowSession: m.card!.allowSession,
      commandAllowlist: m.card!.commandAllowlist,
      detail: approvalDetailText(m.card!),
      held: m.card!.held,
      heldCode: m.card!.heldCode,
    }));
}

export function spokenApprovalPrompt(pending: Pending, requester: string): string {
  const turnOn = computerAskWords(pending.message.card, requester);
  if (turnOn) return `${turnOn.line}. ${turnOn.reason}`;
  const ask = yourComputerAsk(pending.message.card, requester);
  if (ask) return `${requester}: ${ask.line}`;
  const card = pending.message.card;
  if (card && titledCard(card)) return t("approval.voice.titled", {
    requester,
    title: card.title,
    allow: titledCardAction(card),
    cancel: t("approval.action.cancel"),
  });
  const isSkillRequest = isSkillApproval(pending);
  const isProfileRequest = isProfileApproval(pending);
  if (isSkillRequest) {
    const updating = pending.message.card?.skillRequest?.action === "update";
    const title = pending.message.card?.title.trim() || t(
      updating ? "approval.voice.defaultUpdateSkill" : "approval.voice.defaultEnableSkill",
    );
    return t("approval.voice.skill", {
      requester,
      title: `${title}${/[.!?]$/.test(title) ? "" : "."}`,
      action: t(updating ? "approval.voice.actionUpdate" : "approval.voice.actionEnable"),
    });
  }
  if (isProfileRequest) {
    const title = pending.message.card?.title.trim() || t("approval.voice.defaultUpdateProfile");
    return t("approval.voice.profile", { requester, title });
  }
  return t("approval.voice.command", { requester, tool: toolLabel(pending.tool), detail: card ? approvalDetailText(card) : pending.detail });
}

function label(pending: Pending): string {
  const card = pending.message.card;
  if (card && titledCard(card)) return card.title;
  if (isSkillApproval(pending)) {
    return pending.message.card?.skillRequest?.action === "update"
      ? t("approval.label.updateSkill")
      : t("approval.label.enableSkill");
  }
  if (isProfileApproval(pending)) {
    return t("approval.label.confirmProfileChange");
  }
  const nice: ApprovalLabels = {
    Bash: "approval.label.commandRequested",
    shell: "approval.label.commandRequested",
    Read: "approval.label.fileReadRequested",
    Write: "approval.label.fileChangeRequested",
    Edit: "approval.label.fileChangeRequested",
    edit: "approval.label.fileChangeRequested",
  };
  const key = nice[pending.tool];
  return key ? t(key) : t("approval.label.requested");
}

const COMMAND_TOOLS = new Set(["Bash", "shell"]);

/** What a common command does, in plain words, so the person approves the meaning and not
 * just the text. Only commands with one unambiguous reading are named; anything composed
 * (`&&`, pipes, redirections, substitutions) or unknown shows no plain line — the mono
 * command is the truth there. */
function plainCommandWords(command: string): string | null {
  const text = command.trim();
  if (!text || text.length > 120 || /[;&|><`$]/.test(text) || text.includes("$(")) return null;
  const parts = text.split(/\s+/);
  const program = parts[0];
  const args = parts.slice(1).filter((arg) => !arg.startsWith("-"));
  switch (program) {
    case "ls": return t("approval.command.plain.ls");
    case "pwd": return t("approval.command.plain.pwd");
    case "cat": return args[0] ? t("approval.command.plain.cat", { target: args[0] }) : null;
    case "cd": return args[0] ? t("approval.command.plain.cd", { target: args[0] }) : null;
    case "mkdir": return args[0] ? t("approval.command.plain.mkdir", { target: args[0] }) : null;
    case "rm": {
      if (!args[0]) return null;
      const recursive = parts.slice(1).some((arg) => arg === "--recursive" || (/^-[a-zA-Z]+$/.test(arg) && /[rR]/.test(arg)));
      return t(recursive ? "approval.command.plain.rmRecursive" : "approval.command.plain.rm", { target: args[0] });
    }
    case "cp": return args[1] ? t("approval.command.plain.cp", { source: args[0], target: args[1] }) : null;
    case "mv": return args[1] ? t("approval.command.plain.mv", { source: args[0], target: args[1] }) : null;
    case "echo": return t("approval.command.plain.echo");
    case "git":
      switch (parts[1]) {
        case "status": return t("approval.command.plain.gitStatus");
        case "log": return t("approval.command.plain.gitLog");
        case "diff": return t("approval.command.plain.gitDiff");
        case "pull": return t("approval.command.plain.gitPull");
        case "push": return t("approval.command.plain.gitPush");
        default: return null;
      }
    case "npm":
      switch (parts[1]) {
        case "install": return t("approval.command.plain.npmInstall");
        case "test": return t("approval.command.plain.npmTest");
        case "run": return parts[2] ? t("approval.command.plain.npmRun", { target: parts[2] }) : null;
        default: return null;
      }
    case "node": return args[0] ? t("approval.command.plain.node", { target: args[0] }) : null;
    default: return null;
  }
}

function dossierLisible(cwd: string): string | null {
  const segments = cwd.split("/").filter(Boolean);
  return [...segments].reverse().find((s) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s) && !/^openmausbot-verify-data-/.test(s) && !/workspace/i.test(s) && !["tmp", "home", "root", "Users"].includes(s)) ?? null;
}

function isDurable(pending: Pending): boolean {
  const card = pending.message.card;
  return isSkillApproval(pending) || isProfileApproval(pending) ||
    titledCard(card) || Boolean(card?.modelRequest);
}

/** A JSON tool input reads as its description and scalar fields, never as a dump; anything else stays whole. */
function readableDetailText(detail: string): string {
  if (!detail.startsWith("{")) return detail;
  try {
    const parsed: unknown = JSON.parse(detail);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return detail;
    const record = parsed as Record<string, unknown>;
    const description = typeof record.description === "string" ? record.description : null;
    const lines = [
      ...(description ? [description] : []),
      ...Object.entries(record)
        .filter(([key, value]) => key !== "description" && (typeof value === "string" || typeof value === "number" || typeof value === "boolean"))
        .map(([key, value]) => `${key} : ${String(value)}`),
    ];
    return lines.length ? lines.join("\n") : detail;
  } catch {
    return detail;
  }
}

/** What will happen, in plain words; the command shown whole when it is what will run, and everything the card holds
 * behind Details. */
function approvalWords(pending: Pending, botName?: string): { line: string; summary?: string; inline?: string; note?: string; detail: string } {
  const card = pending.message.card;
  const outbound = card ? outboundSummary(card) : undefined;
  const turnOn = computerAskWords(card, botName ?? t("approval.someone"));
  if (turnOn) return { line: turnOn.line, summary: turnOn.why ?? turnOn.reason, ...(turnOn.why ? { note: turnOn.reason } : {}), detail: "" };
  const ask = yourComputerAsk(card, botName ?? t("approval.someone"));
  const detail = readableDetailText((pending.commandAllowlist?.command ?? ask?.detail ?? (card ? approvalDetailText(card) : pending.detail)).trim());
  if (outbound) return { line: outbound.headline, ...(outbound.summary ? { summary: outbound.summary } : {}), detail };
  if (ask) return { line: ask.line, detail };
  if (card?.mcpRequest || card?.lendingLift) return { line: card.title, inline: detail, detail };
  if (isDurable(pending)) return { line: label(pending), detail };
  const action = COMMAND_TOOLS.has(pending.tool) ? t("approval.tool.runCommand") : toolLabel(pending.tool);
  return { line: botName ? t("approval.card.namedWantsTo", { name: botName, action }) : label(pending), inline: detail, detail };
}

/** An inbox's copy names the conversation it was asked in, as the way back there. */
function CopyHeader({ message, asker, line }: { message: Message; asker: Asker; line: string }) {
  return <AskHeader asker={asker} line={line} origin={useInboxOrigin(message)} strong mascotState="think" />;
}

export const PendingApprovalPanel = memo(function PendingApprovalPanel({
  pending,
  count,
  index,
  botName,
  asker,
  actions,
  more,
}: {
  pending: Pending;
  count: number;
  index: number;
  botName?: string;
  /** The bot that asks, whose face leads the card. */
  asker?: Asker;
  actions?: ReactNode;
  more?: ReactNode;
  locale?: string;
}) {
  const [open, setOpen] = useState(false);
  const outbound = pending.message.card ? outboundSummary(pending.message.card) : undefined;
  const heldNote = outbound?.opaque && pending.heldCode === "approval.held.outbound"
    ? t("approval.opaqueCode")
    : tFromServer(pending.heldCode, pending.held);
  const { line, summary, inline, note, detail } = approvalWords(pending, botName ?? asker?.name);
  const commandPlain = COMMAND_TOOLS.has(pending.tool) ? plainCommandWords(inline ?? "") : null;
  const commandDanger = COMMAND_TOOLS.has(pending.tool) && /^\s*rm\s/.test(inline ?? "") && (inline ?? "").split(/\s+/).some((arg) => arg === "--recursive" || (/^-[a-zA-Z]+$/.test(arg) && /[rRfF]/.test(arg)));
  const detailsId = `approval-details-${pending.requestId}`;
  const hidden = detail && detail !== inline ? detail : "";
  const skill = pending.message.card?.skillRequest;
  const placeCard = Boolean(pending.message.card?.computerAsk);
  return (
    <div
      role="region"
      aria-label={
        isSkillApproval(pending)
          ? t("approval.aria.pendingSkill")
          : isRoutineApproval(pending)
            ? t("approval.aria.pendingRoutine")
            : isProfileApproval(pending)
              ? t("approval.aria.pendingProfile")
              : t("approval.aria.pending")
      }
      data-ask-card="approval" data-look="approval-card" data-shell={placeCard ? "kicker" : undefined}
      className={placeCard ? "animate-spot-in px-4 pb-4 pt-4 motion-reduce:animate-none" : "animate-spot-in px-4 pb-4 pt-4 motion-reduce:animate-none"}
    >
      <div className="flex min-w-0 items-center gap-2" aria-live="polite">
        <div className="min-w-0 flex-1">
          {placeCard ? <AskKickerRow kicker={{ icon: <Monitor />, label: line }} /> : asker ? pending.message.inbox?.origin ? <CopyHeader message={pending.message} asker={asker} line={line} /> : <AskHeader asker={asker} line={line} strong mascotState="think" /> : (
            <div className="flex items-center gap-2 text-[14px] leading-[18px] text-ink-secondary">
              <ShieldCheck size={15} className="shrink-0" aria-hidden="true" /><span className="min-w-0 truncate">{line}</span>
            </div>
          )}
        </div>
        {count > 1 && (
          <span className="shrink-0 rounded-full bg-ink/[0.06] px-2 text-[12px] leading-5 tabular-nums text-ink-secondary">
            {t("approval.position", { index: index + 1, count })}
          </span>
        )}
        {(hidden || skill || more) && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={detailsId}
            aria-label={open ? t("approval.applied.hideDetails") : t("approval.applied.details")}
            title={open ? t("approval.applied.hideDetails") : t("approval.applied.details")}
            onClick={() => setOpen((value) => !value)}
            className={cn(ASK_QUIET_BUTTON, "-me-2 h-12 w-12 px-0 pointer-coarse:h-12 pointer-coarse:w-12")}
          >
            <ChevronDown size={16} aria-hidden="true" className={cn("motion-safe:transition-transform", open && "rotate-180")} />
          </button>
        )}
      </div>
      <section aria-label={t("approval.zone.context")} className="mt-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-tertiary">{t("approval.zone.context")}</p>
        {summary && <p dir="auto" className={cn("break-words text-[17px] leading-6 text-ink", placeCard ? "mt-2 font-semibold" : "mt-2 font-medium")}>{summary}</p>}
        {inline && <AskDetail text={inline} mono={COMMAND_TOOLS.has(pending.tool)} label={t("approval.aria.reviewDetails")}
          caption={COMMAND_TOOLS.has(pending.tool) ? t("approval.command.label") : undefined}
          plain={commandPlain ?? undefined} danger={commandDanger} />}
        {note && <p dir="auto" data-computer-ask-reason className="mt-2 break-words text-[14px] leading-[18px] text-ink-secondary">{note}</p>}
      </section>
      <section aria-label={t("approval.zone.consequence")} className="mt-4 rounded-xl bg-ink/[0.045] px-3.5 py-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-tertiary">{t("approval.zone.consequence")}</p>
        {heldNote ? (outbound ? (
          <p className="mt-2 flex items-center gap-2 text-[14px] leading-[18px] text-warning">
            <Send size={13} aria-hidden="true" className="shrink-0" />
            <span title={heldNote}>{t("approval.compact.maySend")}</span>
          </p>
        ) : (
          <p className="mt-2 flex items-start gap-2 text-[14px] leading-[18px] text-warning">
            <TriangleAlert size={13} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>{heldNote}</span>
          </p>
        )) : (
          <div className="mt-2 flex flex-col gap-1 text-[14px] leading-[18px] text-ink-secondary">
            <p>{t("approval.consequence.allowOnce")}</p>
            <p>{t("approval.consequence.deny")}</p>
          </div>
        )}
      </section>
      <section aria-label={t("approval.zone.decision")} className="mt-4">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-tertiary">{t("approval.zone.decision")}</p>
        <div className="mt-2 flex flex-wrap items-center justify-end gap-2">{actions}</div>
      </section>
      <div id={detailsId} hidden={!open} className="mt-4 space-y-2">
        {hidden && (
          <pre tabIndex={0} aria-label={t("approval.aria.reviewDetails")}
            className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-ink/[0.045] px-3 py-2 font-mono text-[12px] leading-[18px] text-ink-secondary">
            {hidden}
          </pre>
        )}
        {skill && <SkillRequestPreview request={skill} />}
        {more}
      </div>
    </div>
  );
});

/**
 * Signature orbitale (innovation V40, d'après la syzygie d'Ember) :
 * autoriser n'est pas un tap, c'est un alignement — maintenir le bouton
 * fait courir un anneau orbital autour de la décision ; quand l'anneau se
 * referme (550 ms), la signature est posée. Relâcher avant rouvre
 * l'alignement. Clavier et clics programmatiques signent d'emblée ;
 * reduced-motion aussi.
 */
export const SIGN_HOLD_MS = 550;

export function OrbitalSignButton({ marked, disabled, className, style, label, onSign }: {
  marked: Record<string, string>;
  disabled?: boolean;
  className: string;
  style?: React.CSSProperties;
  label: string;
  onSign: () => void;
}) {
  const [signing, setSigning] = useState(false);
  const hold = useRef<{ timer: ReturnType<typeof setTimeout> | null; signed: boolean; pointer: boolean }>({ timer: null, signed: false, pointer: false });
  const reducedMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cancelHold = () => {
    if (hold.current.timer) clearTimeout(hold.current.timer);
    hold.current.timer = null;
    setSigning(false);
  };

  return (
    <button
      {...marked}
      type="button"
      disabled={disabled}
      data-orbital-sign={signing ? "signing" : "idle"}
      title={t("approval.sign.hint")}
      aria-label={`${label} — ${t("approval.sign.hint")}`}
      className={cn(className, "relative overflow-hidden")}
      style={style}
      onPointerDown={(event) => {
        if (disabled || reducedMotion || event.button !== 0) return;
        hold.current = { timer: null, signed: false, pointer: true };
        setSigning(true);
        hold.current.timer = setTimeout(() => {
          hold.current.signed = true;
          setSigning(false);
          onSign();
        }, SIGN_HOLD_MS);
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onClick={() => {
        // Sans appui pointeur (clavier, programme) ou en reduced-motion : signature immédiate.
        if (!hold.current.pointer || reducedMotion) onSign();
        hold.current.pointer = false;
      }}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-0">
        <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
          <rect x="1.5" y="1.5" width="97" height="97" rx="48" fill="none" stroke="currentColor" strokeOpacity="0.85" strokeWidth="2.5"
            pathLength={100} strokeDasharray={100} strokeDashoffset={signing ? 0 : 100}
            style={{ transition: signing ? `stroke-dashoffset ${SIGN_HOLD_MS}ms linear` : "stroke-dashoffset 180ms ease-out" }} />
        </svg>
        <span className={cn("absolute left-1/2 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current transition-all duration-300", signing ? "opacity-90 scale-150" : "opacity-0 scale-50")} />
      </span>
      <span className="relative">{label}</span>
    </button>
  );
}

export function PendingApprovalActions({
  pending,
  threadId,
  bot,
  onCancelTurn,
  part,
  tag,
}: {
  pending: Pending;
  threadId: string;
  bot?: Bot;
  onCancelTurn: () => void;
  part?: "primary" | "more";
  /** Marks each answer for the surface that shows it, as data-<tag>-action. */
  tag?: string;
}) {
  const dispatch = useStoreDispatch();
  const ownerOrAdmin = useOwnerOrAdmin();
  const isRoutineRequest = isRoutineApproval(pending);
  const isSkillRequest = isSkillApproval(pending);
  const isProfileRequest = isProfileApproval(pending);
  const titled = titledCard(pending.message.card);
  const durableRequest = isRoutineRequest || isSkillRequest || isProfileRequest || titled;
  const canRememberCommand = ownerOrAdmin === true && !durableRequest && !pending.allowKey && Boolean(pending.commandAllowlist);
  const reviewedSha256 = pending.message.card?.skillRequest
    ? reviewedSkillSha256(pending.message.card.skillRequest)
    : undefined;
  const decide = (behavior: "allow" | "deny", always = false, rememberCommand = false) => {
    // A decision is a validation: the 20 ms answer (DESIGN §10).
    tapHaptic(20);
    if (behavior === "allow") toastSucces(t("approval.toast.allowed"));
    else toastInfo(t("approval.toast.denied"));
    dispatch({
      type: "decideRequest",
      threadId,
      requestId: pending.requestId,
      behavior,
      message: behavior === "deny" ? "Denied by the user." : undefined,
      reviewedSha256: behavior === "allow" ? reviewedSha256 : undefined,
      alwaysAllow: always && bot && pending.allowKey ? { botId: bot.id, key: pending.allowKey } : undefined,
      always: always && !pending.allowKey && pending.allowSession ? true : undefined,
      rememberCommand: rememberCommand || undefined,
    });
  };

  // The approval's one primary action: the asking bot's own colour, sober
  // premium pressable (thin edge, tactile give) — the decision reads as
  // focal and stays tied to who asked; the plain primary when no single
  // bot asked. (Duolingo playfulness is Études-only, Sam 17/12.)
  const primary = askPrimary(bot?.color);
  const allow = { className: `${primary.className} press-scale border border-black/20 font-bold shadow-(--shadow-float) active:brightness-95`, style: primary.style };
  const marked = (action: string) => (tag ? { [`data-${tag}-action`]: action } : {});
  const showPrimary = part !== "more";
  const showMore = part !== "primary";
  const turnOn = computerAskWords(pending.message.card, bot?.name ?? t("approval.someone"));
  if (turnOn) {
    if (!showPrimary) return null;
    return (
      <>
        {turnOn.getApp && (
          <a key="get" {...marked("get-app")} href={DESKTOP_DOWNLOAD_URL} target="_blank" rel="noreferrer" className={ASK_SECONDARY_BUTTON}>{turnOn.getApp}</a>
        )}
        <button key="deny" {...marked("deny")} type="button" onClick={() => decide("deny")} className={turnOn.turnOn ? ASK_SECONDARY_BUTTON : ASK_QUIET_ANSWER}>
          {t("computerAsk.action.notNow")}
        </button>
        {turnOn.turnOn && (
          <button key="allow" {...marked("allow")} type="button" onClick={() => decide("allow")} className={ASK_DARK_PRIMARY}>{turnOn.turnOn}</button>
        )}
      </>
    );
  }
  const always = durableRequest ? null
    : bot && pending.allowKey
      ? { label: t("approval.action.alwaysAllow"), name: t("approval.action.alwaysAllow"), hint: t("approval.action.stopAsking", { name: bot.name, key: pending.allowKey }), run: () => decide("allow", true) }
      : canRememberCommand && pending.commandAllowlist
        ? { label: t("approval.action.alwaysAllow"), name: t("approval.action.alwaysAllowCommand"), hint: dossierLisible(pending.commandAllowlist.cwd) ? t("approval.action.alwaysAllowCommandHint", { cwd: dossierLisible(pending.commandAllowlist.cwd) as string }) : t("approval.action.alwaysAllowCommandHintGeneric"), run: () => decide("allow", false, true) }
        : !pending.allowKey && pending.allowSession
          // Nothing is saved for this one: it lasts while the AI's session does, and the button says so.
          ? { label: t("approval.action.allowSession"), name: t("approval.action.allowSession"), hint: t("approval.action.alwaysAllowSessionHint"), run: () => decide("allow", true) }
          : null;
  const more = showMore && !durableRequest ? [
    <button key="cancel" type="button" onClick={() => { tapHaptic(6); onCancelTurn(); }} className={ASK_QUIET_ANSWER}>
      {t("approval.action.cancelTurn")}
    </button>,
  ] : [];
  const alwaysButton = always && (
    <button
      key="always"
      type="button"
      onClick={always.run}
      aria-label={always.name}
      title={always.hint}
      className={ASK_SECONDARY_BUTTON}
    >
      {always.label}
    </button>
  );
  const denyButton = (
    <button
      key="deny"
      {...marked("deny")}
      type="button"
      onClick={() => decide("deny")}
      autoFocus={titled}
      className={ASK_SECONDARY_BUTTON}
    >
      {pending.message.card?.lendingLift ? pending.message.card.options[1] : isRoutineRequest || isProfileRequest || titled ? t("approval.action.cancel") : t("approval.action.deny")}
    </button>
  );
  const allowLabel = titled && pending.message.card ? titledCardAction(pending.message.card) : isSkillRequest
    ? pending.message.card?.skillRequest?.action === "update"
      ? t("approval.action.update")
      : t("approval.action.enable")
    : isRoutineRequest || isProfileRequest
      ? t("approval.action.confirm")
      : t("approval.action.allowOnce");
  const allowButton = (
    <OrbitalSignButton
      key="allow"
      marked={marked("allow")}
      disabled={isSkillRequest && !reviewedSha256}
      className={allow.className}
      style={allow.style}
      label={allowLabel}
      onSign={() => decide("allow")}
    />
  );
  // One primary action per screen: Allow once takes its own full-width row. Deny is the neutral
  // pill below it; Always keeps the same pill in quiet text, so the lasting choice cannot be
  // mistaken for the second decision. Three pills do not fit one row on a 360 px phone at 48 dp targets.
  const decisionRows = (
    <>
      <div className="flex [&>button]:flex-1">{allowButton}</div>
      <div className="flex gap-2 [&>button]:flex-1">
        {denyButton}
        {alwaysButton}
      </div>
      {always && <p className="text-[12px] leading-4 text-ink-secondary">{always.hint}</p>}
    </>
  );
  if (part === "primary") {
    if (!showPrimary) return null;
    return <div data-approval-actions="" className="sticky bottom-2 z-10 flex w-full flex-col items-stretch gap-2 rounded-2xl bg-card/95 p-2 shadow-(--shadow-float) backdrop-blur">{decisionRows}</div>;
  }
  if (part === "more") return more.length ? <div className="flex flex-wrap items-center gap-2">{more}</div> : null;
  return (
    <div data-approval-actions="" className="sticky bottom-2 z-10 flex w-full flex-col items-stretch gap-2 rounded-2xl bg-card/95 p-2 shadow-(--shadow-float) backdrop-blur">
      {decisionRows}
      {more.length > 0 && <div className="flex justify-center">{more}</div>}
    </div>
  );
}
