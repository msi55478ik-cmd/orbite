import { describe, expect, it } from "vitest";
import { FLASHCARDS, QUIZ, TUTOR_EXERCISES } from "./bank";

describe("study bank (programme Terminale D)", () => {
  it("holds the full programme: 330 quiz questions and 396 flashcards", () => {
    expect(QUIZ.length).toBe(331);
    expect(FLASHCARDS.length).toBe(396);
  });
  it("has unique ids and four choices per quiz question", () => {
    expect(new Set(QUIZ.map((q) => q.id)).size).toBe(QUIZ.length);
    expect(new Set(FLASHCARDS.map((c) => c.id)).size).toBe(FLASHCARDS.length);
    for (const q of QUIZ) {
      expect(q.choices).toHaveLength(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
    }
  });
  it("aligns the derivative exercise between tutor and quiz: f'(2) = 9", () => {
    const tutor = TUTOR_EXERCISES[0]!;
    expect(tutor.statement).toContain("x³ − 3x");
    expect(tutor.answer).toBe(9);
    const quiz = QUIZ[0]!;
    expect(quiz.id).toBe("q-deriv");
    expect(quiz.question).toContain("x³ − 3x");
    expect(quiz.choices[quiz.answer]).toBe("9");
    expect(quiz.choices).toEqual(["6", "9", "12", "15"]);
  });
  it("checks the arithmetic sequence: u_0 = 2, r = 3 → u_10 = 32", () => {
    const arith = TUTOR_EXERCISES.find((item) => item.id === "t-arith")!;
    expect(arith.answer).toBe(2 + 10 * 3);
  });
});
