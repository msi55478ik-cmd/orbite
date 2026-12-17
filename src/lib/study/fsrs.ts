// FSRS-6 (Free Spaced Repetition Scheduler) — parameters and algorithm
// verified against `ts-fsrs` 6.0.1 (MIT, open-spaced-repetition,
// https://github.com/open-spaced-repetition/ts-fsrs), whose FSRS-6
// implementation was read in /tmp (package tarball, inspection only —
// the package is NOT a dependency and no line is copied; the formulas
// below are the published FSRS-6 algorithm, reimplemented from the
// ts-fsrs source and the open-spaced-repetition wiki "The Algorithm").
//
// FSRS-6 (21 parameters) vs the FSRS-4.5 this file used before (17):
//   - the forgetting curve is now parameterised: R(t,S) =
//     (1 + factor·t/S)^decay with decay = −w20 and
//     factor = exp(ln(0.9)/decay) − 1, instead of the fixed decay −0.5
//     and factor 19/81. At t = S retrievability is still 0.9, and the
//     interval at 90 % retention still equals the stability.
//   - D0(G) = w4 − exp((G−1)·w5) + 1 (was linear in G).
//   - the difficulty update is linear-damped: Δd·(10−D)/9, then mean
//     reversion toward D0(Easy) with weight w7 (was undamped).
//   - a short-term stability update applies to same-day reviews
//     (elapsed < 1 day here, because our elapsed time is fractional;
//     ts-fsrs applies it at exactly t = 0 days).
//   - a forgotten card's stability cannot fall below S/exp(w17·w18).
//
// Migration: existing cards keep their stability/difficulty — the
// FsrsState shape is unchanged, only the scheduler math changes, so no
// card data is lost. The 17→21 weight migration published by ts-fsrs
// (`migrateFSRS6Parameters`) is reimplemented below for reference; the
// app itself ships the FSRS-6 defaults, so no stored weights migrate.
// Rétention cible : 0,90.
export const FSRS_VERSION = 6;
export const FSRS_WEIGHTS = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666,
  0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658,
  0.1542,
] as const;

/** FSRS-4.5 defaults (17 values), kept for the migration path only. */
export const FSRS45_WEIGHTS = [
  0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367,
  1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755,
] as const;

export const FSRS_RETENTION = 0.9;

/** FSRS-5 decay (0.5): the w20 a 17-parameter set migrates to. */
export const FSRS5_DECAY = 0.5;

/** 17 → 21 parameter migration, as published by ts-fsrs
 * (`migrateFSRS6Parameters` for length 17). */
export function migrateFsrs45Weights(weights17: readonly number[]): number[] {
  if (weights17.length !== 17) throw new Error("Expected 17 FSRS-4.5 weights");
  const weights = [...weights17];
  weights[4] = +(weights[5]! * 2 + weights[4]!).toFixed(8);
  weights[5] = +(Math.log(weights[5]! * 3 + 1) / 3).toFixed(8);
  weights[6] = +(weights[6]! + 0.5).toFixed(8);
  return [...weights, 0, 0, 0, FSRS5_DECAY];
}

export type FsrsGrade = 1 | 2 | 3 | 4; // Again, Hard, Good, Easy
export interface FsrsState { stability: number; difficulty: number; lastReview: number; nextReview: number; reviews: number }

const W = FSRS_WEIGHTS;
const DECAY = -W[20];
const FACTOR = Math.exp(Math.log(0.9) / DECAY) - 1;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function rawInitDifficulty(grade: FsrsGrade): number {
  return W[4] - Math.exp((grade - 1) * W[5]) + 1;
}

function initDifficulty(grade: FsrsGrade): number {
  return clamp(rawInitDifficulty(grade), 1, 10);
}

function initStability(grade: FsrsGrade): number {
  return W[grade - 1];
}

/** Probabilité de rappel t jours après la dernière révision. */
export function fsrsRetrievability(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0;
  return Math.pow(1 + FACTOR * (elapsedDays / stability), DECAY);
}

/** Next interval in days at the retention target. */
export function fsrsInterval(stability: number, retention = FSRS_RETENTION): number {
  return Math.max(Math.round((stability / FACTOR) * (Math.pow(retention, 1 / DECAY) - 1)), 1);
}

export function fsrsInitial(grade: FsrsGrade, now = Date.now()): FsrsState {
  const stability = initStability(grade);
  const difficulty = initDifficulty(grade);
  const intervalDays = grade === 1 ? 0 : fsrsInterval(stability);
  return { stability, difficulty, lastReview: now, nextReview: now + intervalDays * 86400000, reviews: 1 };
}

function nextShortTermStability(stability: number, grade: FsrsGrade): number {
  const sinc = Math.pow(stability, -W[19]) * Math.exp(W[17] * (grade - 3 + W[18]));
  const masked = grade >= 2 ? Math.max(sinc, 1) : sinc;
  return clamp(stability * masked, 0.001, 36500);
}

export function fsrsReview(previous: FsrsState | null, grade: FsrsGrade, now = Date.now()): FsrsState {
  if (!previous) return fsrsInitial(grade, now);
  const elapsedDays = Math.max(0, (now - previous.lastReview) / 86400000);
  const retrievability = fsrsRetrievability(elapsedDays, previous.stability);
  const deltaDifficulty = -W[6] * (grade - 3);
  const damped = (deltaDifficulty * (10 - previous.difficulty)) / 9;
  const difficulty = clamp(
    W[7] * rawInitDifficulty(4) + (1 - W[7]) * (previous.difficulty + damped),
    1, 10,
  );
  let stability: number;
  if (elapsedDays < 1) {
    stability = nextShortTermStability(previous.stability, grade);
  } else if (grade === 1) {
    const fail = W[11] * previous.difficulty ** -W[12] * ((previous.stability + 1) ** W[13] - 1) * Math.exp(W[14] * (1 - retrievability));
    const floor = previous.stability / Math.exp(W[17] * W[18]);
    stability = clamp(floor, 0.001, fail);
  } else {
    let factor = Math.exp(W[8]) * (11 - previous.difficulty) * previous.stability ** -W[9]
      * (Math.exp(W[10] * (1 - retrievability)) - 1);
    if (grade === 2) factor *= W[15];
    if (grade === 4) factor *= W[16];
    stability = previous.stability * (factor + 1);
  }
  stability = clamp(stability, 0.001, 36500);
  const intervalDays = grade === 1 ? 0 : fsrsInterval(stability);
  return { stability, difficulty, lastReview: now, nextReview: now + intervalDays * 86400000, reviews: previous.reviews + 1 };
}

export function fsrsDue(state: FsrsState | null, now = Date.now()): boolean {
  return !state || state.nextReview <= now;
}

export function fsrsDaysUntil(state: FsrsState | null, now = Date.now()): number {
  if (!state) return 0;
  return Math.max(0, Math.ceil((state.nextReview - now) / 86400000));
}
