import { describe, expect, it } from "vitest";
import { defaultReferenceDomainOrder, modeToken, Namespace, ns, runGauntlet, streamOrder, validateTag, type ScoreAdapter } from "./sweep";

describe("sweep namespaces (Harness² core/schedule.py port)", () => {
  it("mode tokens: parallel -> agg, sequential -> seq", () => {
    expect(modeToken("parallel")).toBe("agg");
    expect(modeToken("seq")).toBe("seq");
    expect(() => modeToken("weird")).toThrow(/unknown mode/);
  });
  it("namespace: benchmark-substrate-mode-k, seed and tag appended", () => {
    expect(ns("jb", "oc", "agg", 2)).toBe("jb-oc-agg2");
    expect(ns("jb", "oc", "agg", 2, { seed: 7 })).toBe("jb-oc-agg2-s7");
    expect(ns("jb", "oc", "agg", 2, { seed: 7, tag: "v13" })).toBe("jb-oc-agg2-s7-v13");
    expect(() => ns("jb", "", "agg", 2)).toThrow(/substrate/);
    expect(() => ns("jb", "oc", "weird", 2)).toThrow(/unknown mode/);
  });
  it("validateTag refuses a seed-shaped tag", () => {
    expect(() => validateTag("s7")).toThrow(/seed segment/);
    expect(() => validateTag("a/b")).toThrow();
    expect(() => validateTag("")).not.toThrow();
  });
  it("Namespace run ids and task dirs", () => {
    const n = new Namespace("jb", "oc", "agg", 2, 7, "v13");
    expect(n.toString()).toBe("jb-oc-agg2-s7-v13");
    expect(n.runId("t1", "screen")).toBe("jb-oc-agg2-s7-v13/t1/screen");
    expect(n.taskDir("/runs", "a/b")).toBe("/runs/jb-oc-agg2-s7-v13/a__b");
    expect(Namespace.glob("jb", "oc", 2)).toEqual(["jb-oc-*2", "jb-oc-*2-*"]);
  });
});

describe("stream order (Harness² core/schedule.py port)", () => {
  const byDomain = { b: ["t2", "t1"], a: ["t3"] };
  it("seed=null is the reference order, tasks sorted", () => {
    expect(streamOrder(byDomain, null, ["a", "b"])).toEqual([["a", "t3"], ["b", "t1"], ["b", "t2"]]);
  });
  it("seed=null refuses an uncovered domain", () => {
    expect(() => streamOrder(byDomain, null, ["a"])).toThrow(/does not cover/);
  });
  it("a seed depends only on (seed, domain, task set): dropping a domain leaves the other stream identical", () => {
    const full = streamOrder(byDomain, 7, []);
    const reduced = streamOrder({ a: ["t3"] }, 7, []);
    expect(full.filter(([d]) => d === "a")).toEqual(reduced);
  });
  it("default reference order is descending task count, then name", () => {
    expect(defaultReferenceDomainOrder(byDomain)).toEqual(["b", "a"]);
  });
});

describe("gauntlet loop (judge → fix → re-judge)", () => {
  it("stops at round 1 when everything passes", () => {
    const adapter: ScoreAdapter = { score: () => ({ n_passed: 3, n_criteria: 3 }) };
    const report = runGauntlet(
      [{ taskId: "t1", domain: "study", label: "screen" }],
      adapter,
      () => { throw new Error("no fix should run"); },
      { namespace: "g", k: 1 },
    );
    expect(report.verdict).toBe("pass");
    expect(report.rounds).toHaveLength(1);
    expect(report.rounds[0]!.passed).toBe(1);
    expect(report.open).toEqual([]);
  });
  it("fixes once, re-judges, and records the second clean round", () => {
    let fixed = 0;
    const adapter: ScoreAdapter = {
      score: () => (fixed > 0 ? { n_passed: 2, n_criteria: 2 } : { n_passed: 1, n_criteria: 2 }),
    };
    const report = runGauntlet(
      [{ taskId: "t1", domain: "study", label: "screen" }],
      adapter,
      () => { fixed++; },
      { namespace: "g", k: 1 },
    );
    expect(report.verdict).toBe("pass");
    expect(report.rounds).toHaveLength(2);
    expect(report.rounds[0]!.failed).toBe(1);
    expect(report.rounds[1]!.passed).toBe(1);
    expect(report.secondCleanRound).toBe(true);
    expect(fixed).toBe(1);
  });
  it("leaves the failing screen open after the round cap", () => {
    const adapter: ScoreAdapter = { score: () => ({ n_passed: 0, n_criteria: 2 }) };
    const report = runGauntlet(
      [{ taskId: "t1", domain: "study", label: "screen" }],
      adapter,
      () => {},
      { namespace: "g", k: 1, maxRounds: 2 },
    );
    expect(report.verdict).toBe("fail");
    expect(report.rounds).toHaveLength(2);
    expect(report.open).toEqual(["t1"]);
    expect(report.secondCleanRound).toBe(false);
  });
});
