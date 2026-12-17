import { describe, expect, it } from "vitest";

import type { Bot, Message } from "@/state/store";
import { collectTeamApprovals, pendingCounts } from "./TeamApprovals";

const message = (overrides: Partial<Message> & { id: string }): Message => ({
  role: "bot",
  kind: "options",
  at: 1,
  ...overrides,
} as Message);

const bot = (overrides: Partial<Bot> & { id: string; name: string }): Bot => ({
  threadId: `thread-${overrides.id}`,
  messages: [],
  ...overrides,
} as unknown as Bot);

describe("collectTeamApprovals", () => {
  it("collects pending tool approvals and questions, and decided cards as history", () => {
    const opal = bot({
      id: "opal",
      name: "Opal",
      messages: [
        message({
          id: "q1",
          at: 10,
          card: {
            title: "GitHub",
            subtitle: "Quel est ton nom utilisateur GitHub pour les acces au projet ?",
            options: [],
            requestId: "elicit-1",
            requestType: "question",
          },
        }),
        message({
          id: "a1",
          at: 20,
          card: {
            title: "Approval needed",
            subtitle: "rm -rf build",
            options: ["Allow", "Deny"],
            requestId: "r1",
            tool: "Bash",
          },
        }),
        message({
          id: "a2",
          at: 5,
          card: {
            title: "Approval needed",
            subtitle: "cat notes.txt",
            options: ["Allow", "Deny"],
            requestId: "r2",
            tool: "Bash",
            answered: "allow",
          },
        }),
        message({
          id: "a3",
          at: 6,
          card: {
            title: "Approval needed",
            subtitle: "old",
            options: ["Allow", "Deny"],
            requestId: "r3",
            tool: "Bash",
            answered: "deny",
            dismissed: true,
          },
        }),
        message({
          id: "a4",
          at: 7,
          card: {
            title: "Routine",
            subtitle: "routine",
            options: ["Allow", "Deny"],
            requestId: "r4",
            tool: "Bash",
            routineRequest: { version: 1, requestId: "r4", botId: "opal", threadId: "thread-opal", createdAt: 1 },
          },
        }),
      ],
    });
    const { pending, decided } = collectTeamApprovals([opal]);
    expect(pending.map((item) => [item.kind, item.message.card?.requestId])).toEqual([
      ["question", "elicit-1"],
      ["approval", "r1"],
    ]);
    expect(pending[1]!.pending?.requestId).toBe("r1");
    expect(decided.map((item) => item.message.card?.requestId)).toEqual(["r3", "r2"]);
  });

  it("skips hidden bots and cards without a request", () => {
    const hidden = bot({ id: "hidden", name: "Hidden", hidden: true, messages: [message({ id: "x", card: { requestId: "rx", tool: "Bash", options: [] } })] });
    const plain = bot({ id: "plain", name: "Plain", messages: [message({ id: "y", card: { title: "Hello", options: ["Ok"] } })] });
    expect(collectTeamApprovals([hidden, plain])).toEqual({ pending: [], decided: [] });
  });

  it("lists a re-emitted request once, keeping the newest message", () => {
    const opal = bot({
      id: "opal",
      name: "Opal",
      messages: [
        message({
          id: "q1",
          at: 10,
          card: {
            title: "Your bot has a question",
            subtitle: "github: Quel est ton nom utilisateur GitHub pour les acces au projet ?",
            options: [],
            requestId: "elicitation:elicit-1",
            requestType: "question",
          },
        }),
        message({
          id: "q2",
          at: 20,
          card: {
            title: "Your bot has a question",
            subtitle: "github: Quel est ton nom utilisateur GitHub pour les acces au projet ?",
            options: [],
            requestId: "elicitation:elicit-1",
            requestType: "question",
          },
        }),
      ],
    });
    const { pending, decided } = collectTeamApprovals([opal]);
    expect(pending.map((item) => item.message.id)).toEqual(["q2"]);
    expect(decided).toEqual([]);
  });

  it("counts pending questions and approvals separately for the waiting header", () => {
    const opal = bot({
      id: "opal",
      name: "Opal",
      messages: [
        message({ id: "q1", at: 10, card: { requestId: "elicit-1", requestType: "question", options: [] } }),
        message({ id: "a1", at: 20, card: { requestId: "r1", tool: "Bash", options: ["Allow", "Deny"] } }),
        message({ id: "a2", at: 21, card: { requestId: "r2", tool: "Bash", options: ["Allow", "Deny"] } }),
      ],
    });
    const { pending } = collectTeamApprovals([opal]);
    expect(pendingCounts(pending)).toEqual({ questions: 1, approvals: 2 });
    expect(pendingCounts([])).toEqual({ questions: 0, approvals: 0 });
  });
});
