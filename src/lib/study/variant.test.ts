import { describe, expect, it } from "vitest";
import { TUTOR_EXERCISES } from "./bank";
import { glowsGrows, levelForMastery, variantAnswers, variantOf } from "./variant";

const deriv = TUTOR_EXERCISES.find((exercise) => exercise.id === "t-deriv")!;
const arith = TUTOR_EXERCISES.find((exercise) => exercise.id === "t-arith")!;
const kinetic = TUTOR_EXERCISES.find((exercise) => exercise.id === "t-kinetic")!;

describe("variant generator", () => {
  it("is deterministic per seed and level, and differs across seeds", () => {
    expect(variantOf(deriv, 7, "medium")).toEqual(variantOf(deriv, 7, "medium"));
    expect(variantOf(deriv, 7, "medium").statement).not.toBe(variantOf(deriv, 8, "medium").statement);
    expect(variantOf(deriv, 7, "easy").id).toBe("t-deriv-v7");
  });

  it("recomputes the derivative answer by executing the formula", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const variant = variantOf(deriv, seed, "medium");
      const match = variant.statement.match(/x³ − (\d+)x\. Calcule f'\((\d+)\)/);
      expect(match).not.toBeNull();
      const a = Number(match![1]);
      const b = Number(match![2]);
      expect(variant.answer).toBe(variantAnswers.derivAnswer(a, b));
      expect(variant.hints[1]).toContain(`3x² − ${a}`);
      expect(variant.hints[2]).toContain(`x par ${b}`);
    }
  });

  it("recomputes the arithmetic-sequence answer by executing the formula", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const variant = variantOf(arith, seed, "hard");
      const match = variant.statement.match(/u_0 = (\d+) et pour raison r = (\d+)\. Calcule u_(\d+)/);
      expect(match).not.toBeNull();
      expect(variant.answer).toBe(
        variantAnswers.arithAnswer(Number(match![1]), Number(match![2]), Number(match![3])),
      );
    }
  });

  it("recomputes the kinetic-energy answer by executing the formula", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const variant = variantOf(kinetic, seed, "easy");
      const match = variant.statement.match(/masse (\d+) kg qui se déplace à (\d+) m\/s/);
      expect(match).not.toBeNull();
      expect(variant.answer).toBe(variantAnswers.kineticAnswer(Number(match![1]), Number(match![2])));
    }
  });

  it("keeps the tutor shape: 4 questions, 3 hints, same subject and tolerance", () => {
    for (const base of [deriv, arith, kinetic]) {
      const variant = variantOf(base, 3, "medium");
      expect(variant.questions).toHaveLength(4);
      expect(variant.hints).toHaveLength(3);
      expect(variant.subject).toBe(base.subject);
      expect(variant.tolerance).toBe(base.tolerance);
      expect(variant.unit).toBe(base.unit);
    }
  });

  it("levels follow BKT: weak easy, mid medium, mastered hard", () => {
    expect(levelForMastery(0.1)).toBe("easy");
    expect(levelForMastery(0.49)).toBe("easy");
    expect(levelForMastery(0.5)).toBe("medium");
    expect(levelForMastery(0.85)).toBe("medium");
    expect(levelForMastery(0.9)).toBe("hard");
  });
});

describe("glows and grows", () => {
  it("first try without hints is all glow", () => {
    const result = glowsGrows({ attempts: 1, correct: true, hintsUsed: 0, errorClass: null, solutionRequested: false });
    expect(result.glows).toContain("study.variant.glowFirstTry");
    expect(result.glows).toContain("study.variant.glowNoHint");
    expect(result.grows).toEqual([]);
  });

  it("a corrected digit error grows on digits, glows on the correction", () => {
    const result = glowsGrows({ attempts: 3, correct: true, hintsUsed: 1, errorClass: "application", solutionRequested: false });
    expect(result.glows).toContain("study.variant.glowCorrected");
    expect(result.grows).toContain("study.variant.growDigit");
    expect(result.grows).toContain("study.variant.growHints");
  });

  it("a solution request always grows", () => {
    const result = glowsGrows({ attempts: 1, correct: false, hintsUsed: 0, errorClass: null, solutionRequested: true });
    expect(result.grows).toContain("study.variant.growSolution");
  });
});
