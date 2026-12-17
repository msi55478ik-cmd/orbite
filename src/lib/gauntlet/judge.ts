// Gauntlet judge — port of Harness² `harness2/core/judge.py` (Google LLC,
// Apache License 2.0, full text in `third_party/harness2/LICENSE`).
// Source: `references/harness2/harness2/core/judge.py` (171 lines).
//
// What is ported: `Scored` + `has_grade` + `judge_one` + `judge_selections`
// + `write`. What is adapted: the Python judge grades a benchmark run
// directory through a `BenchmarkAdapter`; here the adapter is any object
// with a `score(runDir, taskId)` that returns `{ n_passed, n_criteria,
// all_pass? }` — in this app the adapter is the hardened gauntlet grid
// applied to a screen (see `sweep.ts`). `judge_selections` ran on a
// ThreadPoolExecutor(8) in Python; the TS port runs sequentially so the
// order of results is deterministic — the scores are identical.
// A judge failure is an error string on the record, never a zero, and a
// failed record is excluded from the denominator (same rule as upstream).
export interface JudgeScore {
  n_passed: number | null;
  n_criteria: number | null;
  all_pass?: boolean;
}

export interface ScoreAdapter {
  score(runDir: string, taskId: string): JudgeScore | null;
}

export interface Scored {
  taskId: string;
  mode: string;
  k: number;
  label: string;
  runId: string;
  chosenIsBase: boolean;
  selectedAt: string;
  nPassed: number | null;
  nCriteria: number | null;
  allPass: boolean;
  raw: Record<string, unknown>;
  error: string;
}

/** A score needs a numerator and a positive denominator; zero passes is valid. */
export function hasGrade(nPassed: number | null, nCriteria: number | null): boolean {
  return nPassed !== null && nCriteria !== null && nCriteria > 0;
}

/** Whether the judge succeeded, not whether the run did well. */
export function scoredGraded(s: Scored): boolean {
  return hasGrade(s.nPassed, s.nCriteria);
}

export function scoredFrac(s: Scored): number | null {
  return scoredGraded(s) ? s.nPassed! / s.nCriteria! : null;
}

export function judgeOne(
  adapter: ScoreAdapter,
  taskId: string,
  mode: string,
  k: number,
  label: string,
  runId: string,
  runDir: string,
  opts: { chosenIsBase?: boolean; selectedAt?: string } = {},
): Scored {
  const s: Scored = {
    taskId,
    mode,
    k,
    label,
    runId,
    chosenIsBase: opts.chosenIsBase ?? false,
    selectedAt: opts.selectedAt ?? "",
    nPassed: null,
    nCriteria: null,
    allPass: false,
    raw: {},
    error: "",
  };
  let got: JudgeScore | null;
  try {
    got = adapter.score(runDir, taskId);
  } catch (exc) {
    s.error = `${(exc as Error).name}: ${(exc as Error).message}`;
    return s;
  }
  if (!got) {
    s.error = "judge returned nothing";
    return s;
  }
  s.raw = { ...got };
  s.nPassed = got.n_passed;
  s.nCriteria = got.n_criteria;
  s.allPass = Boolean(got.all_pass ?? (scoredGraded(s) && s.nPassed === s.nCriteria));
  return s;
}

export interface SelectionRecord {
  taskId: string;
  mode?: string;
  arm?: string;
  k: number;
  chosenLabel?: string;
  chosenRunId?: string;
  chosenRunDir?: string;
  chosenIsBase?: boolean;
  selectedAt?: string;
  ok?: boolean;
}

function failedSelection(sel: SelectionRecord, error: string): Scored {
  return {
    taskId: sel.taskId,
    mode: sel.mode ?? sel.arm ?? "",
    k: sel.k,
    label: sel.chosenLabel ?? "",
    runId: sel.chosenRunId ?? "",
    chosenIsBase: Boolean(sel.chosenIsBase),
    selectedAt: sel.selectedAt ?? "",
    nPassed: null,
    nCriteria: null,
    allPass: false,
    raw: {},
    error,
  };
}

/** Judge each selection's chosen run, given `Selection.to_dict()` records. */
export function judgeSelections(adapter: ScoreAdapter, selections: readonly SelectionRecord[]): Scored[] {
  const out: Scored[] = [];
  for (const sel of selections) {
    if (!sel.ok || !sel.chosenLabel || !sel.chosenRunDir) {
      out.push(failedSelection(sel, "selection did not complete successfully"));
      continue;
    }
    out.push(judgeOne(
      adapter,
      sel.taskId,
      sel.mode ?? sel.arm ?? "",
      sel.k,
      sel.chosenLabel,
      sel.chosenRunId ?? "",
      sel.chosenRunDir,
      { chosenIsBase: Boolean(sel.chosenIsBase), selectedAt: sel.selectedAt ?? "" },
    ));
  }
  return out;
}

export function scoredToJson(rows: readonly Scored[]): string {
  return JSON.stringify(
    rows.map((r) => ({ ...r, frac: scoredFrac(r), graded: scoredGraded(r) })),
    null,
    2,
  );
}
