import { describe, expect, it } from "vitest";
import {
  BKT_MASTERED,
  bktForget,
  bktLow,
  bktMastered,
  bktSkills,
  bktUpdate,
  defaultBktParams,
} from "./bkt";

describe("bkt", () => {
  it("starts at the OATutor default 0.1 and is low", () => {
    const params = defaultBktParams();
    expect(params.pLearned).toBe(0.1);
    expect(params.pTransit).toBe(0.1);
    expect(params.pGuess).toBe(0.1);
    expect(params.pSlip).toBe(0.1);
    expect(bktLow(params)).toBe(true);
    expect(bktMastered(params)).toBe(false);
  });
  it("one correct answer moves mastery to 0.55", () => {
    const next = bktUpdate(defaultBktParams(), true);
    expect(next.pLearned).toBeCloseTo(0.55, 6);
    expect(bktLow(next)).toBe(false);
    expect(bktMastered(next)).toBe(false);
  });
  it("two correct answers in a row clear the 0.90 gate", () => {
    let params = defaultBktParams();
    params = bktUpdate(params, true);
    params = bktUpdate(params, true);
    expect(params.pLearned).toBeCloseTo(0.925, 3);
    expect(bktMastered(params)).toBe(true);
  });
  it("a wrong answer after a correct one drops mastery hard", () => {
    let params = defaultBktParams();
    params = bktUpdate(params, true);
    params = bktUpdate(params, false);
    expect(params.pLearned).toBeCloseTo(0.2076, 3);
    expect(bktLow(params)).toBe(true);
  });
  it("a first wrong answer barely moves mastery", () => {
    const next = bktUpdate(defaultBktParams(), false);
    expect(next.pLearned).toBeCloseTo(0.111, 3);
  });
  it("many correct answers approach 1 without exceeding it", () => {
    let params = defaultBktParams();
    for (let i = 0; i < 5; i++) params = bktUpdate(params, true);
    expect(params.pLearned).toBeGreaterThan(0.99);
    expect(params.pLearned).toBeLessThanOrEqual(1);
  });
  it("forgetting halves mastery every 30 days", () => {
    let params = defaultBktParams();
    params = bktUpdate(params, true); // 0.55
    expect(bktForget(params, 30).pLearned).toBeCloseTo(0.275, 6);
    expect(bktForget(params, 60).pLearned).toBeCloseTo(0.1375, 6);
    expect(bktForget(params, 0).pLearned).toBe(0.55);
  });
  it("covers the 66 programme chapters as skills", () => {
    const skills = bktSkills();
    expect(skills.length).toBe(66);
    expect(skills[0]).toEqual({ id: "maths-l01", title: "Limites et continuité", subjectId: "maths" });
    expect(BKT_MASTERED).toBe(0.9);
  });
});
