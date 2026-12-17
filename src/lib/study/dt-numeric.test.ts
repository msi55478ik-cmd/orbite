import { describe, expect, it } from "vitest";
import { isNumericAnswer, numericEquivalent } from "./dt-numeric";

describe("dt-numeric", () => {
  it("accepts equivalent separators and groupings", () => {
    expect(numericEquivalent("1250,5", "1250.5").correct).toBe(true);
    expect(numericEquivalent("1.250,50", "1250,50").correct).toBe(true);
    expect(numericEquivalent("1,250.50", "1250.50").correct).toBe(true);
    expect(numericEquivalent("1 250,50", "1250,50").correct).toBe(true);
  });
  it("a numeric key is never fuzzy-matched", () => {
    expect(numericEquivalent("1250.60", "1250.50").correct).toBe(false);
    expect(numericEquivalent("1250.60", "1250.50").comparable).toBe(true);
  });
  it("fractions round to the answer's precision", () => {
    expect(numericEquivalent("0,13", "1/8").correct).toBe(true);
    expect(numericEquivalent("0,12", "1/8").correct).toBe(false);
  });
  it("a key with two or more places accepts what rounds to it", () => {
    expect(numericEquivalent("3,48", "3,48").correct).toBe(true);
    const rounded = numericEquivalent("3,48", "3,4833");
    expect(rounded.correct).toBe(false);
    expect(rounded.ambiguous).toBe(true);
  });
  it("percent equals its fraction, and a bare number answers a percent key", () => {
    expect(numericEquivalent("0,125", "12,5%").correct).toBe(true);
    expect(numericEquivalent("12,5", "12,5%").correct).toBe(true);
  });
  it("prose is not comparable", () => {
    expect(numericEquivalent("trois", "3").comparable).toBe(false);
    expect(numericEquivalent("3x", "3").comparable).toBe(false);
    expect(isNumericAnswer("3")).toBe(true);
    expect(isNumericAnswer("trois")).toBe(false);
  });
  it("multi-part answers compare by label and need every part", () => {
    expect(numericEquivalent("a) 12; b) 3,5", "a) 12; b) 3,5").correct).toBe(true);
    expect(numericEquivalent("a) 12; b) 3,6", "a) 12; b) 3,5").correct).toBe(false);
    expect(numericEquivalent("x=3, y=4", "x=3, y=4").correct).toBe(true);
  });
  it("currencies must match", () => {
    expect(numericEquivalent("12 €", "12 $").correct).toBe(false);
    expect(numericEquivalent("12 €", "12 €").correct).toBe(true);
  });
});
