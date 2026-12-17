// Ported from HKUDS/DeepTutor v1.7.5 `core/deeptutor/learning/scheduler.py`
// (Apache License 2.0, full text in `third_party/deeptutor/LICENSE`):
// `retrievability` (:386), `forgetting_risk` (:393), `review_reason` (:413),
// `review_sort_key` (:141) and `INTERVAL_SEQUENCES` (:17); preset tables
// from `core/deeptutor/learning/review_strategy.py` (daily long-term,
// exam cramming, language, science). The full `SpacedRepetitionScheduler`
// replay/advance machinery is not ported: scheduling here is the pure
// read-side (risk, reason, sort) over a plain repetition state, and the
// next review is the next interval in the bound preset's sequence.

import type { KnowledgeType } from "./dt-policy";

export const DEFAULT_DESIRED_RETENTION = 0.9;

export const INTERVAL_SEQUENCES: Readonly<Record<KnowledgeType, readonly number[]>> = {
  memory: [0, 1, 3, 7, 14, 30, 60],
  concept: [3, 7, 14, 30],
  procedure: [3, 7, 14],
  design: [14, 28],
};

export interface ReviewPreset {
  id: string;
  name: string;
  desiredRetention: number;
  intervals: Readonly<Record<KnowledgeType, readonly number[]>>;
}

export const REVIEW_PRESETS: readonly ReviewPreset[] = [
  {
    id: "preset-daily-long-term",
    name: "Quotidien long terme",
    desiredRetention: 0.9,
    intervals: INTERVAL_SEQUENCES,
  },
  {
    id: "preset-exam-cramming",
    name: "Révisions express (examen)",
    desiredRetention: 0.95,
    intervals: {
      memory: [0, 1, 1, 2, 3, 4, 7],
      concept: [1, 2, 3, 5, 7],
      procedure: [1, 2, 3, 5],
      design: [3, 7, 14],
    },
  },
  {
    id: "preset-language",
    name: "Langues",
    desiredRetention: 0.9,
    intervals: {
      memory: [0, 1, 2, 4, 7, 15, 30],
      concept: [2, 4, 8, 15],
      procedure: [2, 4, 8],
      design: [10, 21],
    },
  },
  {
    id: "preset-science",
    name: "Sciences",
    desiredRetention: 0.85,
    intervals: {
      memory: [1, 3, 7, 14, 30, 60, 120],
      concept: [5, 12, 25, 50],
      procedure: [5, 12, 25],
      design: [21, 45],
    },
  },
];

export interface RepetitionState {
  stability: number;
  lastReviewAt: number | null;
  nextReviewAt: number;
  intervalIndex: number;
  consecutiveCorrect: number;
  consecutiveWrong: number;
  lapseCount: number;
  desiredRetention: number;
}

const DAY_MS = 86_400_000;

export function retrievability(state: RepetitionState, now = Date.now()): number {
  const stability = Math.max(state.stability, 1e-9);
  const anchor = state.lastReviewAt ?? state.nextReviewAt;
  const elapsedDays = Math.max(0, (now - anchor) / DAY_MS);
  return Math.min(1, Math.max(0, Math.exp(-elapsedDays / stability)));
}

export function forgettingRisk(
  state: RepetitionState,
  options: { hasActiveError?: boolean; now?: number } = {},
): number {
  const now = options.now ?? Date.now();
  const recall = retrievability(state, now);
  let risk = 1 - recall;
  if (now > state.nextReviewAt) {
    const overdueDays = (now - state.nextReviewAt) / DAY_MS;
    risk += Math.min(overdueDays / 7, 0.25);
  }
  if (options.hasActiveError) risk += 0.2;
  if (state.lapseCount) risk += Math.min(0.1 * state.lapseCount, 0.2);
  return Math.min(1, Math.max(0, risk));
}

/** Highest forgetting risk first, then most overdue, then lowest priority. */
export function reviewSortKey(
  task: { forgettingRisk: number; dueAt: number; priority: number },
  now: number,
): [number, number, number] {
  const overdue = Math.max(0, now - task.dueAt);
  return [-task.forgettingRisk, -overdue, task.priority];
}

function formatSpan(days: number): string {
  if (days < 1) return `${Math.max(1, Math.round(days * 24))} h`;
  return `${Math.round(days)} j`;
}

/** French adaptation of `review_reason`: why this item is due now. */
export function reviewReason(
  state: RepetitionState,
  options: { hasActiveError?: boolean; now?: number } = {},
): string {
  const now = options.now ?? Date.now();
  const recall = retrievability(state, now);
  const parts: string[] = [];
  const delta = now - state.nextReviewAt;
  if (delta >= DAY_MS) parts.push(`dû depuis ${formatSpan(delta / DAY_MS)}`);
  else if (delta >= 0) parts.push("dû maintenant");
  else parts.push(`dû dans ${formatSpan(-delta / DAY_MS)}`);
  const desired = state.desiredRetention || DEFAULT_DESIRED_RETENTION;
  parts.push(
    recall + 1e-9 < desired
      ? `rappel ${(recall * 100).toFixed(0)} % sous l'objectif ${(desired * 100).toFixed(0)} %`
      : `rappel ${(recall * 100).toFixed(0)} %`,
  );
  const failures = state.consecutiveWrong + (options.hasActiveError ? 1 : 0);
  if (failures) parts.push(`${failures} échec${failures > 1 ? "s" : ""} récent${failures > 1 ? "s" : ""}`);
  if (state.lapseCount) parts.push(`${state.lapseCount} oubli${state.lapseCount > 1 ? "s" : ""}`);
  return parts.join(" · ");
}

/** Next review in days from the bound preset's interval sequence. */
export function nextIntervalDays(
  preset: ReviewPreset,
  type: KnowledgeType,
  intervalIndex: number,
): number {
  const sequence = preset.intervals[type];
  return sequence[Math.min(Math.max(0, intervalIndex), sequence.length - 1)]!;
}
