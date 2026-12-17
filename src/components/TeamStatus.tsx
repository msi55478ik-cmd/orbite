import { Suspense, lazy, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Users, X } from "lucide-react";

import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { AGUI_TEAM_AGENT_ID } from "@/lib/agui-events";
import { t } from "@/lib/i18n";
import { niceDate, niceTime } from "@/lib/schedule-label";
import { SidebarWorkingStep } from "./SidebarWorkingStep";
import { turnNowPhrases } from "@/lib/live-activity";
import { outlawAgentNamed } from "@/lib/outlaw-agents";
import { useTeamPlanProgress } from "@/lib/team-plan";
import { useShowThreads } from "@/lib/thread-preferences";
import { useModalDialog } from "@/hooks/use-modal-dialog";
import type { AppState, Bot, Message, ModelSelection } from "@/state/store";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { openBotThread } from "@/state/thread-navigation";
import { useTurnLive } from "@/state/turn-status";
import { useAguiAvailable } from "./AguiProvider";
import { AguiStateSync } from "./AguiStateSync";
import { toolLabel } from "./ApprovalCard";
import { BotAvatar } from "./Avatar";
import { openBotSettings } from "./bot-panel/panel-link";
import { sidebarBotStatus } from "./SidebarBotActivity";
import { useHeldText, workingThreadId } from "./SidebarWorkingStep";
import { collectTeamApprovals, TeamApprovalsView } from "./TeamApprovals";
import { MascotAnime } from "./mascot-anime";
import { OrbitalSystem } from "./OrbitalSystem";
import { TeamKanban } from "./team/TeamKanban";
import { orbitingSubagents } from "@/lib/subagents";
import { useSubagents } from "./team/subagent-launch";
const NumberFlow = lazy(() => import("@number-flow/react"));
import { TeamMixer } from "./TeamMixer";
import { GauntletCard } from "./GauntletCard";
import { TeamPlanView } from "./TeamPlan";
import { WorkingTimer } from "./WorkingIndicator";

export type TeamStatusKind = "needs-you" | "working" | "waiting-teammate" | "idle";

export interface TeamStatusRowData {
  bot: Bot;
  kind: TeamStatusKind;
  threadId: string;
  since: number | null;
  pendingCard?: Message["card"];
}

/** The newest unanswered question or approval card in the bot's loaded messages, if any. */
export function pendingOptionsCard(bot: Bot): Message | undefined {
  const messages = bot.messages ?? [];
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i]!;
    const card = message.kind === "options" ? message.card : undefined;
    if (card?.requestId && !card.answered && !card.dismissed && !card.expired) return message;
  }
  return undefined;
}

const KIND_RANK: Record<TeamStatusKind, number> = { "needs-you": 0, working: 1, "waiting-teammate": 2, idle: 3 };

/** One status line per visible bot, derived from the store's own activity: a bot waiting on the person (an unanswered
 * card, or a task flagged waiting-on-you) first, then working bots, then bots waiting on a teammate, then bots at rest. */
export function teamStatusRows(bots: readonly Bot[], queued: Record<string, unknown[]>): TeamStatusRowData[] {
  return bots
    .filter((bot) => !bot.hidden)
    .map((bot) => {
      const status = sidebarBotStatus(bot, queued, bot.messages);
      const card = pendingOptionsCard(bot);
      const kind: TeamStatusKind = status.waiting || card !== undefined
        ? "needs-you"
        : status.working ? "working" : status.teammateWait ? "waiting-teammate" : "idle";
      const threadId = workingThreadId(bot);
      const threadTask = bot.tasks?.find((one) => one.threadId === threadId);
      return {
        bot,
        kind,
        threadId,
        since: kind === "needs-you" ? (card?.at ?? threadTask?.turnStartedAt ?? null) : kind === "working" ? (threadTask?.turnStartedAt ?? null) : null,
        ...(card ? { pendingCard: card.card } : {}),
      };
    })
    .sort((a, b) => (KIND_RANK[a.kind] - KIND_RANK[b.kind]) || (Number(b.bot.chiefOfStaff ?? false) - Number(a.bot.chiefOfStaff ?? false)) || (a.bot.name < b.bot.name ? -1 : a.bot.name > b.bot.name ? 1 : 0));
}

