import { AbstractAgent } from "@ag-ui/client";
import type { BaseEvent, RunAgentInput } from "@ag-ui/core";
import { Observable } from "rxjs";
import {
  AGUI_AGENT_ID,
  AGUI_TOOL_REQUEST_APPROVAL,
  approvalToolCallEvents,
  runFinishedInterruptEvent,
  runFinishedSuccessEvent,
  runStartedEvent,
  textMessageEvents,
  toolCallResultEvent,
  type AgUiApprovalDecision,
  type AgUiApprovalRequest,
} from "../../lib/agui-events";

// Deterministic stand-in for the team's bot while the approval gate is proven
// end to end: no model call, the run only asks the person and resumes on the
// answer. The fixture's own approval flow stays the authority for what the
// bot may do; this agent only carries the ask through the AG-UI event stream.
export class MausbotApprovalsAgent extends AbstractAgent {
  constructor() {
    super({ agentId: AGUI_AGENT_ID, description: "MausBot approvals gate" });
  }

  clone(): MausbotApprovalsAgent {
    return new MausbotApprovalsAgent();
  }

  run(input: RunAgentInput): Observable<BaseEvent> {
    return new Observable<BaseEvent>((subscriber) => {
      for (const event of eventsFor(input)) subscriber.next(event as unknown as BaseEvent);
      subscriber.complete();
    });
  }
}

interface ResumePayload {
  decision?: AgUiApprovalDecision;
}

function readResume(input: RunAgentInput): { interruptId: string; decision: AgUiApprovalDecision } | null {
  const entry = input.resume?.find((candidate) => candidate.status === "resolved");
  const decision = (entry?.payload as ResumePayload | undefined)?.decision;
  if (!entry || !decision) return null;
  return { interruptId: entry.interruptId, decision };
}

function readApproval(input: RunAgentInput): AgUiApprovalRequest | null {
  const approval = (input.forwardedProps as { approval?: unknown } | undefined)?.approval;
  if (!approval || typeof approval !== "object") return null;
  const candidate = approval as Partial<AgUiApprovalRequest>;
  if (!candidate.requestId || !candidate.botName || !candidate.tool) return null;
  return {
    requestId: candidate.requestId,
    threadId: candidate.threadId ?? input.threadId,
    botId: candidate.botId ?? "",
    botName: candidate.botName,
    tool: candidate.tool,
    detail: candidate.detail ?? "",
  };
}

function eventsFor(input: RunAgentInput): object[] {
  const resumed = readResume(input);
  if (resumed) {
    const toolCallId = toolCallIdFor(resumed.interruptId);
    const decisionText =
      resumed.decision === "allow"
        ? "Autorisé une fois."
        : resumed.decision === "always"
          ? "Toujours autorisé."
          : "Refusé.";
    return [
      runStartedEvent(input.threadId, input.runId, input),
      toolCallResultEvent(`tool-result-${toolCallId}`, toolCallId, JSON.stringify({ decision: resumed.decision })),
      ...textMessageEvents(`msg-${input.runId}-resumed`, decisionText),
      runFinishedSuccessEvent(input.threadId, input.runId, { decision: resumed.decision }),
    ];
  }
  const approval = readApproval(input);
  if (!approval) {
    return [
      runStartedEvent(input.threadId, input.runId, input),
      ...textMessageEvents(`msg-${input.runId}-empty`, "Aucune demande en attente."),
      runFinishedSuccessEvent(input.threadId, input.runId),
    ];
  }
  const toolCallId = `tc-${approval.requestId}`;
  const interruptId = `int-${approval.requestId}`;
  return [
    runStartedEvent(input.threadId, input.runId, input),
    ...textMessageEvents(
      `msg-${input.runId}-ask`,
      `${approval.botName} demande l'autorisation d'exécuter ${approval.tool}.`,
    ),
    ...approvalToolCallEvents(approval, toolCallId),
    runFinishedInterruptEvent(
      input.threadId,
      input.runId,
      interruptId,
      toolCallId,
      `${approval.botName} ${AGUI_TOOL_REQUEST_APPROVAL}: ${approval.detail}`,
    ),
  ];
}

function toolCallIdFor(interruptId: string): string {
  return interruptId.startsWith("int-") ? `tc-${interruptId.slice("int-".length)}` : `tc-${interruptId}`;
}
