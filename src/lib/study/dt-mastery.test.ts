import { describe, expect, it } from "vitest";
import { computeMastery } from "./dt-mastery";

describe("dt-mastery", () => {
  it("no attempts is zero", () => {
    expect(computeMastery([])).toBe(0);
  });
  it("a single lucky answer cannot master a point", () => {
    expect(computeMastery([true])).toBe(0.5);
    expect(computeMastery([true, true])).toBe(0.8);
    expect(computeMastery([true, true, true])).toBe(1);
  });
  it("recency weights reward recovery after early mistakes", () => {
    expect(computeMastery([false, false, true, true, true])).toBeGreaterThan(
      computeMastery([true, true, true, false, false]),
    );
  });
  it("partial credit counts halfway", () => {
    expect(computeMastery([0.5, 0.5, 0.5])).toBe(0.5);
  });
});
