// The DeepTutor loop, ported from HKUDS/DeepTutor v1.7.5
// `core/deeptutor/learning/service.py` (Apache License 2.0, full text in
// `third_party/deeptutor/LICENSE`): `register_question` (:831),
// `mark_question_awaiting` (:1032), `record_question_answer` (:1073),
// `grade_interaction` (:1186), `calculate_mastery` (:538),
// `grade_and_record` (:551), `_apply_grade` (:590), `set_pending_question`
// (:716). Adapted to local storage: the Python `LearningStore` transactions
// become a plain serialisable progress object; grading stays fail-closed
// (no stored expected answer → recorded wrong, never right) and grading
// the same question twice replays the stored result instead of appending
// a second attempt.

import { buildGradeResult, buildQuestionCard, type GradeResult, type PendingQuestion, type QuestionCard } from "./dt-question-card";
import { classifyError, gradeAnswer, numericErrorSignals, type ErrorClass } from "./dt-grading";
import { nextObjective, type DtObjective, type DtPolicyProgress, type DtReviewTask, type NextStep, masteryFromAttempts } from "./dt-policy";
import { nextIntervalDays, REVIEW_PRESETS } from "./dt-scheduler";
import { expertHint, type HintType } from "./dt-hints";
import type { LearnerTeachingProfile } from "./dt-teaching";

export interface DtAttempt {
  questionId: string;
  knowledgePointId: string;
  correct: boolean;
  partial: boolean;
  independent: boolean;
  hintsUsed: number;
  errorClass: ErrorClass | null;
  at: number;
}

export type DtPendingStatus = "registered" | "awaiting" | "answered" | "graded";

export interface DtProgress {
  attempts: Record<string, DtAttempt[]>;
  masteryLevels: Record<string, number>;
  qualitativeMastery: Record<string, boolean>;
  seen: Record<string, boolean>;
  reviewQueue: DtReviewTask[];
  pending: PendingQuestion | null;
  pendingStatus: DtPendingStatus | null;
  pendingAnswer: string;
  graded: Record<string, GradeResult>;
  teaching: LearnerTeachingProfile;
}

export function emptyProgress(): DtProgress {
  return {
    attempts: {},
    masteryLevels: {},
    qualitativeMastery: {},
    seen: {},
    reviewQueue: [],
    pending: null,
    pendingStatus: null,
    pendingAnswer: "",
    graded: {},
    teaching: { preferences: {}, observations: {} },
  };
}

const KEY = "omb-study-dt-v11";

export function loadDtProgress(): DtProgress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as DtProgress;
    return parsed && typeof parsed === "object" ? { ...emptyProgress(), ...parsed } : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function saveDtProgress(progress: DtProgress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // A full or blocked storage loses the schedule, never the session.
  }
}

function toPolicy(progress: DtProgress): DtPolicyProgress {
  return {
    masteryLevels: progress.masteryLevels,
    qualitativeMastery: progress.qualitativeMastery,
    attempts: Object.fromEntries(
      Object.entries(progress.attempts).map(([id, list]) => [id, list.map((a) => a.correct)]),
    ),
    seen: progress.seen,
    reviewQueue: progress.reviewQueue,
  };
}

export function registerQuestion(progress: DtProgress, pending: PendingQuestion): QuestionCard {
  if (progress.pending && progress.pending.questionId === pending.questionId) {
    return buildQuestionCard(progress.pending, {
      attempt: (progress.attempts[pending.knowledgePointId]?.length ?? 0) + 1,
    });
  }
  progress.pending = pending;
  progress.pendingStatus = "registered";
  progress.pendingAnswer = "";
  progress.seen[pending.knowledgePointId] = true;
  return buildQuestionCard(pending, {
    attempt: (progress.attempts[pending.knowledgePointId]?.length ?? 0) + 1,
  });
}

export function markQuestionAwaiting(progress: DtProgress): QuestionCard | null {
  if (!progress.pending) return null;
  if (progress.pendingStatus === "registered") progress.pendingStatus = "awaiting";
  return buildQuestionCard(progress.pending, {
    attempt: (progress.attempts[progress.pending.knowledgePointId]?.length ?? 0) + 1,
  });
}

