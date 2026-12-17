// Metacognitive dashboard (M14): summaries read from the event journal.
import { describe, expect, it } from "vitest";

import { summarizeLearning } from "./metacognition";
import { emptyStudentModel, recordQuizAnswer, recordSolutionRequest, recordTutorAttempt } from "./student-model";

describe("summarizeLearning", () => {
  it("reports nothing invented for an empty model", () => {
    const summary = summarizeLearning(emptyStudentModel());
    expect(summary.attempts).toBe(0);
    expect(summary.correctRate).toBeNull();
    expect(summary.insights).toEqual(["study.meta.noData"]);
    expect(summary.mostWorked).toEqual([]);
  });
  it("counts attempts, rate, solutions and error classes from the journal", () => {
    const model = emptyStudentModel();
    const now = Date.now();
    recordTutorAttempt(model, "t-deriv", true, null, "f", "h", now);
    recordTutorAttempt(model, "t-deriv", false, "application", "f", "h", now);
    recordTutorAttempt(model, "t-kinetic", false, "metacognitive", "f", "h", now);
    recordSolutionRequest(model, "maths-l03", now);
    const summary = summarizeLearning(model, now);
    expect(summary.attempts).toBe(3);
    expect(summary.correct).toBe(1);
    expect(summary.correctRate).toBeCloseTo(1 / 3);
    expect(summary.solutionRequests).toBe(1);
    expect(summary.applicationErrors).toBe(1);
    expect(summary.metacognitiveErrors).toBe(1);
    expect(summary.errorCards).toBe(2);
    expect(summary.openRemediations).toBe(2);
    expect(summary.mostWorked[0]).toMatchObject({ skillId: "maths-l03", attempts: 2 });
    expect(summary.activeDaysLast7).toBe(1);
    expect(summary.insights).toContain("study.meta.lowRate");
  });
  it("names a strong rate and a regular streak only when the numbers show them", () => {
    const model = emptyStudentModel();
    const now = Date.now();
    for (let day = 0; day < 3; day += 1) {
      recordQuizAnswer(model, "maths-l01-q1", true, "q", "w", now - day * 86400000);
    }
    const summary = summarizeLearning(model, now);
    expect(summary.correctRate).toBe(1);
    expect(summary.insights).toContain("study.meta.strongRate");
    expect(summary.insights).toContain("study.meta.regular");
    expect(summary.insights).not.toContain("study.meta.lowRate");
    expect(summary.activeDaysLast7).toBe(3);
  });
});
