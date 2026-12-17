import { describe, expect, it } from "vitest";
import { axisStep, fmt, quadraticFeatures, quadraticLatex } from "./FunctionGrapher";

describe("axisStep", () => {
  it("keeps neighbouring labels readable at the default ranges", () => {
    expect(axisStep(10, 30, 48)).toBe(2);
    expect(axisStep(10, 18, 36)).toBe(2);
  });
  it("labels every unit when the range is small, and jumps by 5 or 10 when it grows", () => {
    expect(axisStep(2, 150, 48)).toBe(1);
    expect(axisStep(20, 15, 48)).toBe(5);
    expect(axisStep(50, 6, 48)).toBe(10);
  });
});

describe("quadraticFeatures", () => {
  it("finds the vertex and roots of (x−1)²", () => {
    const features = quadraticFeatures(1, -2, 1);
    expect(features.discriminant).toBe(0);
    expect(features.vertex).toEqual({ x: 1, y: 0 });
    expect(features.roots).toEqual([1]);
  });
  it("finds two roots of x² − 3x + 2", () => {
    const features = quadraticFeatures(1, -3, 2);
    expect(features.discriminant).toBe(1);
    expect(features.roots).toEqual([1, 2]);
  });
  it("has no real root when the discriminant is negative", () => {
    const features = quadraticFeatures(1, 0, 1);
    expect(features.discriminant).toBe(-4);
    expect(features.roots).toEqual([]);
    expect(features.vertex).toEqual({ x: 0, y: 1 });
  });
  it("a zero a is a line, not a parabola", () => {
    const features = quadraticFeatures(0, 2, 1);
    expect(features.vertex).toBeNull();
    expect(features.roots).toEqual([]);
  });
});

describe("quadraticLatex", () => {
  it("writes f(x) = x² − 2x + 1 like on paper", () => {
    expect(quadraticLatex(1, -2, 1)).toBe("f(x) = x^{2} - 2x + 1");
    expect(quadraticLatex(1, 0, 0)).toBe("f(x) = x^{2}");
    expect(quadraticLatex(-1, 0, 5)).toBe("f(x) = -x^{2} + 5");
    expect(quadraticLatex(0, 0, 0)).toBe("f(x) = 0");
  });
  it("trims trailing zeros", () => {
    expect(fmt(2.5)).toBe("2.5");
    expect(fmt(2.0)).toBe("2");
    expect(fmt(-0.25)).toBe("-0.25");
  });
});
