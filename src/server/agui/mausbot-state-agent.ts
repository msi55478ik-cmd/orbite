import { AbstractAgent } from "@ag-ui/client";
import type { BaseEvent, RunAgentInput } from "@ag-ui/core";
import { Observable } from "rxjs";
import {
  runFinishedSuccessEvent,
  runStartedEvent,
  stateSnapshotEvent,
  stepFinishedEvent,
  stepStartedEvent,
  subagentStartedEvent,
  textMessageEvents,
  toolCallResultEvent,
  type AgUiStateKind,
  type AgUiStatePayload,
} from "../../lib/agui-events";

// Deterministic stand-in for the team's live state while the Team, Plan and
// Study tabs are proven end to end: no model call, the run only mirrors the
// state the client forwards, then closes. The fixture's own store stays the
// authority for what the team does; this agent only carries the state
// through the AG-UI event stream, on the same interrupt/resume pattern as
// the approvals agent.
export class MausbotStateAgent extends AbstractAgent {
  constructor(agentId: string, description: string) {
    super({ agentId, description });
  }

  clone(): MausbotStateAgent {
    return new MausbotStateAgent(this.agentId, this.description ?? "");
  }

  run(input: RunAgentInput): Observable<BaseEvent> {
    return new Observable<BaseEvent>((subscriber) => {
      for (const event of eventsFor(input)) subscriber.next(event as unknown as BaseEvent);
      subscriber.complete();
    });
  }
}

function readState(input: RunAgentInput): AgUiStatePayload | null {
  const state = (input.forwardedProps as { state?: unknown } | undefined)?.state;
  if (!state || typeof state !== "object") return null;
  const candidate = state as Partial<AgUiStatePayload>;
  if (candidate.kind !== "team" && candidate.kind !== "plan" && candidate.kind !== "study") return null;
  if (candidate.snapshot === undefined || candidate.snapshot === null || typeof candidate.snapshot !== "object") return null;
  return { kind: candidate.kind, snapshot: candidate.snapshot };
}

function readResumeDecision(input: RunAgentInput): string | null {
  const entry = input.resume?.find((candidate) => candidate.status === "resolved");
  if (!entry) return null;
  const decision = (entry.payload as { decision?: unknown } | undefined)?.decision;
  return typeof decision === "string" ? decision : null;
}

function eventsFor(input: RunAgentInput): object[] {
  const resumed = readResumeDecision(input);
  if (resumed) {
    const toolCallId = `tc-${input.runId}`;
    return [
      runStartedEvent(input.threadId, input.runId, input),
      toolCallResultEvent(`tool-result-${toolCallId}`, toolCallId, JSON.stringify({ decision: resumed })),
      ...textMessageEvents(`msg-${input.runId}-resumed`, "Repris."),
      runFinishedSuccessEvent(input.threadId, input.runId, { decision: resumed }),
    ];
  }
  const state = readState(input);
  if (!state) {
    return [
      runStartedEvent(input.threadId, input.runId, input),
      ...textMessageEvents(`msg-${input.runId}-empty`, "Aucun état reçu."),
      runFinishedSuccessEvent(input.threadId, input.runId),
    ];
  }
  return [
    runStartedEvent(input.threadId, input.runId, input),
    stateSnapshotEvent(state.snapshot),
    ...kindEvents(state.kind, state.snapshot, input.runId),
    runFinishedSuccessEvent(input.threadId, input.runId, { kind: state.kind }),
  ];
}

function kindEvents(kind: AgUiStateKind, snapshot: unknown, runId: string): object[] {
  if (kind === "team") return teamEvents(snapshot, runId);
  if (kind === "plan") return planEvents(snapshot, runId);
  return studyEvents(snapshot, runId);
}

interface TeamBotSnapshot {
  id?: unknown;
  name?: unknown;
  kind?: unknown;
}

function teamBots(snapshot: unknown): TeamBotSnapshot[] {
  if (!snapshot || typeof snapshot !== "object") return [];
  const bots = (snapshot as { bots?: unknown }).bots;
  return Array.isArray(bots) ? (bots as TeamBotSnapshot[]) : [];
}

function teamEvents(snapshot: unknown, runId: string): object[] {
  const bots = teamBots(snapshot);
  const working = bots.filter((bot) => bot.kind === "working");
  const needsYou = bots.filter((bot) => bot.kind === "needs-you");
  const events: object[] = [];
  for (const bot of working) {
    if (typeof bot.id !== "string" || typeof bot.name !== "string") continue;
    events.push(subagentStartedEvent(`sub-${runId}-${bot.id}`, bot.name));
  }
  events.push(
    ...textMessageEvents(
      `msg-${runId}-team`,
      `Équipe : ${needsYou.length} en attente, ${working.length} au travail, ${bots.length - needsYou.length - working.length} au repos.`,
    ),
  );
  return events;
}

interface PlanStepSnapshot {
  text?: unknown;
  done?: unknown;
}

function planSteps(snapshot: unknown): PlanStepSnapshot[] {
  if (!snapshot || typeof snapshot !== "object") return [];
  const steps = (snapshot as { steps?: unknown }).steps;
  return Array.isArray(steps) ? (steps as PlanStepSnapshot[]) : [];
}

function planEvents(snapshot: unknown, runId: string): object[] {
  const steps = planSteps(snapshot);
  const events: object[] = [];
  for (const step of steps) {
    if (step.done !== true || typeof step.text !== "string" || !step.text.trim()) continue;
    events.push(stepStartedEvent(step.text.slice(0, 80)), stepFinishedEvent(step.text.slice(0, 80)));
  }
  const done = steps.filter((step) => step.done === true).length;
  events.push(...textMessageEvents(`msg-${runId}-plan`, `Plan : ${done} sur ${steps.length} étapes faites.`));
  return events;
}

function studyEvents(snapshot: unknown, runId: string): object[] {
  const due = (snapshot as { due?: unknown } | null)?.due;
  const mastered = (snapshot as { mastered?: unknown } | null)?.mastered;
  const total = (snapshot as { total?: unknown } | null)?.total;
  const line =
    typeof due === "number" && typeof mastered === "number" && typeof total === "number"
      ? `Études : ${due} cartes dues, ${mastered} maîtrisées sur ${total}.`
      : "Études : état reçu.";
  return textMessageEvents(`msg-${runId}-study`, line);
}
