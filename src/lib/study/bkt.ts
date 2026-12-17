// Bayesian Knowledge Tracing (BKT) per skill — Corbett & Anderson 1995,
// as used by OATutor (UC Berkeley CAHL Lab, MIT License, Pardos et al.
// 2023, CHI '23, DOI 10.1145/3544548.3581574). Ported from the published
// algorithm and from OATutor's documented parameters
// (`analyzeStudentState-parameters.md`: `defaultBKTParams.json`, four
// parameters per knowledge component, probMastery updated on the first
// attempt per step, low-mastery flag below 0.5). Verified 09/12/2026
// against the full OATutor clone (`src/models/BKT/BKT-brain.js`, 15
// lines, read as text only): the update equations are identical to
// `bktUpdate` below — posterior given the observation, then one
// transit step. No OATutor source line is copied: the clone result
// failed an execution-risk check, so its files are never copied into
// the repo, never executed, and no git or package manager runs inside
// it — this file implements the standard BKT update equations from the
// paper, with OATutor's defaults.
//
// One skill = one chapter of the Terminale D programme (66 chapters,
// `programme.ts`); every skill starts from the OATutor defaults
// (pL0 = pT = pG = pS = 0.1). BKT has no native forgetting, so a
// time-decay extension is added and documented below (audit §9.1).
//
// Relation to the DeepTutor session mastery (`dt-mastery.ts`): the two
// scores stay separate on purpose. dt-mastery answers "how is this
// exercise going right now" (recency-weighted accuracy on the current
// objective, capped so one lucky answer cannot master it); BKT answers
// "does the learner know this skill" (latent probability, guess/slip
// aware, persistent across sessions). Both are shown in the tutor band,
// each labelled; the "Ce que je sais" screen shows the BKT score per
// skill. A Jev shadow call on unifying them returned yes at 0.50
// (surface, not acted on): the distinction is pedagogically load-bearing,
// so the scores are displayed together but never merged into one number.
import { CHAPTERS } from "./programme";

export interface BktParams {
  /** P(L): probability the skill is learned. */
  pLearned: number;
  /** P(T): probability of learning it after one more attempt. Fixed. */
  pTransit: number;
  /** P(G): probability of guessing right without knowing it. Fixed. */
  pGuess: number;
  /** P(S): probability of slipping despite knowing it. Fixed. */
  pSlip: number;
}

/** OATutor defaults: all four parameters start at 0.1. */
export const BKT_DEFAULTS: Readonly<BktParams> = {
  pLearned: 0.1,
  pTransit: 0.1,
  pGuess: 0.1,
  pSlip: 0.1,
};

/** Mastery gate, same 0.90 as the tutor band so the two scores compare. */
export const BKT_MASTERED = 0.9;

/** Below this, OATutor flags the skill as low-mastery ("struggling"). */
export const BKT_LOW = 0.5;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export function defaultBktParams(): BktParams {
  return { ...BKT_DEFAULTS };
}

/** Standard BKT update (Corbett & Anderson 1995): posterior given the
 * observation, then one learning step. pTransit/pGuess/pSlip stay fixed,
 * as in OATutor. */
export function bktUpdate(params: BktParams, correct: boolean): BktParams {
  const pL = params.pLearned;
  const posterior = correct
    ? (pL * (1 - params.pSlip)) /
      (pL * (1 - params.pSlip) + (1 - pL) * params.pGuess)
    : (pL * params.pSlip) /
      (pL * params.pSlip + (1 - pL) * (1 - params.pGuess));
  const pLearned = clamp01(posterior + (1 - posterior) * params.pTransit);
  return { ...params, pLearned };
}

/** Forgetting extension (BKT has none natively): the learned probability
 * halves every `halfLifeDays` (30 by default) since the last attempt. */
export function bktForget(
  params: BktParams,
  daysSinceLastAttempt: number,
  halfLifeDays = 30,
): BktParams {
  if (daysSinceLastAttempt <= 0) return params;
  const decayed = params.pLearned * Math.pow(0.5, daysSinceLastAttempt / halfLifeDays);
  return { ...params, pLearned: clamp01(decayed) };
}

export function bktMastered(params: BktParams): boolean {
  return params.pLearned >= BKT_MASTERED;
}

export function bktLow(params: BktParams): boolean {
  return params.pLearned < BKT_LOW;
}

/** Every programme chapter is one BKT skill. */
export function bktSkills(): readonly { id: string; title: string; subjectId: string }[] {
  return CHAPTERS.map((chapter) => ({
    id: chapter.id,
    title: chapter.title,
    subjectId: chapter.subjectId,
  }));
}
