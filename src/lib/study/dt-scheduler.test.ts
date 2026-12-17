import { describe, expect, it } from "vitest";
import {
  forgettingRisk,
  nextIntervalDays,
  retrievability,
  reviewReason,
  REVIEW_PRESETS,
  type RepetitionState,
} from "./dt-scheduler";

const state = (over: Partial<RepetitionState> = {}): RepetitionState => ({
  stability: 7,
  lastReviewAt: 0,
  nextReviewAt: 7 * 86_400_000,
  intervalIndex: 1,
  consecutiveCorrect: 1,
  consecutiveWrong: 0,
  lapseCount: 0,
  desiredRetention: 0.9,
  ...over,
});

describe("dt-scheduler", () => {
  it("retrievability decays exponentially with elapsed stability", () => {
    expect(retrievability(state(), 0)).toBe(1);
    expect(retrievability(state(), 7 * 86_400_000)).toBeCloseTo(Math.exp(-1), 5);
    expect(retrievability(state(), 100 * 86_400_000)).toBeLessThan(0.01);
  });
  it("forgetting risk grows when overdue, with an error, or after lapses", () => {
    const base = forgettingRisk(state(), { now: 0 });
    expect(forgettingRisk(state(), { now: 30 * 86_400_000 })).toBeGreaterThan(base);
    expect(forgettingRisk(state(), { hasActiveError: true, now: 0 })).toBeGreaterThan(base);
    expect(forgettingRisk(state({ lapseCount: 2 }), { now: 0 })).toBeGreaterThan(base);
    expect(forgettingRisk(state(), { now: 0 })).toBeGreaterThanOrEqual(0);
    expect(forgettingRisk(state(), { now: 365 * 86_400_000 })).toBeLessThanOrEqual(1);
  });
  it("the review reason says why in French", () => {
    expect(reviewReason(state(), { now: 8 * 86_400_000 })).toContain("dû depuis");
    expect(reviewReason(state(), { now: 0 })).toContain("dû dans");
  });
  it("interval presets are the DeepTutor tables", () => {
    const daily = REVIEW_PRESETS[0]!;
    expect(nextIntervalDays(daily, "memory", 0)).toBe(0);
    expect(nextIntervalDays(daily, "memory", 2)).toBe(3);
    expect(nextIntervalDays(daily, "procedure", 2)).toBe(14);
    expect(REVIEW_PRESETS.map((p) => p.id)).toEqual([
      "preset-daily-long-term",
      "preset-exam-cramming",
      "preset-language",
      "preset-science",
    ]);
  });
});
