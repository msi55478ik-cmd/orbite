import { describe, expect, it } from "vitest";
import {
  dueReviews,
  gateThreshold,
  isMastered,
  nextObjective,
  type DtObjective,
  type DtPolicyProgress,
} from "./dt-policy";

const OBJECTIVES: DtObjective[] = [
  { id: "deriv", name: "Dérivée", type: "procedure", moduleId: "m1", moduleName: "Analyse", order: 1 },
  { id: "lim", name: "Limites", type: "concept", moduleId: "m1", moduleName: "Analyse", order: 2 },
];

const base = (): DtPolicyProgress => ({
  masteryLevels: {},
  qualitativeMastery: {},
  attempts: {},
  seen: {},
  reviewQueue: [],
});

describe("dt-policy", () => {
  it("the quantitative gate is 0.9, qualitative types report 1.0", () => {
    expect(gateThreshold("procedure")).toBe(0.9);
    expect(gateThreshold("memory")).toBe(0.9);
    expect(gateThreshold("concept")).toBe(1.0);
  });
  it("a new objective probes first, then practices until the gate clears", () => {
    const step = nextObjective(base(), OBJECTIVES);
    expect(step.action).toBe("probe");
    expect(step.knowledgePointId).toBe("deriv");
    const seen = { ...base(), seen: { deriv: true }, masteryLevels: { deriv: 0.5 } };
    const practice = nextObjective(seen, OBJECTIVES);
    expect(practice.action).toBe("practice");
    expect(practice.mastery).toBe(0.5);
    expect(practice.threshold).toBe(0.9);
  });
  it("mastered objectives are skipped: the gate is the cursor", () => {
    const progress = { ...base(), masteryLevels: { deriv: 1 }, seen: { deriv: true, lim: true } };
    const step = nextObjective(progress, OBJECTIVES);
    expect(step.knowledgePointId).toBe("lim");
    expect(step.action).toBe("assess");
  });
  it("a qualitative objective needs a recorded pass, not a score", () => {
    const progress = { ...base(), masteryLevels: { lim: 1 }, qualitativeMastery: {} };
    expect(isMastered(progress, OBJECTIVES[1]!)).toBe(false);
    const passed = { ...progress, qualitativeMastery: { lim: true } };
    expect(isMastered(passed, OBJECTIVES[1]!)).toBe(true);
  });
  it("due reviews only cover mastered objectives, highest risk first", () => {
    const progress: DtPolicyProgress = {
      ...base(),
      masteryLevels: { deriv: 1 },
      reviewQueue: [
        { knowledgePointId: "deriv", dueAt: 1000, forgettingRisk: 0.2, priority: 1, reason: "" },
        { knowledgePointId: "deriv", dueAt: 500, forgettingRisk: 0.8, priority: 1, reason: "" },
        { knowledgePointId: "lim", dueAt: 100, forgettingRisk: 0.9, priority: 1, reason: "" },
      ],
    };
    const due = dueReviews(progress, OBJECTIVES, 2000);
    expect(due.map((t) => t.dueAt)).toEqual([500, 1000]);
  });
  it("everything mastered and nothing due completes the path", () => {
    const progress: DtPolicyProgress = {
      ...base(),
      masteryLevels: { deriv: 1 },
      qualitativeMastery: { lim: true },
      seen: { deriv: true, lim: true },
    };
    expect(nextObjective(progress, OBJECTIVES).action).toBe("complete");
  });
});
