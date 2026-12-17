import { describe, expect, it } from "vitest";
import {
  calculateMastery,
  emptyProgress,
  gradeInteraction,
  hintFor,
  markQuestionAwaiting,
  nextStepFor,
  recordQuestionAnswer,
  registerQuestion,
} from "./dt-service";
import type { DtObjective } from "./dt-policy";
import type { PendingQuestion } from "./dt-question-card";

const OBJECTIVES: DtObjective[] = [
  { id: "t-deriv", name: "Dérivée en un point", type: "procedure", moduleId: "analyse", moduleName: "Analyse", order: 1 },
];

const pending = (over: Partial<PendingQuestion> = {}): PendingQuestion => ({
  questionId: "q1",
  prompt: "Calcule f'(2) pour f(x) = x³ − 3x.",
  questionType: "short",
  expectedAnswer: "9",
  knowledgePointId: "t-deriv",
  moduleId: "analyse",
  difficulty: "medium",
  options: [],
  ...over,
});

describe("dt-service", () => {
  it("register → await → answer → grade: the full loop", () => {
    const progress = emptyProgress();
    const card = registerQuestion(progress, pending());
    expect(card.questionId).toBe("q1");
    expect(card).not.toHaveProperty("expectedAnswer");
    expect(markQuestionAwaiting(progress)?.attempt).toBe(1);
    expect(recordQuestionAnswer(progress, "9")).toBe(true);
    const outcome = gradeInteraction(progress, OBJECTIVES);
    expect(outcome?.result.isCorrect).toBe(true);
    expect(outcome?.replayed).toBe(false);
    expect(outcome?.mastery).toBe(0.5);
    expect(progress.reviewQueue).toHaveLength(1);
  });
  it("a wrong answer classifies the error and lowers nothing silently", () => {
    const progress = emptyProgress();
    registerQuestion(progress, pending());
    recordQuestionAnswer(progress, "6");
    const outcome = gradeInteraction(progress, OBJECTIVES);
    expect(outcome?.result.isCorrect).toBe(false);
    expect(progress.attempts["t-deriv"]?.[0]?.errorClass).toBe("application");
    expect(outcome?.mastery).toBe(0);
  });
  it("grading the same question twice replays the stored result", () => {
    const progress = emptyProgress();
    registerQuestion(progress, pending());
    recordQuestionAnswer(progress, "9");
    const first = gradeInteraction(progress, OBJECTIVES);
    registerQuestion(progress, pending());
    const second = gradeInteraction(progress, OBJECTIVES, { answer: "6" });
    expect(second?.replayed).toBe(true);
    expect(second?.result.isCorrect).toBe(true);
    expect(progress.attempts["t-deriv"]).toHaveLength(1);
    expect(first?.result).toEqual(second?.result);
  });
  it("a blank answer is metacognitive and never correct", () => {
    const progress = emptyProgress();
    registerQuestion(progress, pending());
    recordQuestionAnswer(progress, "");
    const outcome = gradeInteraction(progress, OBJECTIVES);
    expect(outcome?.result.isCorrect).toBe(false);
    expect(progress.attempts["t-deriv"]?.[0]?.errorClass).toBe("metacognitive");
  });
  it("the next step is answer_pending while a question awaits", () => {
    const progress = emptyProgress();
    registerQuestion(progress, pending());
    expect(nextStepFor(progress, OBJECTIVES).action).toBe("answer_pending");
  });
  it("mastery needs three good answers to reach 1.0 (confidence cap)", () => {
    const progress = emptyProgress();
    for (let i = 0; i < 3; i++) {
      registerQuestion(progress, pending({ questionId: `q${i + 1}` }));
      recordQuestionAnswer(progress, "9");
      gradeInteraction(progress, OBJECTIVES);
    }
    expect(calculateMastery(progress, "t-deriv")).toBe(1);
  });
  it("a hint never states the answer", () => {
    const progress = emptyProgress();
    registerQuestion(progress, pending());
    recordQuestionAnswer(progress, "6");
    const hint = hintFor(progress, "small", { question: pending().prompt });
    expect(hint).toBeTruthy();
    expect(hint).not.toContain("9");
  });
});
