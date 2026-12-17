import { describe, expect, it } from "vitest";

import {
  AGUI_TOOL_REQUEST_APPROVAL,
  approvalResumeEntry,
  approvalToolCallEvents,
  readAgUiEvents,
  recordAgUiEvent,
  stateSnapshotEvent,
  stepFinishedEvent,
  stepStartedEvent,
  subagentFinishedEvent,
  subagentStartedEvent,
  type AgUiApprovalRequest,
} from "./agui-events";

const request: AgUiApprovalRequest = {
  requestId: "r1",
  threadId: "thread-jules",
  botId: "bot-jules",
  botName: "Jules",
  tool: "Bash",
  detail: "ls /tmp",
};

describe("approvalToolCallEvents", () => {
  it("emits start/args/end for request_approval with the request as JSON args", () => {
    const events = approvalToolCallEvents(request, "tc-1");
    expect(events.map((e) => e.type)).toEqual(["TOOL_CALL_START", "TOOL_CALL_ARGS", "TOOL_CALL_END"]);
    expect(events[0].toolCallName).toBe(AGUI_TOOL_REQUEST_APPROVAL);
    expect(JSON.parse(events[1].delta as string)).toEqual(request);
    for (const event of events) {
      expect(event.toolCallId).toBe("tc-1");
      expect(event.threadId).toBeUndefined();
      expect(event.runId).toBeUndefined();
    }
  });
});

describe("approvalResumeEntry", () => {
  it("carries the person's decision back as a resolved interrupt", () => {
    expect(approvalResumeEntry("int-1", "allow")).toEqual({ interruptId: "int-1", status: "resolved", payload: { decision: "allow" } });
    expect(approvalResumeEntry("int-1", "always").payload?.decision).toBe("always");
    expect(approvalResumeEntry("int-1", "deny").payload?.decision).toBe("deny");
  });
});

describe("state snapshot and step/subagent events", () => {
  it("carries the snapshot without threadId/runId, which only RUN_STARTED/FINISHED may hold", () => {
    const snapshot = { bots: [{ id: "b1", name: "Jules", kind: "working" }] };
    const event = stateSnapshotEvent(snapshot);
    expect(event.type).toBe("STATE_SNAPSHOT");
    expect(event.snapshot).toEqual(snapshot);
    expect(event.threadId).toBeUndefined();
    expect(event.runId).toBeUndefined();
  });

  it("names steps and subagent runs, and closes a finished subagent as success", () => {
    expect(stepStartedEvent("Ask for the GitHub username")).toEqual(expect.objectContaining({ type: "STEP_STARTED", stepName: "Ask for the GitHub username" }));
    expect(stepFinishedEvent("Ask for the GitHub username")).toEqual(expect.objectContaining({ type: "STEP_FINISHED", stepName: "Ask for the GitHub username" }));
    expect(subagentStartedEvent("sub-run-1-b1", "Jules")).toEqual(expect.objectContaining({ type: "SUBAGENT_STARTED", subagentRunId: "sub-run-1-b1", name: "Jules" }));
    expect(subagentFinishedEvent("sub-run-1-b1")).toEqual(expect.objectContaining({ type: "SUBAGENT_FINISHED", subagentRunId: "sub-run-1-b1", outcome: { type: "success" } }));
  });
});

describe("recordAgUiEvent", () => {
  it("appends to the page log in order", () => {
    recordAgUiEvent({ type: "RUN_STARTED", timestamp: 1 });
    recordAgUiEvent({ type: "RUN_FINISHED", timestamp: 2 });
    const types = readAgUiEvents().map((e) => e.type);
    expect(types.slice(-2)).toEqual(["RUN_STARTED", "RUN_FINISHED"]);
  });
});
