import { describe, expect, it } from "vitest";
import { classifyError, gradeAnswer, numericErrorSignals } from "./dt-grading";

describe("dt-grading", () => {
  it("choice is exact", () => {
    expect(gradeAnswer("B", "B", "choice")).toBe(true);
    expect(gradeAnswer("b", "B", "choice")).toBe(true);
    expect(gradeAnswer("A", "B", "choice")).toBe(false);
  });
  it("short numeric goes through numeric equivalence, never fuzzy", () => {
    expect(gradeAnswer("9", "9", "short")).toBe(true);
    expect(gradeAnswer("9,0", "9", "short")).toBe(true);
    expect(gradeAnswer("1250.60", "1250.50", "short")).toBe(false);
    expect(gradeAnswer("100!", "100", "short")).toBe(false);
  });
  it("short text needs 0.85 similarity and a changed digit is never a typo", () => {
    expect(gradeAnswer("limite", "limite", "short")).toBe(true);
    expect(gradeAnswer("1.240", "1.250", "short")).toBe(false);
  });
  it("open needs 60% of keywords", () => {
    expect(gradeAnswer("la dérivée mesure la pente", "dérivée, pente", "open")).toBe(true);
    expect(gradeAnswer("la dérivée mesure quelque chose", "dérivée, pente, tangente", "open")).toBe(false);
  });
  it("no expected answer fails closed", () => {
    expect(gradeAnswer("9", "", "short")).toBe(false);
  });
  it("classify_error: blank is metacognitive, anything else is application", () => {
    expect(classifyError("")).toBe("metacognitive");
    expect(classifyError("   ")).toBe("metacognitive");
    expect(classifyError("6")).toBe("application");
  });
  it("numeric signals spot a sign mismatch and a changed digit", () => {
    expect(numericErrorSignals("-9", "9").signMismatch).toBe(true);
    expect(numericErrorSignals("8", "9").digitChanged).toBe(true);
    expect(numericErrorSignals("9", "9").digitChanged).toBe(false);
  });
});
