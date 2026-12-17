// AG-UI v1.0 events (ag-ui.com/spec) for the MausBot approval gate.
export const AGUI_AGENT_ID = "mausbot-approvals";
export const AGUI_TEAM_AGENT_ID = "mausbot-team";
export const AGUI_PLAN_AGENT_ID = "mausbot-plan";
export const AGUI_STUDY_AGENT_ID = "mausbot-study";
export const AGUI_TOOL_REQUEST_APPROVAL = "request_approval";
export const AGUI_ENDPOINT_PATH = "/copilotkit";

export type AgUiApprovalDecision = "allow" | "deny" | "always";

export interface AgUiApprovalRequest {
  requestId: string;
  threadId: string;
  botId: string;
  botName: string;
  tool: string;
  detail: string;
}

export interface AgUiEvent {
  type: string;
  timestamp: number;
  threadId?: string;
  runId?: string;
  [key: string]: unknown;
}

export function agUiEvent(type: string, fields: Omit<AgUiEvent, "type" | "timestamp"> = {}): AgUiEvent {
  return { type, timestamp: Date.now(), ...fields };
}

export function runStartedEvent(threadId: string, runId: string, input?: unknown): AgUiEvent {
  return agUiEvent("RUN_STARTED", { threadId, runId, ...(input === undefined ? {} : { input }) });
}

export function textMessageEvents(messageId: string, text: string): AgUiEvent[] {
  return [
    agUiEvent("TEXT_MESSAGE_START", { messageId, role: "assistant" }),
    agUiEvent("TEXT_MESSAGE_CONTENT", { messageId, delta: text }),
    agUiEvent("TEXT_MESSAGE_END", { messageId }),
  ];
}

export function approvalToolCallEvents(request: AgUiApprovalRequest, toolCallId: string): AgUiEvent[] {
  return [
    agUiEvent("TOOL_CALL_START", { toolCallId, toolCallName: AGUI_TOOL_REQUEST_APPROVAL }),
    agUiEvent("TOOL_CALL_ARGS", { toolCallId, delta: JSON.stringify(request) }),
    agUiEvent("TOOL_CALL_END", { toolCallId }),
  ];
}

export function toolCallResultEvent(messageId: string, toolCallId: string, content: string): AgUiEvent {
  return agUiEvent("TOOL_CALL_RESULT", { messageId, toolCallId, content, role: "tool" });
}

// AG-UI v1.0: a resume entry answers an interrupt by its id, with status
// "resolved" or "cancelled" and an arbitrary JSON payload.
export interface AgUiResumeEntry {
  interruptId: string;
  status: "resolved" | "cancelled";
  payload?: { decision: AgUiApprovalDecision };
}

export function approvalResumeEntry(interruptId: string, decision: AgUiApprovalDecision): AgUiResumeEntry {
  return { interruptId, status: "resolved", payload: { decision } };
}

export function runFinishedInterruptEvent(threadId: string, runId: string, interruptId: string, toolCallId: string, message: string): AgUiEvent {
  return agUiEvent("RUN_FINISHED", {
    threadId,
    runId,
    outcome: {
      type: "interrupt",
      interrupts: [{ id: interruptId, reason: "approval_required", message, toolCallId }],
    },
  });
}

export function runFinishedSuccessEvent(threadId: string, runId: string, result?: unknown): AgUiEvent {
  return agUiEvent("RUN_FINISHED", { threadId, runId, ...(result === undefined ? {} : { result }) });
}

export type AgUiStateKind = "team" | "plan" | "study";

export interface AgUiStatePayload {
  kind: AgUiStateKind;
  snapshot: unknown;
}

// AG-UI v1.0: STATE_SNAPSHOT carries the whole state document; STEP_*
// name one step; SUBAGENT_* name the running subagent by its run id.
// Only RUN_STARTED / RUN_FINISHED carry threadId / runId.
export function stateSnapshotEvent(snapshot: unknown): AgUiEvent {
  return agUiEvent("STATE_SNAPSHOT", { snapshot });
}

export function stepStartedEvent(stepName: string): AgUiEvent {
  return agUiEvent("STEP_STARTED", { stepName });
}

export function stepFinishedEvent(stepName: string): AgUiEvent {
  return agUiEvent("STEP_FINISHED", { stepName });
}

export function subagentStartedEvent(subagentRunId: string, name: string): AgUiEvent {
  return agUiEvent("SUBAGENT_STARTED", { subagentRunId, name });
}

export function subagentFinishedEvent(subagentRunId: string): AgUiEvent {
  return agUiEvent("SUBAGENT_FINISHED", { subagentRunId, outcome: { type: "success" } });
}

const AGUI_LOG_KEY = "__AGUI_EVENTS__";
const AGUI_LOG_MAX = 200;

export function recordAgUiEvent(event: AgUiEvent): void {
  const target = globalThis as unknown as Record<string, AgUiEvent[] | undefined>;
  const log = target[AGUI_LOG_KEY] ?? (target[AGUI_LOG_KEY] = []);
  log.push(event);
  if (log.length > AGUI_LOG_MAX) log.splice(0, log.length - AGUI_LOG_MAX);
}

export function readAgUiEvents(): AgUiEvent[] {
  const target = globalThis as unknown as Record<string, AgUiEvent[] | undefined>;
  return [...(target[AGUI_LOG_KEY] ?? [])];
}
