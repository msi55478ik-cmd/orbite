import { describe, expect, it } from "vitest";
import {
  createApprovalRequest, createDelegation, createReport, createTeamState,
  isA2AMessage, traceA2AMessage, validateA2AMessage,
} from "./a2a";

// Identifiants réels de la fixture main (:19888) : l'exemple tracé, pas un annuaire.
const JULES = "c7d08acd-fa94-41f4-92c8-4433b9e5b7d7";
const OPAL = "6366a431-49a1-479b-b625-40bfd9c9b743";
const JULES_THREAD = "6c853f4f-e6bb-46d4-bb49-6e246584b725";
const OPAL_THREAD = "df1b7c9f-a8cf-477d-b235-775c541b8fb0";

describe("A2A delegation envelope (Jules -> agent)", () => {
  it("builds a valid A2A message: task as text, context in metadata", () => {
    const message = createDelegation({
      from: JULES, to: OPAL,
      task: "Vérifie la démo Barbiel et rends compte avant ce soir.",
      context: "La cliente attend la v2.5 ; ne rien envoyer sans le feu vert.",
      contextId: JULES_THREAD, taskId: "task-barbiel-check",
      replyBy: "2026-12-08T20:00:00Z", messageId: "msg-1",
    });
    expect(validateA2AMessage(message)).toEqual([]);
    expect(isA2AMessage(message)).toBe(true);
    expect(message.kind).toBe("message");
    expect(message.role).toBe("agent");
    expect(message.parts).toEqual([{ kind: "text", text: "Vérifie la démo Barbiel et rends compte avant ce soir." }]);
    expect(message.metadata).toMatchObject({
      protocol: "a2a/1.0", delegation: "delegate", from: JULES, to: OPAL,
      context: "La cliente attend la v2.5 ; ne rien envoyer sans le feu vert.",
      replyBy: "2026-12-08T20:00:00Z",
    });
    expect(traceA2AMessage(message)).toBe(
      `a2a delegate ${JULES} -> ${OPAL} task=task-barbiel-check "Vérifie la démo Barbiel et rends compte avant ce soir."`,
    );
  });

  it("generates a message id when none is given", () => {
    const one = createDelegation({ from: JULES, to: OPAL, task: "T", context: "C", contextId: JULES_THREAD });
    const two = createDelegation({ from: JULES, to: OPAL, task: "T", context: "C", contextId: JULES_THREAD });
    expect(one.messageId).toMatch(/^[0-9a-f-]{36}$/);
    expect(one.messageId).not.toBe(two.messageId);
    expect(validateA2AMessage(one)).toEqual([]);
  });

  it("rejects a delegation without task, context, sender, recipient, or thread", () => {
    const good = createDelegation({ from: JULES, to: OPAL, task: "T", context: "C", contextId: JULES_THREAD });
    expect(validateA2AMessage({ ...good, parts: [] })).toContain("parts must be a non-empty array");
    expect(validateA2AMessage({ ...good, metadata: { ...good.metadata, context: "" } }))
      .toContain("metadata.context must be a non-empty string for a delegation");
    expect(validateA2AMessage({ ...good, metadata: { ...good.metadata, from: "" } }))
      .toContain("metadata.from must be a non-empty string");
    expect(validateA2AMessage({ ...good, metadata: { ...good.metadata, to: JULES } }))
      .toContain("metadata.from and metadata.to must differ");
    expect(validateA2AMessage({ ...good, contextId: "" })).toContain("contextId must be a non-empty string");
    expect(validateA2AMessage({ ...good, metadata: { ...good.metadata, replyBy: "demain" } }))
      .toContain("metadata.replyBy must be an ISO 8601 date string when present");
    expect(validateA2AMessage({ ...good, kind: "task" })).toContain('kind must be "message", got task');
    expect(validateA2AMessage({ ...good, role: "user" })).toContain('role must be "agent", got user');
    expect(validateA2AMessage(null)).toEqual(["not an object"]);
    expect(isA2AMessage({ ...good, parts: [] })).toBe(false);
  });
});

