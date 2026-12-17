import { describe, expect, it } from "vitest";
import {
  AGENT_INIT_PHASES, assertChefAdmission, DIRECTOR_RULES, initAgentInOrder,
  mergeAcceptedSessionSpawnsForRun, nextSpeaker, retireAcceptedSessionSpawnCompletionForRun,
  runDirectorLoop, type ChefAgent,
} from "./chef";

const ROSTER: ChefAgent[] = [
  { id: "jules", name: "Jules", role: "teacher" },
  { id: "astra", name: "Astra", role: "assistant" },
  { id: "jojo", name: "Jojo", role: "student" },
];

describe("chef director loop (OpenMAIC director-loop port)", () => {
  it("the teacher speaks first for a substantive turn", () => {
    expect(nextSpeaker(ROSTER, [], { substantive: true })?.id).toBe("jules");
  });
  it("never repeats a speaker and never the same role twice in a row", () => {
    const turn = runDirectorLoop(ROSTER, { substantive: true });
    expect(turn.spoke).toEqual(["jules", "astra", "jojo"]);
    expect(new Set(turn.spoke).size).toBe(3);
  });
  it("ends with exactly one terminal action", () => {
    expect(runDirectorLoop(ROSTER).terminal).toBe("cue_user");
    expect(runDirectorLoop(ROSTER, { terminal: "close_session" }).terminal).toBe("close_session");
  });
  it("returns null when everyone spoke", () => {
    expect(nextSpeaker(ROSTER, ["jules", "astra", "jojo"])).toBeNull();
  });
  it("the routing rules are the ten OpenMAIC rules, adapted", () => {
    expect(DIRECTOR_RULES).toHaveLength(10);
    expect(DIRECTOR_RULES[0]).toContain("teacher");
  });
});

describe("spawn receipts (OpenClaw accepted-session-spawn port)", () => {
  it("the first receipt for a run id wins; a reused run id never inherits another run's children", () => {
    const receipts = new Map();
    const merged = mergeAcceptedSessionSpawnsForRun(receipts, [
      { runId: "r1", childSessionKey: "c1", expectsCompletionMessage: true },
      { runId: "r1", childSessionKey: "c2", expectsCompletionMessage: true },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]!.childSessionKey).toBe("c1");
  });
  it("settlement preserves acceptance but ends the owed completion", () => {
    const receipts = new Map();
    mergeAcceptedSessionSpawnsForRun(receipts, [
      { runId: "r1", childSessionKey: "c1", expectsCompletionMessage: true },
    ]);
    retireAcceptedSessionSpawnCompletionForRun(receipts, { runId: "r1", childSessionKey: "c1" });
    expect(receipts.get("r1")!.expectsCompletionMessage).toBe(false);
    expect(receipts.has("r1")).toBe(true);
  });
  it("retiring the wrong child key changes nothing", () => {
    const receipts = new Map();
    mergeAcceptedSessionSpawnsForRun(receipts, [
      { runId: "r1", childSessionKey: "c1", expectsCompletionMessage: true },
    ]);
    retireAcceptedSessionSpawnCompletionForRun(receipts, { runId: "r1", childSessionKey: "c2" });
    expect(receipts.get("r1")!.expectsCompletionMessage).toBe(true);
  });
});

describe("admission (OpenClaw admitted-run-context port)", () => {
  it("only the chef admits a spawn", () => {
    expect(() => assertChefAdmission("jules", "jules")).not.toThrow();
    expect(() => assertChefAdmission("astra", "jules")).toThrow(/only the chef/);
  });
});

describe("init phases (Hermes agent_init port)", () => {
  it("phases run in the load-bearing order", () => {
    const ran = initAgentInOrder(() => {});
    expect(ran).toEqual([...AGENT_INIT_PHASES]);
    expect(ran[0]).toBe("routing");
    expect(ran[ran.length - 1]).toBe("context-engine");
  });
});
