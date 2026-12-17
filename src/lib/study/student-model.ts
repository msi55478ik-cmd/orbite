// Student Model — the persistent learner model (audit §9.3, M5).
// One record per skill (one skill = one chapter of the Terminale D
// programme, 66 chapters), the attempt history, the classified errors
// (dt-grading `classify_error`), the FSRS error cards (M6) and the
// remediation sessions triggered by errors (M2), plus a capped,
// timestamped event log that instruments the model for the mini-RCT
// protocol (fusion/mini-rct-protocol.md).
//
// Storage: the web client ships no SQLite engine, so the "simplified
// SQLite" of the audit is a localStorage-backed JSON document with the
// same shape (one row per skill, timestamped events, error cards) —
// durable across sessions, readable and correctable by the learner in
// the "Ce que je sais" screen. No trace forest: the DeepTutor trace
// forest files (L1/L2/L3) were not locatable in the DeepTutor core on
// disk (`core/deeptutor/{agents,learning,services}` holds no
// memory/trace/profile module), so no forest is claimed here — the
// model below is our own, not a port.
//
// BKT updates (bkt.ts, OATutor defaults) run on every graded attempt.
// Deviation from OATutor documented: OATutor updates BKT only on the
// first attempt per step; here every tutor answer counts, because each
// answer is a fresh production under forced generation (Lakhani) —
// there is no "retry the same step" to double-count.
import { bktForget, bktUpdate, defaultBktParams, type BktParams } from "./bkt";
import type { ErrorClass } from "./dt-grading";
import type { FsrsState } from "./fsrs";
import { CHAPTERS } from "./programme";

export interface SkillRecord {
  skillId: string;
  bkt: BktParams;
  attempts: number;
  correct: number;
  lastAttemptAt: number | null;
  solutionRequests: number;
  correctedByLearner: boolean;
  correctedAt: number | null;
}

export interface ErrorCard {
  id: string;
  skillId: string;
  exerciseId: string;
  front: string;
  back: string;
  errorClass: ErrorClass;
  createdAt: number;
}

export interface Remediation {
  skillId: string;
  exerciseId: string;
  errorClass: ErrorClass;
  steps: string[];
  createdAt: number;
  done: boolean;
}

export interface ModelEvent {
  at: number;
  kind: "attempt" | "solution_request" | "correction" | "diagnostic" | "remediation" | "review";
  skillId: string;
  detail: string;
}

export interface StudentModel {
  version: 1;
  skills: Record<string, SkillRecord>;
  errorCards: ErrorCard[];
  remediations: Remediation[];
  events: ModelEvent[];
  diagnostic: Record<string, boolean>;
  diagnosticDoneAt: number | null;
}

const KEY = "omb-study-student-v12";
const MAX_EVENTS = 500;

/** Tutor exercise → programme skill (chapter). */
export const EXERCISE_SKILLS: Readonly<Record<string, string>> = {
  "t-deriv": "maths-l03",
  "t-arith": "maths-l08",
  "t-kinetic": "pc-03",
};

/** Base exercise id for a variant id (`t-deriv-v7` → `t-deriv`), so a
 * variabilized attempt still credits the base skill. */
export function skillForExerciseId(exerciseId: string): string {
  const base = exerciseId.replace(/-v\d+$/, "");
  return EXERCISE_SKILLS[base] ?? "maths-l03";
}

/** Diagnostic d'entrée (M4): six questions de prérequis, une par
 * compétence fondatrice — le premier quiz de chaque chapitre. */
export const DIAGNOSTIC_SKILLS: readonly string[] = [
  "maths-l01",
  "maths-l03",
  "maths-l08",
  "pc-01",
  "pc-03",
  "svt-01",
];

export function diagnosticQuestions(): readonly { skillId: string; question: string; choices: readonly string[]; answer: number; why: string }[] {
  return DIAGNOSTIC_SKILLS.map((skillId) => {
    const chapter = CHAPTERS.find((candidate) => candidate.id === skillId)!;
    const question = chapter.quiz[0]!;
    return {
      skillId,
      question: question.question,
      choices: question.choices,
      answer: question.answer,
      why: question.explanation,
    };
  });
}

/** Quiz/flashcard card id → programme skill: `maths-l01-q1`/`-f1`. */
export function skillForCardId(cardId: string): string | null {
  const skillId = cardId.replace(/-[qf]\d+$/, "");
  return CHAPTERS.some((chapter) => chapter.id === skillId) ? skillId : null;
}