describe("A2A report (agent -> Jules)", () => {
  it("carries done, blocked, and needs-approval, each with its detail", () => {
    for (const status of ["done", "blocked", "needs-approval"] as const) {
      const message = createReport({
        from: OPAL, to: JULES, status, detail: "La démo est vérifiée.",
        contextId: JULES_THREAD, taskId: "task-barbiel-check", messageId: `msg-report-${status}`,
      });
      expect(validateA2AMessage(message)).toEqual([]);
      expect(message.metadata.report).toEqual({ status, detail: "La démo est vérifiée." });
      expect(traceA2AMessage(message)).toContain(`a2a report ${OPAL} -> ${JULES}`);
    }
    const bad = createReport({ from: OPAL, to: JULES, status: "done", detail: "", contextId: JULES_THREAD });
    expect(validateA2AMessage(bad)).toContain("report.detail must be a non-empty string");
    const wrong = { ...createReport({ from: OPAL, to: JULES, status: "done", detail: "ok", contextId: JULES_THREAD }),
      metadata: { protocol: "a2a/1.0", delegation: "report", from: OPAL, to: JULES, report: { status: "flying", detail: "ok" } } };
    expect(validateA2AMessage(wrong)).toContain("report.status must be one of done, blocked, needs-approval");
  });
});

describe("A2A approval request", () => {
  it("carries the approval id with the real 15-minute timer by default", () => {
    const message = createApprovalRequest({
      from: JULES, to: OPAL, approvalId: "appr-1", contextId: JULES_THREAD, messageId: "msg-appr-1",
    });
    expect(validateA2AMessage(message)).toEqual([]);
    expect(message.metadata.approval).toEqual({ approvalId: "appr-1", expiresInMinutes: 15 });
    const timed = createApprovalRequest({
      from: JULES, to: OPAL, approvalId: "appr-2", contextId: JULES_THREAD, expiresInMinutes: 5, messageId: "msg-appr-2",
    });
    expect(timed.metadata.approval!.expiresInMinutes).toBe(5);
    const bad = { ...message, metadata: { ...message.metadata, approval: { approvalId: "", expiresInMinutes: 0 } } };
    expect(validateA2AMessage(bad)).toEqual([
      "approval.approvalId must be a non-empty string",
      "approval.expiresInMinutes must be a positive number",
    ]);
  });
});

describe("A2A team state", () => {
  it("shares working, idle, and needs-you on a thread", () => {
    for (const status of ["working", "idle", "needs-you"] as const) {
      const message = createTeamState({
        from: OPAL, to: JULES, status, threadId: OPAL_THREAD, contextId: JULES_THREAD, messageId: `msg-state-${status}`,
      });
      expect(validateA2AMessage(message)).toEqual([]);
      expect(message.metadata.teamState).toEqual({ status, threadId: OPAL_THREAD });
    }
    const bad = { ...createTeamState({ from: OPAL, to: JULES, status: "idle", threadId: OPAL_THREAD, contextId: JULES_THREAD }),
      metadata: { protocol: "a2a/1.0", delegation: "team-state", from: OPAL, to: JULES, teamState: { status: "away", threadId: "" } } };
    expect(validateA2AMessage(bad)).toEqual([
      "teamState.status must be one of working, idle, needs-you",
      "teamState.threadId must be a non-empty string",
    ]);
  });
});

describe("A2A envelope guards", () => {
  it("refuses an unknown delegation kind and a foreign protocol", () => {
    const good = createDelegation({ from: JULES, to: OPAL, task: "T", context: "C", contextId: JULES_THREAD });
    expect(validateA2AMessage({ ...good, metadata: { ...good.metadata, delegation: "shout" } }))
      .toContain("metadata.delegation must be one of delegate, report, approval-request, team-state");
    expect(validateA2AMessage({ ...good, metadata: { ...good.metadata, protocol: "a2a/2.0" } }))
      .toContain('metadata.protocol must be "a2a/1.0", got a2a/2.0');
    expect(validateA2AMessage({ ...good, metadata: undefined })).toContain("metadata must be an object");
  });
});
