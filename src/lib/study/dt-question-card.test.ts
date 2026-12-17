import { describe, expect, it } from "vitest";
import { buildGradeResult, buildQuestionCard, type PendingQuestion } from "./dt-question-card";

const pending: PendingQuestion = {
  questionId: "q1",
  prompt: "Calcule f'(2).",
  questionType: "short",
  expectedAnswer: "9",
  knowledgePointId: "t-deriv",
  moduleId: "analyse",
  difficulty: "medium",
  options: [],
};

describe("dt-question-card", () => {
  it("the card never carries the expected answer or the explanation", () => {
    const card = buildQuestionCard(pending, { objectiveName: "Dérivée", attempt: 2 });
    expect(JSON.stringify(card)).not.toContain("9");
    expect(card.attempt).toBe(2);
    expect(card.allowFreeText).toBe(true);
  });
  it("the grade result releases the answer key only once graded", () => {
    const result = buildGradeResult({
      questionId: "q1",
      isCorrect: false,
      learnerAnswer: "6",
      correctLabel: "",
      choiceOptions: {},
      explanation: "f'(x) = 3x² − 3, donc f'(2) = 9.",
    });
    expect(result.explanation).toContain("9");
    expect(result.final).toBe(true);
  });
});
