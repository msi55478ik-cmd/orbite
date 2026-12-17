import { describe, expect, it } from "vitest";
import { TUTOR_EXERCISES } from "./bank";
import { EXPLAIN_SOLID_THRESHOLD, scoreExplanation } from "./explain";

const exercise = TUTOR_EXERCISES[0]!; // f(x) = x³ − 3x, f'(2) = 9

// Calibration corpus (V12): four realistic student levels for the same
// exercise. The threshold is pinned at 0.34; the corpus pins the verdicts.
describe("explain", () => {
  it("too short is vague", () => {
    const score = scoreExplanation("la dérivée", exercise);
    expect(score.verdict).toBe("vague");
  });
  it("a wrong claimed result is wrong", () => {
    const score = scoreExplanation(
      "Pour dériver f je calcule la dérivée de chaque terme, la dérivée de x cube donne 3x carré et la dérivée de moins 3x donne moins 3, donc f prime de 2 = 6.",
      exercise,
    );
    expect(score.verdict).toBe("faux");
  });
  it("low coverage of the exercise's own terms is fuzzy", () => {
    const score = scoreExplanation(
      "Je fais le calcul avec les nombres de l'énoncé puis je vérifie le résultat obtenu en regardant si la réponse semble raisonnable.",
      exercise,
    );
    expect(score.verdict).toBe("flou");
  });
  it("a partial explanation (rule only, no evaluation) stays fuzzy", () => {
    const score = scoreExplanation(
      "Je dérive f terme à terme : la dérivée de x cube est 3x carré, et la dérivée de moins 3x est moins 3.",
      exercise,
    );
    expect(score.verdict).toBe("flou");
    expect(score.coverage).toBeLessThan(EXPLAIN_SOLID_THRESHOLD);
  });
  it("a full explanation covering the steps is solid", () => {
    const score = scoreExplanation(
      "On cherche la pente de la tangente en 2, donc on dérive f : la dérivée de x cube est 3x carré et la dérivée de moins 3x est moins 3, donc f prime de x vaut 3x carré moins 3, et pour x égale 2 cela donne 9. Je vérifie la cohérence avec la pente de la tangente.",
      exercise,
    );
    expect(score.verdict).toBe("solide");
    expect(score.coverage).toBeGreaterThanOrEqual(EXPLAIN_SOLID_THRESHOLD);
  });
  it("the V11 Jules explanation (rule + substitution + interpretation) is solid", () => {
    const score = scoreExplanation(
      "Pour trouver f'(2), je dérive f terme à terme : la dérivée de x³ est 3x² et celle de −3x est −3, donc f'(x) = 3x² − 3. Ensuite je remplace x par 2 : f'(2) = 3×4 − 3 = 9. Ce nombre est la pente de la tangente à la courbe en x = 2.",
      exercise,
    );
    expect(score.verdict).toBe("solide");
    expect(score.coverage).toBeGreaterThanOrEqual(0.5);
  });
});
