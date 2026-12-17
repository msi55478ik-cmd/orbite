// Review counts (`progress.ts`): `dueCount` counts never-reviewed cards
// as due (fsrsDue), so due + mastered + fresh overlap and cannot
// reconcile a stats line. The display line uses `statsBuckets`, four
// disjoint buckets that sum to the total.
import { describe, expect, it } from "vitest";

import { dueCount, freshCount, masteredCount, statsBuckets, type FsrsState } from "./progress";

const state = (reviews: number, stability: number, nextReview: number): FsrsState => ({
  reviews,
  stability,
  difficulty: 5,
  lastReview: 0,
  nextReview,
});

describe("statsBuckets", () => {
  it("partitions the set: fresh, due, mastered, upcoming sum to the total", () => {
    const now = Date.now();
    const progress = {
      a: state(3, 9, now + 100_000),
      b: state(1, 2, now - 1000),
      c: state(0, 0, 0),
      d: state(0, 0, 0),
      e: state(2, 3, now + 100_000),
    };
    const ids = ["a", "b", "c", "d", "e"];
    const buckets = statsBuckets(progress, ids, now);
    expect(buckets).toEqual({ due: 1, mastered: 1, fresh: 2, upcoming: 1 });
    expect(buckets.due + buckets.mastered + buckets.fresh + buckets.upcoming).toBe(ids.length);
  });

  it("reconciles the quiz-in-progress state (200 again-graded, 527 fresh)", () => {
    const now = Date.now();
    const progress: Record<string, FsrsState> = {};
    for (let i = 0; i < 200; i++) progress[`q${i}`] = state(1, 2, now);
    for (let i = 0; i < 527; i++) progress[`f${i}`] = state(0, 0, 0);
    const ids = Object.keys(progress);
    const buckets = statsBuckets(progress, ids, now);
    expect(buckets).toEqual({ due: 200, mastered: 0, fresh: 527, upcoming: 0 });
    expect(buckets.due + buckets.mastered + buckets.fresh + buckets.upcoming).toBe(727);
  });

  it("is zero fresh once every card has been reviewed", () => {
    const progress = { a: state(1, 9, Date.now() + 100_000) };
    expect(statsBuckets(progress, ["a"]).fresh).toBe(0);
  });
});

describe("dueCount overlap", () => {
  it("counts never-reviewed cards as due — the reason statsBuckets exists", () => {
    const progress = {
      a: state(3, 9, Date.now() + 100_000),
      b: state(1, 2, Date.now() - 1000),
      c: state(0, 0, 0),
      d: state(0, 0, 0),
    };
    const ids = ["a", "b", "c", "d"];
    expect(masteredCount(progress, ids)).toBe(1);
    expect(dueCount(progress, ids)).toBe(3);
    expect(freshCount(progress, ids)).toBe(2);
  });
});
