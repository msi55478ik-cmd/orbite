import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAgent, useCopilotKit } from "@copilotkit/react-core/v2";

import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { AGUI_AGENT_ID, approvalResumeEntry, recordAgUiEvent, type AgUiApprovalDecision, type AgUiEvent } from "@/lib/agui-events";
import { isQuestionCard } from "@/lib/question-card";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";
import type { Bot, Message } from "@/state/store";
import { reviewedSkillSha256 } from "../../shared/skill-request";
import { approvalCardOutcome, titledCard, titledCardAction, toolLabel } from "./ApprovalCard";
import { useAguiAvailable } from "./AguiProvider";
import { askPrimary, ASK_SECONDARY_BUTTON } from "./AskCard";
import { BotAvatar } from "./Avatar";
import { MascotAnime } from "./mascot-anime";
import { ELEVATED_CARD } from "./elevated";
import { isProfileApproval, isSkillApproval, pendingApprovals, PendingApprovalActions, PendingApprovalPanel, type Pending } from "./PendingApproval";
import { cardQuestions, QuestionCard, settledQuestionLine } from "./QuestionCard";
import { WorkingTimer } from "./WorkingIndicator";
import { niceDate, niceTime } from "@/lib/schedule-label";

export interface TeamApprovalItem {
  bot: Bot;
  message: Message;
  kind: "approval" | "question";
  pending: Pending | null;
}

function itemKind(card: NonNullable<Message["card"]>): "approval" | "question" | null {
  if (isQuestionCard(card)) return "question";
  if (card.tool && !card.routineRequest) return "approval";
  return null;
}

/** Every card waiting on the person across the team, and every card already decided: the pending ones answer here,
 * without opening their session, and the decided ones stay as the history of what was allowed or refused. */
export function collectTeamApprovals(bots: readonly Bot[]): { pending: TeamApprovalItem[]; decided: TeamApprovalItem[] } {
  // One card per request: a server may re-emit the same request, and the tab must never list it twice.
  const pendingById = new Map<string, TeamApprovalItem>();
  const decidedById = new Map<string, TeamApprovalItem>();
  for (const bot of bots) {
    if (bot.hidden) continue;
    const approvals = new Map(pendingApprovals(bot.messages ?? []).map((entry) => [entry.requestId, entry]));
    for (const message of bot.messages ?? []) {
      if (message.kind !== "options" || !message.card?.requestId) continue;
      const kind = itemKind(message.card);
      if (!kind) continue;
      if (!message.card.answered && !message.card.dismissed && !message.card.expired) {
        pendingById.set(message.card.requestId, { bot, message, kind, pending: kind === "approval" ? (approvals.get(message.card.requestId) ?? null) : null });
      } else if (message.card.answered || message.card.expired) {
        decidedById.set(message.card.requestId, { bot, message, kind, pending: null });
      }
    }
  }
  const byTime = (a: TeamApprovalItem, b: TeamApprovalItem) => (a.message.at ?? 0) - (b.message.at ?? 0);
  const pending = [...pendingById.values()].sort(byTime);
  const decided = [...decidedById.values()].sort((a, b) => byTime(b, a));
  return { pending, decided };
}

export function pendingCounts(pending: readonly TeamApprovalItem[]): { questions: number; approvals: number } {
  return {
    questions: pending.filter((item) => item.kind === "question").length,
    approvals: pending.filter((item) => item.kind === "approval").length,
  };
}

function decidedLabel(item: TeamApprovalItem): string {
  const card = item.message.card;
  if (!card) return "";
  if (item.kind === "approval") return approvalCardOutcome(card) ?? "";
  const line = settledQuestionLine(cardQuestions(card), card.answeredText ?? undefined);
  return line.value ? `${line.label} · ${line.value}` : line.label;
}

function decidedTitle(item: TeamApprovalItem): string {
  const card = item.message.card;
  if (!card) return "";
  if (item.kind === "approval") return card.title?.trim() || toolLabel(card.tool);
  const questions = cardQuestions(card);
  return questions[0]?.question ?? "";
}

/** The team's approvals: everything waiting, each with its own answer controls, then what was already decided. */
export function TeamApprovalsView({ bots }: {
  bots: readonly Bot[];
}) {
  const aguiAvailable = useAguiAvailable();
  if (aguiAvailable) return <TeamApprovalsAgui bots={bots} />;
  return <TeamApprovalsList bots={bots} aguiCards={null} />;
}

