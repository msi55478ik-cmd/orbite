// Ported from HKUDS/DeepTutor v1.7.5 `core/deeptutor/learning/mastery.py:24`
// `compute_mastery` (Apache License 2.0, full text in
// `third_party/deeptutor/LICENSE`). Recency-weighted accuracy with a
// low-confidence cap: a single lucky answer cannot master a point.
// "This is the one place the pedagogy math lives. To plug in a richer model,
// replace `computeMastery` alone."

const RECENCY_WEIGHTS: readonly number[] = [0.5, 0.7, 0.85, 0.95, 1.0];
const CONFIDENCE_CAP: Readonly<Record<number, number>> = { 1: 0.5, 2: 0.8 };

export function computeMastery(correctness: readonly (boolean | number)[]): number {
  if (!correctness.length) return 0;
  const recent = correctness.slice(-RECENCY_WEIGHTS.length);
  const weights = RECENCY_WEIGHTS.slice(-recent.length);
  const score =
    recent.reduce((sum, c, i) => sum + weights[i]! * Math.max(0, Math.min(1, Number(c))), 0) /
    weights.reduce((sum, w) => sum + w, 0);
  return Math.min(score, CONFIDENCE_CAP[recent.length] ?? 1);
}
