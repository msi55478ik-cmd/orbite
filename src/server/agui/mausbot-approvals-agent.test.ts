import { describe, expect, it } from "vitest";
import { firstValueFrom, toArray } from "rxjs";
import { MausbotApprovalsAgent } from "./mausbot-approvals-agent";
import type { AgUiApprovalRequest } from "../../lib/agui-events";

const approval: AgUiApprovalRequest = {
  requestId: "r1",
  threadId: "thread-jules",
  botId: "bot-jules",
  botName: "Jules",
  tool: "Bash",
  detail: "ls /tmp",
};

function input(overrides: Record<string, unknown> = {}) {
  return {
    threadId: "thread-jules",
    runId: "run-1",
    messages: [],
    tools: [],
    context: [],
    ...overrides,
  } as Parameters<MausbotApprovalsAgent["run"]>[0];
}

describe("MausbotApprovalsAgent", () => {
  it("asks through a tool call and ends interrupted while the person decides", async () => {
    const events = await firstValueFrom(new MausbotApprovalsAgent().run(input({ forwardedProps: { approval } })).pipe(toArray()));
    expect(events.map((e) => e.type)).toEqual([
      "RUN_STARTED",
      "TEXT_MESSAGE_START",
      "TEXT_MESSAGE_CONTENT",
      "TEXT_MESSAGE_END",
      "TOOL_CALL_START",
      "TOOL_CALL_ARGS",
      "TOOL_CALL_END",
      "RUN_FINISHED",
    ]);
    const toolCall = events.find((e) => e.type === "TOOL_CALL_START") as { toolCallName: string; toolCallId: string };
    expect(toolCall.toolCallName).toBe("request_approval");
    const args = events.find((e) => e.type === "TOOL_CALL_ARGS") as { delta: string };
    expect(JSON.parse(args.delta)).toEqual(approval);
    const finished = events.at(-1) as { outcome: { type: string; interrupts: { id: string; toolCallId: string }[] } };
    expect(finished.outcome.type).toBe("interrupt");
    expect(finished.outcome.interrupts[0].toolCallId).toBe(toolCall.toolCallId);
  });

  it("resumes on the person's decision with the tool result and a confirmation", async () => {
    const events = await firstValueFrom(
      new MausbotApprovalsAgent()
        .run(input({ resume: [{ interruptId: "int-r1", status: "resolved", payload: { decision: "allow" } }] }))
        .pipe(toArray()),
    );
    expect(events.map((e) => e.type)).toEqual([
      "RUN_STARTED",
      "TOOL_CALL_RESULT",
      "TEXT_MESSAGE_START",
      "TEXT_MESSAGE_CONTENT",
      "TEXT_MESSAGE_END",
      "RUN_FINISHED",
    ]);
    const result = events.find((e) => e.type === "TOOL_CALL_RESULT") as { content: string };
    expect(JSON.parse(result.content)).toEqual({ decision: "allow" });
    const finished = events.at(-1) as { outcome?: unknown };
    expect(finished.outcome).toBeUndefined();
  });

  it("answers that nothing is pending when no approval is forwarded", async () => {
    const events = await firstValueFrom(new MausbotApprovalsAgent().run(input()).pipe(toArray()));
    expect(events.map((e) => e.type)).toEqual(["RUN_STARTED", "TEXT_MESSAGE_START", "TEXT_MESSAGE_CONTENT", "TEXT_MESSAGE_END", "RUN_FINISHED"]);
  });
});
