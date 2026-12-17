import { describe, expect, it } from "vitest";
import { backspaceAtCursor, convertFragment, hasMath, insertAtCursor, mathSegments } from "./math-tex";

describe("convertFragment", () => {
  it.each([
    ["u_0", "u_{0}"],
    ["u_10", "u_{10}"],
    ["x^3", "x^{3}"],
    ["x³ − 3x", "x^{3} - 3x"],
    ["f'(x) = 3x² − 3", "f'(x) = 3x^{2} - 3"],
    ["√(3² + 4²)", "\\sqrt{3^{2} + 4^{2}}"],
    ["√25", "\\sqrt{25}"],
    ["∫₀¹ 2x dx", "\\int_{0}^{1} 2x dx"],
    ["1/2", "\\frac{1}{2}"],
    ["(3x² + 2x) / (x² − 1)", "\\frac{3x^{2} + 2x}{x^{2} - 1}"],
    ["(sin x)/x", "\\frac{\\sin x}{x}"],
    ["(e^x − 1)/x", "\\frac{e^x - 1}{x}"],
    ["(ln x)/x^n", "\\frac{\\ln x}{x^n}"],
    ["[f(a+h) − f(a)] / h", "\\frac{f(a+h) - f(a)}{h}"],
    ["2x / (x² + 1)", "\\frac{2x}{x^{2} + 1}"],
    ["P(A∩B)/P(B)", "P(A \\cap B)/P(B)"],
    ["P(A ∪ B)", "P(A \\cup B)"],
    ["Ec = ½ · m · v²", "Ec = \\frac{1}{2} \\cdot m \\cdot v^{2}"],
    ["lim(x→+∞)", "\\lim_{x \\to +\\infty}"],
  ] as const)("converts %s", (input, latex) => {
    expect(convertFragment(input)).toBe(latex);
  });
});

describe("mathSegments", () => {
  it("splits prose and maths", () => {
    const segments = mathSegments("Soit f(x) = x³ − 3x. Calcule f'(2).");
    expect(segments.filter((s) => s.type === "math").map((s) => (s as { latex: string }).latex))
      .toEqual(["f(x) = x^{3} - 3x", "f'(2)"]);
    expect(segments.map((s) => s.value).join("")).toBe("Soit f(x) = x³ − 3x. Calcule f'(2).");
  });
  it("finds subscripts in the arithmetic sequence", () => {
    const segments = mathSegments("Une suite arithmétique a pour premier terme u_0 = 2 et pour raison r = 3. Calcule u_10.");
    const maths = segments.filter((s) => s.type === "math").map((s) => (s as { latex: string }).latex);
    expect(maths).toContain("u_{0}");
    expect(maths).toContain("u_{10}");
  });
  it("segments the lesson-card limit as one fraction, not a slash", () => {
    const segments = mathSegments("lim(x→0) (sin x)/x = 1");
    const maths = segments.filter((s) => s.type === "math").map((s) => (s as { latex: string }).latex);
    expect(maths).toContain("\\lim_{x \\to 0}");
    expect(maths).toContain("\\frac{\\sin x}{x}");
    expect(segments.map((s) => s.value).join("")).toBe("lim(x→0) (sin x)/x = 1");
    expect(mathSegments("f′(a) = lim(h→0) [f(a+h) − f(a)] / h")
      .filter((s) => s.type === "math").map((s) => (s as { latex: string }).latex))
      .toContain("\\frac{f(a+h) - f(a)}{h}");
  });
  it("never turns a probability ratio into a fraction", () => {
    const maths = mathSegments("P(A|B) = P(A∩B)/P(B)").filter((s) => s.type === "math");
    expect(maths).toHaveLength(1);
    expect((maths[0] as { latex: string }).latex).not.toContain("\\frac");
  });
  it("segments a parenthesised exponent over a fraction as one fraction", () => {
    const segments = mathSegments("x^(n+1) / (n+1)");
    expect(segments).toHaveLength(1);
    expect((segments[0] as { latex: string }).latex).toBe("\\frac{x^{n+1}}{n+1}");
    expect(mathSegments("x^{n+1} / (n+1)").filter((s) => s.type === "math").map((s) => (s as { latex: string }).latex))
      .toContain("\\frac{x^{n+1}}{n+1}");
  });
  it("segments a parenthesised exponent alone as one power", () => {
    const segments = mathSegments("e^(x²)");
    expect(segments).toHaveLength(1);
    expect((segments[0] as { latex: string }).latex).toBe("e^{x^{2}}");
  });
  it("leaves plain prose untouched", () => {
    expect(mathSegments("Bonjour, comment vas-tu ?")).toEqual([{ type: "text", value: "Bonjour, comment vas-tu ?" }]);
    expect(hasMath("Bonjour")).toBe(false);
    expect(hasMath("Calcule u_10.")).toBe(true);
  });
});

describe("math keyboard insertion", () => {
  it("inserts at the cursor", () => {
    expect(insertAtCursor({ value: "x + 1", selectionStart: 1 }, "²")).toEqual({ value: "x² + 1", selectionStart: 2 });
    expect(insertAtCursor({ value: "x", selectionStart: 1 }, "√()", 1)).toEqual({ value: "x√()", selectionStart: 3 });
  });
  it("backspace deletes before the cursor", () => {
    expect(backspaceAtCursor({ value: "x²", selectionStart: 2 })).toEqual({ value: "x", selectionStart: 1 });
    expect(backspaceAtCursor({ value: "x", selectionStart: 0 })).toEqual({ value: "x", selectionStart: 0 });
  });
});
