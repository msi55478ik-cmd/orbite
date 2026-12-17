import { describe, expect, it } from "vitest";
import { firstValueFrom, toArray } from "rxjs";
import { MausbotStateAgent } from "./mausbot-state-agent";

function input(overrides: Record<string, unknown> = {}) {
  return {
    threadId: "thread-team",
    runId: "run-1",
    messages: [],
    tools: [],
    context: [],
    ...overrides,
  } as Parameters<MausbotStateAgent["run"]>[0];
}

function run(agent: MausbotStateAgent, overrides: Record<string, unknown> = {}) {
  return firstValueFrom(agent.run(input(overrides)).pipe(toArray()));
}

describe("MausbotStateAgent", () => {
  it("mirrors the team snapshot and starts the working subagents", async () => {
    const snapshot = {
      bots: [
        { id: "b-jules", name: "Jules", kind: "working" },
        { id: "b-opal", name: "Opal", kind: "needs-you" },
        { id: "b-todd", name: "Todd", kind: "idle" },
      ],
      counts: { needsYou: 1, working: 1, waitingTeammate: 0, idle: 1 },
    };
    const events = await run(new MausbotStateAgent("mausbot-team", "MausBot team state"), {
      forwardedProps: { state: { kind: "team", snapshot } },
    });
    expect(events.map((e) => e.type)).toEqual([
      "RUN_STARTED",
      "STATE_SNAPSHOT",
      "SUBAGENT_STARTED",
      "TEXT_MESSAGE_START",
      "TEXT_MESSAGE_CONTENT",
      "TEXT_MESSAGE_END",
      "RUN_FINISHED",
    ]);
    const snap = events.find((e) => e.type === "STATE_SNAPSHOT") as { snapshot: unknown };
    expect(snap.snapshot).toEqual(snapshot);
    const sub = events.find((e) => e.type === "SUBAGENT_STARTED") as { subagentRunId: string; name: string };
    expect(sub.name).toBe("Jules");
    expect(sub.subagentRunId).toContain("b-jules");
    const text = events.find((e) => e.type === "TEXT_MESSAGE_CONTENT") as { delta: string };
    expect(text.delta).toBe("Équipe : 1 en attente, 1 au travail, 1 au repos.");
    for (const event of events.filter((e) => e.type !== "RUN_STARTED" && e.type !== "RUN_FINISHED")) {
      expect((event as { threadId?: unknown }).threadId).toBeUndefined();
      expect((event as { runId?: unknown }).runId).toBeUndefined();
    }
  });

  it("closes the done plan steps and reports the count", async () => {
    const snapshot = {
      threadId: "thread-jules",
      done: 1,
      total: 3,
      steps: [
        { id: "s1", text: "Ask for the GitHub username", done: true, state: "done" },
        { id: "s2", text: "Clone the repository", done: false, state: "current" },
        { id: "s3", text: "Open the project", done: false, state: "todo" },
      ],
    };
    const events = await run(new MausbotStateAgent("mausbot-plan", "MausBot plan state"), {
      forwardedProps: { state: { kind: "plan", snapshot } },
    });
    expect(events.map((e) => e.type)).toEqual([
      "RUN_STARTED",
      "STATE_SNAPSHOT",
      "STEP_STARTED",
      "STEP_FINISHED",
      "TEXT_MESSAGE_START",
      "TEXT_MESSAGE_CONTENT",
      "TEXT_MESSAGE_END",
      "RUN_FINISHED",
    ]);
    const step = events.find((e) => e.type === "STEP_STARTED") as { stepName: string };
    expect(step.stepName).toBe("Ask for the GitHub username");
    const text = events.find((e) => e.type === "TEXT_MESSAGE_CONTENT") as { delta: string };
    expect(text.delta).toBe("Plan : 1 sur 3 étapes faites.");
  });

  it("reports the study counts", async () => {
    const snapshot = { tab: "quiz", due: 396, mastered: 0, total: 727 };
    const events = await run(new MausbotStateAgent("mausbot-study", "MausBot study state"), {
      forwardedProps: { state: { kind: "study", snapshot } },
    });
    expect(events.map((e) => e.type)).toEqual([
      "RUN_STARTED",
      "STATE_SNAPSHOT",
      "TEXT_MESSAGE_START",
      "TEXT_MESSAGE_CONTENT",
      "TEXT_MESSAGE_END",
      "RUN_FINISHED",
    ]);
    const text = events.find((e) => e.type === "TEXT_MESSAGE_CONTENT") as { delta: string };
    expect(text.delta).toBe("Études : 396 cartes dues, 0 maîtrisées sur 727.");
  });

  it("answers that nothing was received when no state is forwarded", async () => {
    const events = await run(new MausbotStateAgent("mausbot-team", "MausBot team state"));
    expect(events.map((e) => e.type)).toEqual(["RUN_STARTED", "TEXT_MESSAGE_START", "TEXT_MESSAGE_CONTENT", "TEXT_MESSAGE_END", "RUN_FINISHED"]);
  });

  it("resumes on a resolved entry with the tool result and a confirmation", async () => {
    const events = await run(new MausbotStateAgent("mausbot-plan", "MausBot plan state"), {
      resume: [{ interruptId: "int-1", status: "resolved", payload: { decision: "allow" } }],
    });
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
  });
});
