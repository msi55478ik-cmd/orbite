import { fsrsDue, type FsrsState } from "./fsrs";
import { recordStudyDay } from "./streak";

const KEY = "omb-study-progress-v1";

export function loadProgress(): Record<string, FsrsState> {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, FsrsState>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveProgress(progress: Record<string, FsrsState>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
    recordStudyDay();
  } catch {
    // A full or blocked storage loses the schedule, never the session.
  }
}

export function dueCount(progress: Record<string, FsrsState>, ids: readonly string[], now = Date.now()): number {
  return ids.filter((id) => fsrsDue(progress[id] ?? null, now)).length;
}

export function masteredCount(progress: Record<string, FsrsState>, ids: readonly string[]): number {
  return ids.filter((id) => (progress[id]?.reviews ?? 0) > 0 && (progress[id]?.stability ?? 0) >= 7).length;
}

/** Cards never reviewed. Note the overlap: fsrsDue counts these as due,
 * so freshCount alone cannot reconcile a stats line — use statsBuckets. */
export function freshCount(progress: Record<string, FsrsState>, ids: readonly string[]): number {
  return ids.filter((id) => (progress[id]?.reviews ?? 0) === 0).length;
}

/** The display partition: four disjoint buckets that sum to the total.
 * `dueCount` (fsrsDue) counts never-reviewed cards as due, so fresh cards
 * sit inside it — the two overlap and a due + mastered + fresh line cannot
 * reconcile. The stats line uses this partition instead: fresh (never
 * reviewed), due (reviewed, due now, not mastered), mastered (stability
 * >= 7), upcoming (reviewed, scheduled later, not mastered). */
export function statsBuckets(progress: Record<string, FsrsState>, ids: readonly string[], now = Date.now()): { due: number; mastered: number; fresh: number; upcoming: number } {
  let due = 0;
  let mastered = 0;
  let fresh = 0;
  let upcoming = 0;
  for (const id of ids) {
    const state = progress[id];
    if (!state || state.reviews === 0) { fresh += 1; continue; }
    if (state.stability >= 7) { mastered += 1; continue; }
    if (state.nextReview <= now) due += 1;
    else upcoming += 1;
  }
  return { due, mastered, fresh, upcoming };
}