const REMEDIATION_STEPS: Record<ErrorClass, readonly string[]> = {
  application: [
    "Recopie chaque nombre de l'énoncé et compare-le au tien.",
    "Refais le calcul ligne par ligne, une étape à la fois.",
    "Vérifie ton résultat avec la question de cohérence.",
  ],
  metacognitive: [
    "Dis avec tes mots ce que l'exercice demande.",
    "Nomme ce qu'on cherche avant de calculer quoi que ce soit.",
    "Reprends la première question, sans regarder la suite.",
  ],
};

export function emptyStudentModel(): StudentModel {
  return {
    version: 1,
    skills: {},
    errorCards: [],
    remediations: [],
    events: [],
    diagnostic: {},
    diagnosticDoneAt: null,
  };
}

export function loadStudentModel(): StudentModel {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyStudentModel();
    const parsed = JSON.parse(raw) as StudentModel;
    return parsed && typeof parsed === "object" && parsed.version === 1
      ? { ...emptyStudentModel(), ...parsed }
      : emptyStudentModel();
  } catch {
    return emptyStudentModel();
  }
}

export function saveStudentModel(model: StudentModel): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(model));
  } catch {
    // A full or blocked storage loses the model, never the session.
  }
}

function skillRecord(model: StudentModel, skillId: string): SkillRecord {
  const existing = model.skills[skillId];
  if (existing) return existing;
  const record: SkillRecord = {
    skillId,
    bkt: defaultBktParams(),
    attempts: 0,
    correct: 0,
    lastAttemptAt: null,
    solutionRequests: 0,
    correctedByLearner: false,
    correctedAt: null,
  };
  model.skills[skillId] = record;
  return record;
}

function logEvent(model: StudentModel, event: ModelEvent): void {
  model.events.push(event);
  if (model.events.length > MAX_EVENTS) {
    model.events.splice(0, model.events.length - MAX_EVENTS);
  }
}

/** BKT mastery with forgetting applied at read time (30-day half-life). */
export function skillMasteryAt(record: SkillRecord, now = Date.now()): number {
  if (record.lastAttemptAt === null) return record.bkt.pLearned;
  const days = Math.max(0, (now - record.lastAttemptAt) / 86400000);
  return bktForget(record.bkt, days).pLearned;
}

/** A graded tutor attempt (M2/M5/M6). A wrong answer creates an FSRS
 * error card due at once and, if none is open, a 3-step remediation
 * session; a correct answer closes the open remediation for the
 * exercise. */
export function recordTutorAttempt(
  model: StudentModel,
  exerciseId: string,
  correct: boolean,
  errorClass: ErrorClass | null,
  front: string,
  back: string,
  now = Date.now(),
): { remediationCreated: boolean; errorCardId: string | null } {
  const skillId = skillForExerciseId(exerciseId);
  const record = skillRecord(model, skillId);
  record.bkt = bktUpdate(record.bkt, correct);
  record.attempts += 1;
  if (correct) record.correct += 1;
  record.lastAttemptAt = now;
  logEvent(model, {
    at: now,
    kind: "attempt",
    skillId,
    detail: `${exerciseId}:${correct ? "correct" : "wrong"}`,
  });
  if (!correct) {
    const cardId = `err:${skillId}:${exerciseId}:${record.attempts}`;
    model.errorCards.push({
      id: cardId,
      skillId,
      exerciseId,
      front,
      back,
      errorClass: errorClass ?? "application",
      createdAt: now,
    });
    const open = model.remediations.some(
      (item) => item.skillId === skillId && item.exerciseId === exerciseId && !item.done,
    );
    if (!open) {
      model.remediations.push({
        skillId,
        exerciseId,
        errorClass: errorClass ?? "application",
        steps: [...REMEDIATION_STEPS[errorClass ?? "application"]],
        createdAt: now,
        done: false,
      });
      logEvent(model, { at: now, kind: "remediation", skillId, detail: exerciseId });
      return { remediationCreated: true, errorCardId: cardId };
    }
    return { remediationCreated: false, errorCardId: cardId };
  }
  for (const item of model.remediations) {
    if (item.skillId === skillId && item.exerciseId === exerciseId && !item.done) {
      item.done = true;
    }
  }
  return { remediationCreated: false, errorCardId: null };
}