/** Names of the teammates working right now, for the open turn's activity line. */
export function workingTeammateNames(bots: readonly Bot[], exceptBotId: string): string[] {
  return teamStatusRows(bots, {}).filter((row) => row.bot.id !== exceptBotId && row.kind === "working").map((row) => row.bot.name);
}

function rowStep(row: TeamStatusRowData, phrase: string | undefined): string {
  if (row.kind === "needs-you") {
    const card = row.pendingCard;
    // A permission card's subtitle is the raw command ("ls"): the row names the action instead, the same
    // phrase the hero uses. A question card's subtitle is the question itself, so it stays.
    if (card?.requestType === "permission" && card?.tool) return t("team.status.waitingApproval", { action: toolLabel(card.tool) });
    if (card?.subtitle) return card.subtitle.replace(/^[a-z0-9_-]+:\s*/, "");
    return t("team.status.waitingGeneric");
  }
  if (row.kind === "working") return phrase ?? t("chat.activity.working");
  if (row.kind === "waiting-teammate") return t("task.waitingOnTeammate");
  return t("team.status.idle");
}

function rowRole(bot: Bot): string | null {
  const outlaw = outlawAgentNamed(bot.name);
  if (outlaw) return outlaw.role;
  return bot.title?.trim() || null;
}

/** The status dot on the avatar's corner, the hero's presence dot: a full solid circle, green pulsing while the agent
 * works, amber while it waits on the person or a teammate, none at rest. */
const KIND_DOT: Record<TeamStatusKind, string | null> = {
  "needs-you": "bg-warning",
  working: "animate-pulse motion-reduce:animate-none bg-success",
  "waiting-teammate": "bg-warning",
  idle: null,
};

/** One agent's status line: its picture with the status on the corner, its name, role, what it is doing (or why it waits),
 * and how long its turn has run. Tapping it opens that agent's conversation, on the thread the line is about. */
export function TeamStatusRow({ row, onOpen, dotBorder = "border-app", openThreadId }: {
  row: TeamStatusRowData;
  onOpen: (row: TeamStatusRowData) => void;
  dotBorder?: string;
  openThreadId?: string;
}) {
  const live = useTurnLive(row.threadId);
  const last = row.threadId === row.bot.threadId ? row.bot.messages?.at(-1) : undefined;
  const phrase = turnNowPhrases(live.status, last)?.phrases[0];
  const held = useHeldText(phrase);
  const step = rowStep(row, held);
  const role = rowRole(row.bot);
  const dot = KIND_DOT[row.kind];
  const label = t("team.status.openChat", { name: row.bot.name });
  const progress = useTeamPlanProgress(row.threadId);
  const planOwner = openThreadId !== undefined && row.threadId === openThreadId;
  const progressText = planOwner && progress.total > 0 ? t("team.plan.progress", { done: progress.done, total: progress.total }) : null;
  const description = [label, role, step, progressText].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      onClick={() => { tapHaptic(6); onOpen(row); }}
      aria-label={description}
      title={description}
      data-team-status-row={row.bot.id}
      data-team-status-kind={row.kind}
      className="press-scale flex min-h-12 w-full min-w-0 items-start gap-2 rounded-xl px-3 py-2 text-start outline-none hover:bg-ink/[0.06] active:bg-ink/[0.08] focus-visible:ring-2 focus-visible:ring-accent/60"
    >
      <span className="relative mt-0.5 flex size-8 shrink-0">
        <BotAvatar bot={row.bot} state="happy" size={32} motion="none" motionKey={0} animated={false} />
        {dot && (
          <span aria-hidden="true" className={cn("absolute -bottom-0.5 -end-0.5 size-3 rounded-full border-2", dotBorder, dot)} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span dir="auto" className="min-w-0 flex-1 break-words text-[13px] font-medium leading-[18px] text-ink">{row.bot.name}</span>
          {row.kind === "needs-you" && <span className="shrink-0 rounded-full bg-ink px-2 text-[11px] font-medium leading-5 text-app">{t("team.hero.needsYou")}</span>}
          {row.since !== null && <WorkingTimer since={row.since} className="shrink-0 text-[12px] leading-4 text-ink-tertiary" />}
        </span>
        {role && <span dir="auto" className="block break-words text-[12px] leading-4 text-ink-tertiary">{role}</span>}
        {row.kind !== "idle" && <span dir="auto" className="block break-words text-[12px] leading-4 text-ink">{step}</span>}
        {planOwner && progress.total > 0 && (
          <span aria-hidden="true" className="mt-1.5 flex items-center gap-2">
            <span data-team-plan-bar="" className="block h-[3px] min-w-0 flex-1 overflow-hidden rounded-full bg-ink/[0.08]">
              <span className="block h-full rounded-full bg-success" style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} />
            </span>
            <span className="shrink-0 text-[11px] leading-4 tabular-nums text-ink-tertiary">{progress.done}/{progress.total}</span>
          </span>
        )}
      </span>
    </button>
  );
}

