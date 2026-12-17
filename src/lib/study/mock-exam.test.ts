// Mock exam (M11): locked paper, timed, exact grading, per-skill score.
import { describe, expect, it } from "vitest";

import { buildMockExam, formatExamTime, gradeMockExam, MOCK_EXAM_DURATION_MS } from "./mock-exam";

describe("buildMockExam", () => {
  it("builds one locked question per subject, fixed order, 10 minutes", () => {
    const exam = buildMockExam();
    expect(exam.durationMs).toBe(MOCK_EXAM_DURATION_MS);
    expect(exam.items).toHaveLength(6);
    expect(exam.items.map((item) => item.question.subject)).toEqual([
      "maths", "physique", "svt", "philo", "francais", "anglais",
    ]);
    expect(buildMockExam().items.map((item) => item.question.id)).toEqual(
      exam.items.map((item) => item.question.id),
    );
  });
  it("every item maps to a real programme skill", () => {
    for (const item of buildMockExam().items) {
      expect(item.skillId).toMatch(/^(maths|pc|svt|philo|fr|en|hg)-/);
    }
  });
});

describe("gradeMockExam", () => {
  it("scores exact answers, counts blanks wrong, breaks down per skill", () => {
    const exam = buildMockExam();
    const allRight = exam.items.map((item) => item.question.answer);
    const result = gradeMockExam(exam, allRight);
    expect(result.correct).toBe(6);
    expect(result.total).toBe(6);
    for (const entry of Object.values(result.perSkill)) {
      expect(entry).toEqual({ correct: 1, total: 1 });
    }
    const half = gradeMockExam(exam, [allRight[0]!, null, allRight[2]!, 0, 0, 0]);
    expect(half.correct).toBeLessThanOrEqual(3);
    expect(half.items[1]!.picked).toBeNull();
    expect(half.items[1]!.correct).toBe(false);
  });
});

describe("formatExamTime", () => {
  it("formats mm:ss and clamps at zero", () => {
    expect(formatExamTime(600_000)).toBe("10:00");
    expect(formatExamTime(61_500)).toBe("1:02");
    expect(formatExamTime(0)).toBe("0:00");
    expect(formatExamTime(-5000)).toBe("0:00");
  });
});
