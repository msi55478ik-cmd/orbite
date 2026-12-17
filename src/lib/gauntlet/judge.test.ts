import { describe, expect, it } from "vitest";
import { hasGrade, judgeOne, judgeSelections, scoredFrac, scoredGraded, scoredToJson, type ScoreAdapter } from "./judge";

const okAdapter: ScoreAdapter = {
  score: (_runDir, taskId) => (taskId === "fail" ? { n_passed: 1, n_criteria: 4 } : { n_passed: 4, n_criteria: 4 }),
};

describe("judge (Harness² core/judge.py port)", () => {
  it("a score needs a numerator and a positive denominator; zero passes is valid", () => {
    expect(hasGrade(0, 4)).toBe(true);
    expect(hasGrade(null, 4)).toBe(false);
    expect(hasGrade(2, 0)).toBe(false);
    expect(hasGrade(2, null)).toBe(false);
  });
  it("judges one run: all-pass when every criterion passes", () => {
    const s = judgeOne(okAdapter, "t1", "seq", 1, "screen", "r1", "t1");
    expect(s.nPassed).toBe(4);
    expect(s.nCriteria).toBe(4);
    expect(s.allPass).toBe(true);
    expect(scoredGraded(s)).toBe(true);
    expect(scoredFrac(s)).toBe(1);
    expect(s.error).toBe("");
  });
  it("a judge failure is an error string, never a zero", () => {
    const throwing: ScoreAdapter = { score: () => { throw new Error("boom"); } };
    const s = judgeOne(throwing, "t1", "seq", 1, "screen", "r1", "t1");
    expect(s.error).toContain("boom");
    expect(s.nPassed).toBeNull();
    expect(scoredGraded(s)).toBe(false);
    expect(scoredFrac(s)).toBeNull();
  });
  it("an empty judge result is an error, not a pass", () => {
    const empty: ScoreAdapter = { score: () => null };
    const s = judgeOne(empty, "t1", "seq", 1, "screen", "r1", "t1");
    expect(s.error).toBe("judge returned nothing");
    expect(s.allPass).toBe(false);
  });
  it("judges selections: an incomplete selection is recorded, not graded", () => {
    const rows = judgeSelections(okAdapter, [
      { taskId: "t1", k: 1, chosenLabel: "screen", chosenRunId: "r1", chosenRunDir: "t1", ok: true },
      { taskId: "t2", k: 1, ok: false },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0]!.allPass).toBe(true);
    expect(rows[1]!.error).toBe("selection did not complete successfully");
    expect(scoredGraded(rows[1]!)).toBe(false);
  });
  it("serialises with frac and graded, like upstream write()", () => {
    const rows = judgeSelections(okAdapter, [
      { taskId: "t1", k: 1, chosenLabel: "screen", chosenRunId: "r1", chosenRunDir: "t1", ok: true },
    ]);
    const parsed = JSON.parse(scoredToJson(rows)) as { frac: number; graded: boolean }[];
    expect(parsed[0]!.frac).toBe(1);
    expect(parsed[0]!.graded).toBe(true);
  });
});