const SHEET_DISMISS_DRAG_PX = 64;

type TeamPanelTab = "team" | "kanban" | "plan" | "approvals";

/** The whole team's status: one line per agent, needs-you first, each opening its conversation. The Plan tab holds the
 * open thread's editable checklist, and the Approvals tab every card waiting on the person, answerable here. */
export function TeamStatusPanel({ rows, bots, openBot, onClose, onOpen, instances, onSetModel, onChooseModel }: {
  rows: readonly TeamStatusRowData[];
  bots: readonly Bot[];
  openBot: Bot | undefined;
  onClose: () => void;
  onOpen: (row: TeamStatusRowData) => void;
  instances?: AppState["instances"];
  onSetModel?: (bot: Bot, selection: ModelSelection) => void;
  onChooseModel?: () => void;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const dragStartY = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [tab, setTab] = useState<TeamPanelTab>("team");
  const subagentRecords = useSubagents(bots);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const checkScroll = () => {
    const el = scrollRef.current;
    if (el) setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  };
  useEffect(checkScroll);
  const pendingCount = useMemo(() => collectTeamApprovals(bots).pending.length, [bots]);
  const needsCount = rows.filter((row) => row.kind === "needs-you").length;
  const workingCount = rows.filter((row) => row.kind === "working").length;
  const idleCount = rows.filter((row) => row.kind === "idle").length;
  const heroNumber = pendingCount > 0 ? pendingCount : workingCount > 0 ? workingCount : rows.length;
  const heroLine = pendingCount > 0
    ? t(pendingCount === 1 ? "team.hero.toApproveOne" : "team.hero.toApprove", { count: pendingCount })
    : workingCount > 0
      ? t(workingCount === 1 ? "team.hero.workingOne" : "team.hero.working", { count: workingCount })
      : t("team.hero.idle");
  const openRow = openBot ? rows.find((row) => row.bot.id === openBot.id) : undefined;
  const planActive = openRow?.kind === "working" || openRow?.kind === "needs-you";
  const aguiAvailable = useAguiAvailable();
  const teamSnapshot = useMemo(() => ({
    bots: rows.map((row) => ({ id: row.bot.id, name: row.bot.name, kind: row.kind })),
    counts: {
      needsYou: rows.filter((row) => row.kind === "needs-you").length,
      working: rows.filter((row) => row.kind === "working").length,
      waitingTeammate: rows.filter((row) => row.kind === "waiting-teammate").length,
      idle: rows.filter((row) => row.kind === "idle").length,
    },
  }), [rows]);
  useModalDialog(dialog, onClose);

  const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (dragStartY.current === null) return;
    setDragOffset(Math.max(0, event.clientY - dragStartY.current));
  };
  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (dragStartY.current === null) return;
    const delta = Math.max(0, event.clientY - dragStartY.current);
    dragStartY.current = null;
    if (delta >= SHEET_DISMISS_DRAG_PX) {
      tapHaptic(10);
      onClose();
    } else {
      setDragOffset(0);
    }
  };
  const cancelDrag = () => {
    dragStartY.current = null;
    setDragOffset(0);
  };

  return createPortal(
    <div
      className="ui-scrim ui-scrim-strong fixed inset-0 z-50 flex items-end justify-center"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      {aguiAvailable && (
        <AguiStateSync
          runtimeAgentId={AGUI_TEAM_AGENT_ID}
          kind="team"
          snapshot={teamSnapshot}
          description="The team's live status: one line per bot, waiting on the person, working, waiting on a teammate, or at rest."
        />
      )}
      <div
        ref={dialog}
        role="dialog"
        tabIndex={-1}
        aria-modal="true"
        aria-label={t("team.status.title")}
        data-team-status-panel=""
        className={cn(
          "ui-modal animate-sheet-in motion-reduce:animate-none flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl rounded-b-none border-b-0 pb-[env(safe-area-inset-bottom)]",
          dragStartY.current === null && "transition-transform duration-150 ease-out motion-reduce:transition-none",
        )}
        style={{ outline: "none", ...(dragOffset > 0 ? { transform: `translateY(${dragOffset}px)` } : {}) }}
      >
        <div
          data-team-status-handle=""
          className="touch-none select-none"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={cancelDrag}
        >
          <div aria-hidden="true" className="flex justify-center pb-0.5 pt-2">
            <span className="h-1 w-9 rounded-full bg-ink/20" />
          </div>
          <header className="flex items-center justify-end px-4 pb-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => { tapHaptic(10); onClose(); }}
              aria-label={t("common.close")}
              className="press-scale flex box-content size-9 shrink-0 items-center justify-center rounded-full p-1.5 text-ink-secondary outline-none hover:bg-ink/[0.06] hover:text-ink active:bg-ink/[0.12] focus-visible:ring-2 focus-visible:ring-accent/60 touch:size-12 touch:p-0"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>
        </div>
        <section aria-label={t("team.status.title")} className="shrink-0 px-4 pb-3">
          {(pendingCount > 0 || workingCount > 0)
            ? <p className="rounded-lg text-[32px] font-semibold leading-9 text-ink tabular-nums"><Suspense fallback={heroNumber}><NumberFlow value={heroNumber} /></Suspense></p>
            : <MascotAnime mascot="jules" size={44} state="sleep" />}
          <p className="text-[15px] font-medium leading-5 text-ink">{heroLine}</p>
          <p className="mt-0.5 text-[13px] leading-[18px] text-ink-secondary tabular-nums">{t("team.hero.delta", { needs: needsCount, working: workingCount, idle: idleCount })}</p>
          {pendingCount > 0 && (
            <button type="button" onClick={() => { tapHaptic(6); setTab("approvals"); }}
              className="press-scale mt-3 flex min-h-12 w-full items-center justify-center rounded-full border border-black/20 bg-ink px-4 text-[14px] font-bold text-app shadow-(--shadow-float) active:brightness-110 focus-visible:outline-2 focus-visible:outline-focus">
              {t("team.hero.treatApprovals")}
            </button>
          )}
        </section>
        <div role="tablist" aria-label={t("team.status.title")} className="flex shrink-0 gap-1 px-3 pb-2">
          {(["team", "kanban", "plan", "approvals"] as const).map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={tab === name}
              onClick={() => { if (tab !== name) tapHaptic(6); setTab(name); }}
              className={cn(
                "press-scale flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[14px] font-medium leading-[18px] outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                tab === name ? "bg-ink text-app active:opacity-90" : "bg-ink/[0.06] text-ink-secondary hover:text-ink active:bg-ink/[0.1]",
              )}
            >
              {t(`team.tabs.${name}`)}
              {name === "approvals" && pendingCount > 0 && (
                <span className={cn("rounded-full px-1.5 text-[12px] leading-5 tabular-nums", tab === name ? "bg-app/20 text-app" : "bg-ink/[0.08] text-ink-secondary")}>{pendingCount}</span>
              )}
            </button>
          ))}
        </div>
        <div className="relative flex min-h-0 flex-1 flex-col">
          {/* A percentage height resolves against this flex-sized wrapper's content height, so the
          scroller spills past the sheet and never scrolls; a flex child sizes by layout instead. */}
          <div ref={scrollRef} onScroll={checkScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
            <div key={tab} className="animate-tab-fade motion-reduce:animate-none">
            {tab === "team" && (
              <>
                {/* Système solaire vivant : la même gravité des tâches que le tiroir, en carte du ciel de l'équipe. */}
                <OrbitalSystem bots={bots} subagents={orbitingSubagents(subagentRecords, bots).map(({ record }) => ({ id: record.id, parentBotId: record.parentBotId }))} activeBotId={openBot?.id} onOpenBot={(bot) => {
                  const row = rows.find((candidate) => candidate.bot.id === bot.id);
                  if (row) onOpen(row);
                }} />
                <div className="stagger-in divide-y divide-hairline">
                  {rows.map((row) => <TeamStatusRow key={row.bot.id} row={row} onOpen={onOpen} dotBorder="border-menu" openThreadId={openBot?.threadId} />)}
                </div>
                <section data-running-work="" aria-label={t("team.running.title")} className="mt-3 rounded-2xl border border-hairline bg-card px-3 py-2">
                  <h3 className="pb-1 text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">{t("team.running.title")}</h3>
                  {rows.filter((row) => row.bot.busy).length === 0 ? (
                    <p className="py-1 text-[12.5px] text-ink-tertiary">{t("team.running.empty")}</p>
                  ) : (
                    <ul className="divide-y divide-hairline">
                      {rows.filter((row) => row.bot.busy).map((row) => (
                        <li key={row.bot.id} className="flex min-w-0 items-center gap-2 py-2">
                          <span aria-hidden="true" className="size-2 shrink-0 animate-pulse rounded-full bg-success motion-reduce:animate-none" />
                          <span dir="auto" className="shrink-0 text-[13px] font-semibold text-ink">{row.bot.name}</span>
                          <span className="min-w-0 truncate text-[12.5px] text-ink-secondary"><SidebarWorkingStep bot={row.bot} last={row.bot.messages.at(-1)} /></span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
                <section data-activity-journal="" aria-label={t("team.journal.title")} className="mt-3 rounded-2xl border border-hairline bg-card px-3 py-2">
                  <h3 className="pb-1 text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">{t("team.journal.title")}</h3>
                  <ul className="divide-y divide-hairline">
                    {bots.flatMap((bot) => bot.messages.filter((message) => message.card?.answered || message.digest).map((message) => ({ bot, message })))
                      .sort((a, b) => b.message.at - a.message.at).slice(0, 8)
                      .map(({ bot, message }) => (
                        <li key={message.id} className="flex min-w-0 items-baseline gap-2 py-2">
                          <span className="shrink-0 text-[11.5px] font-medium text-ink-tertiary">{niceDate(message.at)} · {niceTime(message.at)}</span>
                          <span dir="auto" className="min-w-0 truncate text-[12.5px] text-ink-secondary">{bot.name} — {message.card?.answered ? (message.card.answered === "allow" ? t("approval.inline.receiptApproved") : t("approval.inline.receiptDenied")) : (message.text ?? (message.digest ? t("trace.workedFor", { duration: `${Math.max(1, Math.round(message.digest.durationMs / 1000))} s` }) : "")).slice(0, 80)}</span>
                        </li>
                      ))}
                  </ul>
                </section>
                <GauntletCard />
                <details className="mt-3 rounded-xl border border-hairline bg-card px-3 py-1">
                  <summary className="flex min-h-12 cursor-pointer items-center text-[14px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-focus">{t("team.hero.modelSettings")}</summary>
                  <TeamMixer bots={bots} instances={instances} onSetModel={onSetModel} onChooseModel={onChooseModel} />
                </details>
              </>
            )}
            {tab === "kanban" && (
              <TeamKanban bots={bots} onOpenTask={(bot, threadId) => {
                const row = rows.find((candidate) => candidate.bot.id === bot.id);
                if (row) onOpen({ ...row, threadId });
              }} />
            )}
            {tab === "plan" && openBot && <TeamPlanView threadId={openBot.threadId} active={planActive} bot={openBot} />}
            {tab === "approvals" && <TeamApprovalsView bots={bots} />}
            </div>
          </div>
          {canScrollDown && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-2 bottom-0 h-8 bg-gradient-to-t from-[var(--color-menu)] to-transparent" />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The phone chat header's team section: the agents that need attention or are working, and the whole panel one tap
 * away. The summary line always says the state — "Au repos" when nobody needs the person and nobody works — and
 * the rows below never repeat the open bot: its state already shows in the chat header above. */
export function TeamStatusStrip() {
  const bots = useStoreSelector((state) => state.bots);
  const selectedId = useStoreSelector((state) => state.selectedId);
  const queued = useStoreSelector((state) => state.pendingQueued);
  const dispatch = useStoreDispatch();
  const showThreads = useShowThreads();
  const open = useStoreSelector((state) => state.teamSheetOpen);
  const setOpen = (next: boolean) => dispatch({ type: "toggleTeamSheet", open: next });
  // Leaving the chat closes the sheet with it, so a launch dialog gated on
  // the flag is never held back by a sheet that is no longer on screen.
  useEffect(() => () => { dispatch({ type: "toggleTeamSheet", open: false }); }, [dispatch]);
  const rows = useMemo(() => teamStatusRows(bots, queued), [bots, queued]);
  const attention = rows.filter((row) => row.kind === "needs-you" || row.kind === "working");
  const needsRows = rows.filter((row) => row.kind === "needs-you");
  const working = rows.filter((row) => row.kind === "working").length;
  const pendingCount = useMemo(() => collectTeamApprovals(bots).pending.length, [bots]);
  const openBot = bots.find((bot) => bot.id === selectedId) ?? bots[0];
  const openAttention = attention.filter((row) => row.bot.id !== openBot?.id);
  const instances = useStoreSelector((state) => state.instances);
  const setModel = (bot: Bot, selection: ModelSelection) =>
    dispatch({ type: "setModel", botId: bot.id, threadId: bot.threadId, updateBotDefault: true, selection });
  const chooseModel = () => openBotSettings(dispatch, "model");
  const summary = needsRows.length > 0
    ? needsRows.length === 1
      ? t("team.status.summaryNeedsOneNamed", { name: needsRows[0]!.bot.name })
      : t("team.status.summaryNeeds", { count: needsRows.length })
    : working > 0
      ? working === 1 ? t("team.status.summaryWorkingOne") : t("team.status.summaryWorking", { count: working })
      : `${t("team.status.summaryIdle")} · ${rows.length === 1 ? t("team.status.idleAgentsOne") : t("team.status.idleAgents", { count: rows.length })}`;
  const openBotChat = (row: TeamStatusRowData) => {
    openChat(row.bot, row.threadId, row.kind === "needs-you");
  };
  const openChat = (bot: Bot, threadId: string, needsYou = false) => {
    setOpen(false);
    openBotThread(dispatch, bot, threadId, showThreads, needsYou);
  };
  const stripLabel = pendingCount > 0
    ? `${t("team.status.openPanel")}, ${pendingCount === 1 ? t("team.status.approvalsWaitingOne") : t("team.status.approvalsWaiting", { count: pendingCount })}`
    : t("team.status.openPanel");
  return (
    <section data-team-status="" aria-label={t("team.status.title")} className="col-span-full min-w-0">
      <button
        type="button"
        aria-label={stripLabel}
        aria-expanded={open}
        onClick={() => { tapHaptic(6); setOpen(!open); }}
        className={cn("press-scale flex min-h-12 min-w-0 items-center gap-1.5 py-2 text-start outline-none active:bg-ink/[0.04] focus-visible:ring-2 focus-visible:ring-focus/60", needsRows.length > 0 || working > 0 || pendingCount > 0 ? "w-full rounded-2xl bg-card px-3 shadow-(--shadow-float) ring-[0.5px] ring-ink/10 hover:bg-card" : "glass-chrome mx-auto w-fit max-w-full rounded-full border border-hairline px-4 shadow-(--shadow-float) hover:bg-ink/[0.03]")}
      >
        <Users size={16} aria-hidden="true" className="shrink-0 text-ink-secondary" />
        <span className="shrink-0 text-[14px] font-medium leading-[18px] text-ink max-[400px]:sr-only">{t("team.status.title")}</span>
        <span dir="auto" className={cn("min-w-0 flex-1 text-start text-[13px] leading-[18px] text-ink-secondary", needsRows.length > 0 ? "line-clamp-2" : "truncate")}>{summary}</span>
        {pendingCount > 0 && (
          <span aria-hidden="true" className="shrink-0 rounded-full bg-ink px-2 text-[12px] font-medium leading-5 tabular-nums text-app">
            {pendingCount === 1 ? t("team.status.decideOne") : t("team.status.decideMany", { count: pendingCount })}
          </span>
        )}
        <ChevronDown size={16} aria-hidden="true" className={cn("shrink-0 text-ink-tertiary transition-transform duration-150 motion-reduce:transition-none", open && "rotate-180")} />
      </button>
      {openAttention.length > 0 && (
        <div data-team-status-rows="" className="divide-y divide-hairline">
          {openAttention.slice(0, 2).map((row) => <TeamStatusRow key={row.bot.id} row={row} onOpen={openBotChat} dotBorder="border-app" openThreadId={openBot?.threadId} />)}
        </div>
      )}
      {open && <TeamStatusPanel rows={rows} bots={bots} openBot={openBot} onClose={() => setOpen(false)} onOpen={openBotChat}
        instances={instances} onSetModel={setModel} onChooseModel={chooseModel} />}
    </section>
  );
}