export function recordQuestionAnswer(progress: DtProgress, answer: string): boolean {
  if (!progress.pending) return false;
  progress.pendingAnswer = answer;
  progress.pendingStatus = "answered";
  return true;
}

export interface GradeOutcome {
  result: GradeResult;
  replayed: boolean;
  mastery: number;
  next: NextStep | null;
}

export function gradeInteraction(
  progress: DtProgress,
  objectives: readonly DtObjective[],
  options: {
    answer?: string;
    expectedAnswer?: string;
    explanation?: string;
    hintsUsed?: number;
    now?: number;
  } = {},
): GradeOutcome | null {
  const pending = progress.pending;
  if (!pending) return null;
  const now = options.now ?? Date.now();
  const stored = progress.graded[pending.questionId];
  if (stored) {
    return { result: stored, replayed: true, mastery: progress.masteryLevels[pending.knowledgePointId] ?? 0, next: null };
  }
  const answer = options.answer ?? progress.pendingAnswer;
  const expected = options.expectedAnswer ?? pending.expectedAnswer;
  const isCorrect = Boolean(expected) && gradeAnswer(answer, expected, pending.questionType);
  const errorClass = isCorrect ? null : classifyError(answer);
  const hintsUsed = options.hintsUsed ?? 0;
  const attempt: DtAttempt = {
    questionId: pending.questionId,
    knowledgePointId: pending.knowledgePointId,
    correct: isCorrect,
    partial: false,
    independent: hintsUsed === 0,
    hintsUsed,
    errorClass,
    at: now,
  };
  const list = [...(progress.attempts[pending.knowledgePointId] ?? []), attempt];
  progress.attempts[pending.knowledgePointId] = list;
  const mastery = masteryFromAttempts(list);
  progress.masteryLevels[pending.knowledgePointId] = mastery;
  const result = buildGradeResult({
    questionId: pending.questionId,
    isCorrect,
    learnerAnswer: answer,
    correctLabel: pending.questionType === "choice" ? expected : "",
    choiceOptions: Object.fromEntries(pending.options.map((o) => [o.label, o.body])),
    explanation: options.explanation ?? "",
    independent: attempt.independent,
  });
  progress.graded[pending.questionId] = result;
  progress.pendingStatus = "graded";
  progress.pending = null;
  progress.pendingAnswer = "";
  if (isCorrect) {
    const objective = objectives.find((o) => o.id === pending.knowledgePointId);
    if (objective) {
      const preset = REVIEW_PRESETS[0]!;
      const days = nextIntervalDays(preset, objective.type, list.length - 1);
      progress.reviewQueue = progress.reviewQueue.filter((t) => t.knowledgePointId !== pending.knowledgePointId);
      progress.reviewQueue.push({
        knowledgePointId: pending.knowledgePointId,
        dueAt: now + days * 86_400_000,
        forgettingRisk: 0,
        priority: 1,
        reason: "Révision espacée après une bonne réponse.",
      });
    }
  }
  const next = nextObjective(toPolicy(progress), objectives, { now });
  return { result, replayed: false, mastery, next };
}

export function calculateMastery(progress: DtProgress, knowledgePointId: string): number {
  return masteryFromAttempts(progress.attempts[knowledgePointId] ?? []);
}

export function nextStepFor(progress: DtProgress, objectives: readonly DtObjective[], now = Date.now()): NextStep {
  return nextObjective(toPolicy(progress), objectives, {
    pendingPrompt: progress.pending?.prompt,
    now,
  });
}

/** An expert hint for the current pending question, in the Harvard type
 * asked for. Never states the answer. */
export function hintFor(
  progress: DtProgress,
  type: HintType,
  options: { question?: string; step?: number; stepsTotal?: number; hintsUsed?: number } = {},
): string | null {
  const pending = progress.pending;
  if (!pending) return null;
  const answer = progress.pendingAnswer;
  const errorClass = classifyError(answer);
  const signals = numericErrorSignals(answer, pending.expectedAnswer);
  return expertHint(type, {
    errorClass,
    signals,
    question: options.question ?? pending.prompt,
    step: options.step ?? 0,
    stepsTotal: options.stepsTotal ?? 1,
    hintsUsed: options.hintsUsed ?? 0,
  });
}