/** A graded quiz answer: same BKT update, error card on a miss. */
export function recordQuizAnswer(
  model: StudentModel,
  questionId: string,
  correct: boolean,
  front: string,
  back: string,
  now = Date.now(),
): void {
  const skillId = skillForCardId(questionId);
  if (!skillId) return;
  const record = skillRecord(model, skillId);
  record.bkt = bktUpdate(record.bkt, correct);
  record.attempts += 1;
  if (correct) record.correct += 1;
  record.lastAttemptAt = now;
  logEvent(model, {
    at: now,
    kind: "attempt",
    skillId,
    detail: `${questionId}:${correct ? "correct" : "wrong"}`,
  });
  if (!correct) {
    model.errorCards.push({
      id: `err:${skillId}:${questionId}:${record.attempts}`,
      skillId,
      exerciseId: questionId,
      front,
      back,
      errorClass: "application",
      createdAt: now,
    });
  }
}

/** M1: the learner asked for the solution. Counted, never scored as an
 * attempt — a solution request is not evidence about the skill. */
export function recordSolutionRequest(model: StudentModel, skillId: string, now = Date.now()): void {
  const record = skillRecord(model, skillId);
  record.solutionRequests += 1;
  logEvent(model, { at: now, kind: "solution_request", skillId, detail: "answer asked" });
}

/** The learner corrects an estimate (visible and correctable, audit
 * §9.2): "je sais" sets mastery to 0.9, "je ne sais pas" back to 0.1. */
export function correctSkill(
  model: StudentModel,
  skillId: string,
  knows: boolean,
  now = Date.now(),
): void {
  const record = skillRecord(model, skillId);
  record.bkt = { ...record.bkt, pLearned: knows ? 0.9 : 0.1 };
  record.correctedByLearner = true;
  record.correctedAt = now;
  logEvent(model, {
    at: now,
    kind: "correction",
    skillId,
    detail: knows ? "learner: knows" : "learner: does not know",
  });
}

/** M4: one diagnostic answer updates BKT for that prerequisite skill. */
export function recordDiagnosticAnswer(
  model: StudentModel,
  skillId: string,
  correct: boolean,
  now = Date.now(),
): void {
  const record = skillRecord(model, skillId);
  record.bkt = bktUpdate(record.bkt, correct);
  record.attempts += 1;
  if (correct) record.correct += 1;
  record.lastAttemptAt = now;
  model.diagnostic[skillId] = correct;
  logEvent(model, {
    at: now,
    kind: "diagnostic",
    skillId,
    detail: correct ? "correct" : "wrong",
  });
  if (DIAGNOSTIC_SKILLS.every((id) => model.diagnostic[id] !== undefined)) {
    model.diagnosticDoneAt = now;
  }
}

/** Prerequisite skills the diagnostic flagged as missing (< 0.5). */
export function diagnosticGaps(model: StudentModel): string[] {
  return DIAGNOSTIC_SKILLS.filter((skillId) => model.diagnostic[skillId] === false);
}

export function openRemediations(model: StudentModel): Remediation[] {
  return model.remediations.filter((item) => !item.done);
}

/** Error cards due for review. The FSRS schedule itself lives in the
 * progress store (`progress.ts`, same as flashcards); a card with no
 * schedule yet is due at once — M6 creates it as "Again". */
export function dueErrorCards(
  model: StudentModel,
  progress: Record<string, FsrsState>,
  now = Date.now(),
): ErrorCard[] {
  return model.errorCards.filter((card) => {
    const state = progress[card.id];
    return !state || state.nextReview <= now;
  });
}

/** A review of an error card (M6): instrumentation only — the FSRS
 * schedule update itself happens in the progress store. */
export function recordCardReview(
  model: StudentModel,
  cardId: string,
  grade: number,
  now = Date.now(),
): void {
  const card = model.errorCards.find((candidate) => candidate.id === cardId);
  if (!card) return;
  logEvent(model, { at: now, kind: "review", skillId: card.skillId, detail: `${cardId}:grade${grade}` });
}

/** Retake the diagnostic: clears its answers, keeps the BKT history. */
export function resetDiagnostic(model: StudentModel): void {
  model.diagnostic = {};
  model.diagnosticDoneAt = null;
}

/** Mini-RCT pre-launch: the learner's own data as a JSON file, on
 * device only. The full event log (attempt, solution_request,
 * correction, diagnostic, remediation, review, capped at 500) plus
 * per-skill BKT, error cards and remediations — nothing leaves the
 * device; the download is a local blob, never an upload. */
export function exportStudentModelJson(model: StudentModel, exportedAt = new Date()): string {
  return JSON.stringify(
    {
      exportedAt: exportedAt.toISOString(),
      version: model.version,
      skills: model.skills,
      errorCards: model.errorCards,
      remediations: model.remediations,
      events: model.events,
      diagnostic: model.diagnostic,
      diagnosticDoneAt: model.diagnosticDoneAt,
    },
    null,
    2,
  );
}