function TeamApprovalsList({ bots, aguiCards }: {
  bots: readonly Bot[];
  aguiCards: ReadonlyMap<string, ReactNode> | null;
}) {
  const { pending, decided } = useMemo(() => collectTeamApprovals(bots), [bots]);
  const counts = pendingCounts(pending);
  const pendingHeader = counts.approvals === 0
    ? t(counts.questions === 1 ? "team.approvals.pendingQuestion" : "team.approvals.pendingQuestions", { count: counts.questions })
    : counts.questions === 0
      ? t(counts.approvals === 1 ? "team.approvals.pendingApproval" : "team.approvals.pendingApprovals", { count: counts.approvals })
      : `${t("team.approvals.pending")} · ${pending.length}`;
  return (
    <div data-team-approvals="" className="px-2 pb-2">
      {pending.length === 0 ? (
        <div data-empty-state="approvals" className="flex flex-col items-center gap-2 px-2 pb-2 pt-6 text-center">
          <MascotAnime mascot="jules" state="idle" size={52} />
          <p className="break-words text-[15px] font-medium leading-6 text-ink">{t("team.approvals.empty")}</p>
        </div>
      ) : (
        <>
          <p className="px-2 pb-2 text-[12px] font-medium leading-4 text-ink-tertiary">
            {pendingHeader}
          </p>
          {pending.map((item, index) => {
            const card = item.message.card;
            if (!card) return null;
            const aguiCard = card.requestId ? aguiCards?.get(card.requestId) : undefined;
            if (aguiCard) {
              return (
                <div key={card.requestId} data-team-approval={card.requestId} className="mb-2">
                  {aguiCard}
                </div>
              );
            }
            return (
              <div key={card.requestId} data-team-approval={card.requestId} className="mb-2">
                {item.kind === "question" ? (
                  <QuestionCard threadId={item.bot.threadId} asker={item.bot} message={item.message}
                    meta={<span className="flex items-center gap-1 text-[12px] leading-4 text-ink-tertiary"><span>{t("team.approvals.waiting")}</span><WorkingTimer since={item.message.at ?? null} className="tabular-nums" /></span>} />
                ) : item.pending ? (
                  <div className={cn("overflow-hidden rounded-[18px]", ELEVATED_CARD)}>
                    <div className="flex items-center gap-1 px-4 pt-2.5 text-[12px] leading-4 text-ink-tertiary">
                      <span>{t("team.approvals.waiting")}</span>
                      <WorkingTimer since={item.message.at ?? null} className="tabular-nums" />
                    </div>
                    <PendingApprovalPanel
                      key={card.requestId}
                      pending={item.pending}
                      botName={item.bot.name}
                      asker={item.bot}
                      count={pending.length}
                      index={index}
                      actions={
                        <PendingApprovalActions
                          part="primary"
                          tag="team-approval"
                          pending={item.pending}
                          threadId={item.bot.threadId}
                          bot={item.bot}
                          onCancelTurn={() => {}}
                        />
                      }
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </>
      )}
      {decided.length > 0 && (
        <>
          <h3 data-approval-history="" className="px-3 pb-1 pt-3 text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">{t("team.history.title")}</h3>
          <ul className="divide-y divide-hairline">
            {decided.map((item) => {
              const card = item.message.card;
              if (!card?.requestId) return null;
              const outcome = decidedLabel(item);
              return (
                <li key={`${card.requestId}-decided`} data-team-approval-decided={card.requestId} className="flex min-w-0 items-start gap-2 px-3 py-2">
                  <span className="relative mt-0.5 flex size-8 shrink-0">
                    <BotAvatar bot={item.bot} state="happy" size={32} motion="none" motionKey={0} animated={false} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span dir="auto" className="block break-words text-[13px] font-medium leading-[18px] text-ink">{item.bot.name}</span>
                    {decidedTitle(item) && (
                      <span dir="auto" className="block break-words text-[12px] leading-4 text-ink-secondary">{decidedTitle(item)}</span>
                    )}
                    {outcome && <span className="block break-words text-[12px] leading-4 text-ink-tertiary">{outcome}</span>}
                    <span className="block text-[11.5px] leading-4 text-ink-tertiary">{niceDate(item.message.at)} · {niceTime(item.message.at)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

// The approval card for a run paused on an interrupt: the same panel the
// tab already shows, whose answers resume the agent run with the decision.
function AguiApprovalCard({ requestId, onResolve }: {
  requestId: string;
  onResolve: (decision: AgUiApprovalDecision) => void;
}) {
  const dispatch = useStoreDispatch();
  const bots = useStoreSelector((state) => state.bots);
  const found = useMemo(() => {
    for (const bot of bots) {
      const pending = pendingApprovals(bot.messages ?? []).find((entry) => entry.requestId === requestId);
      if (pending) return { bot, pending };
    }
    return null;
  }, [bots, requestId]);
  if (!found) return null;
  const { bot, pending } = found;
  const card = pending.message.card;
  const reviewedSha256 = card?.skillRequest ? reviewedSkillSha256(card.skillRequest) : undefined;
  const skillRequest = isSkillApproval(pending);
  const profileRequest = isProfileApproval(pending);
  const titled = Boolean(card && titledCard(card));
  const canAlways = !skillRequest && !profileRequest && !titled && !card?.modelRequest
    && (Boolean(bot && pending.allowKey) || (!pending.allowKey && pending.allowSession));
  const decide = (decision: AgUiApprovalDecision) => {
    tapHaptic(20);
    const behavior = decision === "deny" ? "deny" : "allow";
    const always = decision === "always";
    dispatch({
      type: "decideRequest",
      threadId: bot.threadId,
      requestId: pending.requestId,
      behavior,
      message: behavior === "deny" ? "Denied by the user." : undefined,
      reviewedSha256: behavior === "allow" ? reviewedSha256 : undefined,
      alwaysAllow: always && bot && pending.allowKey ? { botId: bot.id, key: pending.allowKey } : undefined,
      always: always && !pending.allowKey && pending.allowSession ? true : undefined,
      rememberCommand: undefined,
    });
    onResolve(decision);
  };
  const allow = askPrimary(bot.color);
  const denyButton = (
    <button
      key="deny"
      data-agui-approval-action="deny"
      type="button"
      onClick={() => decide("deny")}
      className={cn(ASK_SECONDARY_BUTTON, "press-scale")}
    >
      {profileRequest || titled ? t("approval.action.cancel") : t("approval.action.deny")}
    </button>
  );
  const allowButton = (
    <button
      key="allow"
      data-agui-approval-action="allow"
      type="button"
      disabled={skillRequest && !reviewedSha256}
      onClick={() => decide("allow")}
      className={cn(allow.className, "press-scale")}
      style={allow.style}
    >
      {titled && card
        ? titledCardAction(card)
        : skillRequest
          ? card?.skillRequest?.action === "update" ? t("approval.action.update") : t("approval.action.enable")
          : profileRequest
            ? t("approval.action.confirm")
            : t("approval.action.allowOnce")}
    </button>
  );
  const alwaysButton = canAlways ? (
    <button
      key="always"
      data-agui-approval-action="always"
      type="button"
      onClick={() => decide("always")}
      className={cn(ASK_SECONDARY_BUTTON, "press-scale")}
    >
      {t("approval.action.alwaysAllow")}
    </button>
  ) : null;
  return (
    <div data-agui-approval={requestId} className={cn("overflow-hidden rounded-[18px]", ELEVATED_CARD)}>
      <div className="flex items-center gap-1 px-4 pt-2.5 text-[12px] leading-4 text-ink-tertiary">
        <span>{t("team.approvals.waiting")}</span>
        <WorkingTimer since={pending.message.at ?? null} className="tabular-nums" />
      </div>
      <PendingApprovalPanel
        pending={pending}
        botName={bot.name}
        asker={bot}
        count={1}
        index={0}
        actions={
          <div className="flex w-full flex-col items-stretch gap-2">
            {alwaysButton ? (
              <>
                <div className="flex [&>button]:flex-1">{allowButton}</div>
                <div className="flex gap-2 [&>button]:flex-1">
                  {denyButton}
                  {alwaysButton}
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-2">
                {denyButton}
                {allowButton}
              </div>
            )}
          </div>
        }
      />
    </div>
  );
}

// Drives the approvals tab through the AG-UI runtime: each pending approval
// starts one agent run, and the run pauses on an interrupt whose card answers here.
function TeamApprovalsAgui({ bots }: { bots: readonly Bot[] }) {
  const { agent, isReady } = useAgent({ agentId: "mausbot-approvals-tab", runtimeAgentId: AGUI_AGENT_ID, threadId: AGUI_AGENT_ID });
  const { copilotkit } = useCopilotKit();
  const { pending } = useMemo(() => collectTeamApprovals(bots), [bots]);
  const startedRef = useRef(new Set<string>());
  const [interrupts, setInterrupts] = useState<ReadonlyMap<string, string>>(new Map());

  useEffect(() => {
    const { unsubscribe } = agent.subscribe({
      onEvent: ({ event }) => {
        recordAgUiEvent(event as unknown as AgUiEvent);
        const outcome = (event as { outcome?: { type?: string; interrupts?: Array<{ id: string; toolCallId?: string }> } }).outcome;
        if (event.type !== "RUN_FINISHED" || outcome?.type !== "interrupt") return;
        setInterrupts((current) => {
          const next = new Map(current);
          for (const interrupt of outcome.interrupts ?? []) {
            if (interrupt.toolCallId?.startsWith("tc-")) next.set(interrupt.toolCallId.slice(3), interrupt.id);
          }
          return next;
        });
      },
    });
    return unsubscribe;
  }, [agent]);

  useEffect(() => {
    if (!isReady || agent.isRunning) return;
    const next = pending.find((item) => item.kind === "approval" && item.pending && !startedRef.current.has(item.pending.requestId));
    if (!next?.pending) return;
    startedRef.current.add(next.pending.requestId);
    void agent.runAgent({
      forwardedProps: {
        approval: {
          requestId: next.pending.requestId,
          threadId: next.bot.threadId,
          botId: next.bot.id,
          botName: next.bot.name,
          tool: next.pending.tool,
          detail: next.pending.detail,
        },
      },
    });
  }, [isReady, agent, pending]);

  const aguiCards = new Map<string, ReactNode>();
  for (const [requestId, interruptId] of interrupts) {
    aguiCards.set(requestId, (
      <AguiApprovalCard
        key={requestId}
        requestId={requestId}
        onResolve={(decision) => {
          void copilotkit.runAgent({ agent, resume: [approvalResumeEntry(interruptId, decision)] });
        }}
      />
    ));
  }

  return <TeamApprovalsList bots={bots} aguiCards={aguiCards} />;
}
