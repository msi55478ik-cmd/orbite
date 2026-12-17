import { describe, expect, it } from "vitest";
import { evalAt, exprToLatex, parseExpression } from "./grapher";

describe("grapher", () => {
  it.each([
    ["2*x+1", 3, 7],
    ["x^2", -3, 9],
    ["x^2 - 2*x + 1", 2, 1],
    ["sin(x)", 0, 0],
    ["cos(0)", 5, 1],
    ["1/x", 2, 0.5],
    ["2^3", 0, 8],
    ["2+3*4", 0, 14],
    ["(2+3)*4", 0, 20],
    ["sqrt(4)", 0, 2],
    ["ln(e)", 0, 1],
    ["abs(-5)", 0, 5],
    ["2^-3", 0, 0.125],
  ] as const)("evaluates %s at x=%s", (input, x, expected) => {
    expect(evalAt(input, x)).toBeCloseTo(expected, 6);
  });
  it("unary minus binds looser than the power: -x^2 is -(x^2)", () => {
    expect(evalAt("-x^2", 2)).toBe(-4);
    expect(evalAt("(-x)^2", 2)).toBe(4);
  });
  it("a division by zero is not finite, so the curve skips it", () => {
    expect(evalAt("1/x", 0)).toBe(Infinity);
  });
  it.each([
    ["x² − 2x + 1", 2, 1],
    ["x³ − 3x", 2, 2],
    ["2x", 3, 6],
    ["x(x+1)", 2, 6],
    ["√x", 4, 2],
    ["√(x+1)", 3, 2],
    ["x²/2", 2, 2],
    ["½x", 4, 2],
    ["πx", 1, Math.PI],
    ["2sin(x)", 0, 0],
    ["x^2 - 2*x + 1", 2, 1],
  ] as const)("reads natural writing: %s at x=%s", (input, x, expected) => {
    expect(evalAt(input, x)).toBeCloseTo(expected, 6);
  });
  it("renders expressions as paper LaTeX", () => {
    expect(exprToLatex(parseExpression("x² − 2x + 1"))).toBe("x^{2} - 2x + 1");
    expect(exprToLatex(parseExpression("x³ − 3x"))).toBe("x^{3} - 3x");
    expect(exprToLatex(parseExpression("1/x"))).toBe("\\frac{1}{x}");
    expect(exprToLatex(parseExpression("√x"))).toBe("\\sqrt{x}");
    expect(exprToLatex(parseExpression("sin(x)"))).toBe("\\sin\\left(x\\right)");
  });
  it("rejects unknown names and dangling operators", () => {
    expect(() => parseExpression("y+1")).toThrow();
    expect(() => parseExpression("x +")).toThrow();
    expect(() => parseExpression("")).toThrow();
    expect(() => parseExpression("sin x")).toThrow();
  });
});
