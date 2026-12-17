import { describe, expect, it } from "vitest";
import {
  FSRS45_WEIGHTS,
  FSRS_VERSION,
  FSRS_WEIGHTS,
  fsrsInitial,
  fsrsInterval,
  fsrsRetrievability,
  fsrsReview,
  migrateFsrs45Weights,
} from "./fsrs";

const DAY = 86400000;
const now = Date.now();

describe("fsrs-6 initial state", () => {
  it("ships 21 FSRS-6 weights", () => {
    expect(FSRS_VERSION).toBe(6);
    expect(FSRS_WEIGHTS.length).toBe(21);
    expect(FSRS_WEIGHTS[20]).toBeCloseTo(0.1542, 4);
  });
  it.each([
    [1, 0.212, 6.4133, 0],
    [2, 1.2931, 5.112, 1],
    [3, 2.3065, 2.1181, 2],
    [4, 8.2956, 1, 8],
  ] as const)("grade %i starts at stability %s, difficulty %s and interval %s days", (grade, stability, difficulty, intervalDays) => {
    const state = fsrsInitial(grade, now);
    expect(state.stability).toBeCloseTo(stability, 3);
    expect(state.difficulty).toBeCloseTo(difficulty, 3);
    expect(state.reviews).toBe(1);
    expect(state.nextReview).toBe(now + intervalDays * DAY);
  });
});

describe("fsrs-6 retrievability and interval", () => {
  it("retrievability falls with time and is 0.9 after one stability", () => {
    expect(fsrsRetrievability(0, 2.4)).toBe(1);
    expect(fsrsRetrievability(2.4, 2.4)).toBeCloseTo(0.9, 3);
    expect(fsrsRetrievability(24, 2.4)).toBeCloseTo(0.6928, 3);
  });
  it("at 90% retention the interval rounds to the stability in days", () => {
    expect(fsrsInterval(2.4, 0.9)).toBe(2);
    expect(fsrsInterval(9.7109, 0.9)).toBe(10);
  });
});

describe("fsrs-6 review", () => {
  const previous = { stability: 2.4, difficulty: 5, lastReview: now - 2.4 * DAY, nextReview: now, reviews: 1 };
  it("a Good review after 2.4 days grows stability to about 9.11", () => {
    const next = fsrsReview(previous, 3, now);
    expect(next.difficulty).toBeCloseTo(4.9902, 3);
    expect(next.stability).toBeCloseTo(9.1053, 3);
    expect(next.reviews).toBe(2);
    expect(next.nextReview).toBe(now + 9 * DAY);
  });
  it("a Hard review grows less than a Good one, an Easy one more", () => {
    expect(fsrsReview(previous, 2, now).stability).toBeCloseTo(6.4326, 3);
    expect(fsrsReview(previous, 4, now).stability).toBeCloseTo(14.958, 2);
  });
  it("an Again review drops stability and raises difficulty", () => {
    const next = fsrsReview(previous, 1, now);
    expect(next.difficulty).toBeCloseTo(8.3418, 3);
    expect(next.stability).toBeCloseTo(0.6014, 3);
  });
  it("a same-day Good review keeps short-term stability, an Again drops it", () => {
    const sameDay = { ...previous, lastReview: now };
    expect(fsrsReview(sameDay, 3, now).stability).toBeCloseTo(2.4, 3);
    expect(fsrsReview(sameDay, 1, now).stability).toBeCloseTo(0.804, 2);
  });
  it("a null state starts fresh", () => {
    expect(fsrsReview(null, 3, now).stability).toBeCloseTo(2.3065, 3);
  });
});

describe("fsrs 4.5 -> 6 migration", () => {
  it("migrates 17 weights to 21 with the published mapping", () => {
    const migrated = migrateFsrs45Weights(FSRS45_WEIGHTS);
    expect(migrated.length).toBe(21);
    expect(migrated[4]).toBeCloseTo(7.6214, 4);
    expect(migrated[5]).toBeCloseTo(0.5151, 4);
    expect(migrated[6]).toBeCloseTo(1.3975, 4);
    expect(migrated[17]).toBe(0);
    expect(migrated[18]).toBe(0);
    expect(migrated[19]).toBe(0);
    expect(migrated[20]).toBe(0.5);
  });
  it("rejects a wrong-length set", () => {
    expect(() => migrateFsrs45Weights([0.1, 0.2])).toThrow();
  });
});
