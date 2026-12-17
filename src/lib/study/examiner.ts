// Examinateur séparé (pattern Opsimath) : celui qui enseigne ne corrige
// pas. L'examinateur vérifie la maîtrise d'un chapitre avec des questions
// non vues pendant l'enseignement, une à la fois, et ne donne jamais la
// solution — « correct » ou « à retravailler » plus un indice de méthode.
// Invariant : aucun type exposé ici ne contient la bonne réponse ni son
// explication ; elles ne sont lues que dans les fonctions de notation.
import { guardReply } from "./answerGuard";
import { computeMastery } from "./dt-mastery";
import { CHAPTERS, chaptersOf, getChapter, type Chapter } from "./programme";

export type ExaminerVerdict = "mastered" | "progressing" | "retry" | "unchecked";
export type ExaminerRecommendation = "next-chapter" | "re-examine" | "review-with-tutor";

/** Une question posée par l'examinateur : ni réponse, ni explication. */
export interface ExaminerQuestion {
  id: string;
  question: string;
  choices: readonly string[];
}

export interface ExaminerCheck {
  chapterId: string;
  session: number;
  questions: readonly ExaminerQuestion[];
}

export interface ExaminerAnswer {
  questionId: string;
  picked: number | null;
  correct: boolean;
}

/** Retour immédiat : jamais la solution, un indice de méthode au plus. */
export interface ExaminerFeedback {
  correct: boolean;
  methodHint: string | null;
}

export interface ExaminerSession {
  check: ExaminerCheck;
  index: number;
  answers: readonly ExaminerAnswer[];
}

export interface ExaminerResult {
  chapterId: string;
  items: readonly ExaminerAnswer[];
  correct: number;
  total: number;
  correctness: boolean[];
}

/** Verdict de maîtrise d'un chapitre, avec ses preuves. */
export interface ChapterVerdict {
  verdict: ExaminerVerdict;
  mastery: number;
  score: { correct: number; total: number };
  evidence: { sessions: number; answered: number; correct: number };
  recommendation: ExaminerRecommendation;
}

export interface ChapterExaminerState {
  sessions: number;
  correctness: boolean[];
  lastScore: { correct: number; total: number };
  verdict: ExaminerVerdict;
  checkedAt: number;
}

export type ExaminerState = Record<string, ChapterExaminerState>;

/** En dessous, un contrôle ne prouve rien : pas de contrôle du tout. */
export const EXAMINER_MIN_QUESTIONS = 3;

const STORAGE_KEY = "omb-study-examiner-v1";
const FALLBACK_HINT =
  "Piste de méthode : reprends les points clés du chapitre et refais le raisonnement pas à pas, sans regarder la correction.";

function hashSeed(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(values: readonly T[], rand: () => number): T[] {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/**
 * Permutation d'affichage des choix d'une question : affichée[i] est le
 * choix original permutation[i]. Recalculée à la notation, jamais stockée
 * dans les types exposés.
 */
function choicePermutation(chapterId: string, session: number, questionId: string, count: number): number[] {
  const rand = mulberry32(hashSeed(`${chapterId}:${session}:${questionId}`));
  return shuffled(Array.from({ length: count }, (_, i) => i), rand);
}

/**
 * Construit un contrôle : questions du chapitre jamais vues pendant
 * l'enseignement, ordre des questions et des choix mélangés par session.
 * Null si le chapitre est inconnu ou s'il reste moins de
 * EXAMINER_MIN_QUESTIONS questions fraîches.
 */
export function buildExaminerCheck(
  chapterId: string,
  session: number,
  taughtQuestionIds?: ReadonlySet<string>,
): ExaminerCheck | null {
  const chapter = getChapter(chapterId);
  if (!chapter) return null;
  const fresh = chapter.quiz.filter((q) => !(taughtQuestionIds?.has(q.id) ?? false));
  if (fresh.length < EXAMINER_MIN_QUESTIONS) return null;
  const rand = mulberry32(hashSeed(`${chapterId}:${session}`));
  const questions = shuffled(fresh, rand).map((q): ExaminerQuestion => {
    const permutation = choicePermutation(chapterId, session, q.id, q.choices.length);
    return {
      id: q.id,
      question: q.question,
      choices: permutation.map((original) => q.choices[original]!),
    };
  });
  return { chapterId, session, questions };
}

export function startExaminerSession(check: ExaminerCheck): ExaminerSession {
  return { check, index: 0, answers: [] };
}

export function currentQuestion(session: ExaminerSession): ExaminerQuestion | null {
  return session.check.questions[session.index] ?? null;
}

export function sessionProgress(session: ExaminerSession): { current: number; total: number; answered: number } {
  const total = session.check.questions.length;
  return {
    current: total === 0 ? 0 : Math.min(session.index + 1, total),
    total,
    answered: session.answers.length,
  };
}

function isCorrectPick(check: ExaminerCheck, question: ExaminerQuestion, picked: number | null): boolean {
  if (picked === null) return false;
  const source = getChapter(check.chapterId)?.quiz.find((q) => q.id === question.id);
  if (!source) return false;
  const permutation = choicePermutation(check.chapterId, check.session, question.id, question.choices.length);
  return permutation[picked] === source.answer;
}

/**
 * Indice de méthode : un point clé du chapitre (rotation par question),
 * filtré par answerGuard. Ne contient ni l'explication de la question ni
 * le texte du bon choix — si le point clé les frôle, repli générique.
 */
function methodHintFor(check: ExaminerCheck, question: ExaminerQuestion, questionIndex: number): string {
  const chapter = getChapter(check.chapterId);
  if (!chapter || chapter.keyPoints.length === 0) return FALLBACK_HINT;
  const source = chapter.quiz.find((q) => q.id === question.id);
  const keyPoint = chapter.keyPoints[questionIndex % chapter.keyPoints.length]!;
  const hint = `Piste de méthode : ${keyPoint}`;
  const goodText = source ? source.choices[source.answer]! : "";
  if (source && (hint.includes(source.explanation) || (goodText.length > 3 && hint.includes(goodText)))) {
    return FALLBACK_HINT;
  }
  const guarded = guardReply(hint, chapter.title);
  return guarded.wasReplaced ? FALLBACK_HINT : hint;
}

/**
 * Répond à la question courante et avance d'une question. Session déjà
 * terminée : session inchangée, feedback neutre.
 */
export function answerCurrent(
  session: ExaminerSession,
  picked: number | null,
): { session: ExaminerSession; feedback: ExaminerFeedback } {
  const question = currentQuestion(session);
  if (!question) {
    return { session, feedback: { correct: false, methodHint: null } };
  }
  const correct = isCorrectPick(session.check, question, picked);
  const answer: ExaminerAnswer = { questionId: question.id, picked, correct };
  return {
    session: { check: session.check, index: session.index + 1, answers: [...session.answers, answer] },
    feedback: {
      correct,
      methodHint: correct ? null : methodHintFor(session.check, question, session.index),
    },
  };
}

/** Notation d'un contrôle complet : sans réponse = faux. */
export function gradeExaminerCheck(check: ExaminerCheck, picked: readonly (number | null)[]): ExaminerResult {
  const items = check.questions.map((question, index): ExaminerAnswer => {
    const choice = picked[index] ?? null;
    return { questionId: question.id, picked: choice, correct: isCorrectPick(check, question, choice) };
  });
  return {
    chapterId: check.chapterId,
    items,
    correct: items.filter((item) => item.correct).length,
    total: items.length,
    correctness: items.map((item) => item.correct),
  };
}

/** Remise du contrôle : les questions non répondues comptent fausses. */
export function finishExaminerSession(session: ExaminerSession): ExaminerResult {
  const picked = session.check.questions.map((question) => {
    const answer = session.answers.find((entry) => entry.questionId === question.id);
    return answer ? answer.picked : null;
  });
  return gradeExaminerCheck(session.check, picked);
}

/** Seuils de verdict : maîtrisé exige 0,8 et au moins 3 réponses. */
export function verdictFor(mastery: number, answered: number): ExaminerVerdict {
  if (mastery >= 0.8 && answered >= 3) return "mastered";
  if (mastery >= 0.5) return "progressing";
  return "retry";
}

function recommendationFor(verdict: ExaminerVerdict): ExaminerRecommendation {
  if (verdict === "mastered") return "next-chapter";
  if (verdict === "retry") return "review-with-tutor";
  return "re-examine";
}

/** Verdict d'un chapitre d'après l'historique de ses contrôles. */
export function chapterVerdict(state: ExaminerState, chapterId: string): ChapterVerdict {
  const entry = state[chapterId];
  if (!entry) {
    return {
      verdict: "unchecked",
      mastery: 0,
      score: { correct: 0, total: 0 },
      evidence: { sessions: 0, answered: 0, correct: 0 },
      recommendation: "re-examine",
    };
  }
  const mastery = computeMastery(entry.correctness);
  const verdict = verdictFor(mastery, entry.correctness.length);
  return {
    verdict,
    mastery,
    score: entry.lastScore,
    evidence: {
      sessions: entry.sessions,
      answered: entry.correctness.length,
      correct: entry.correctness.filter(Boolean).length,
    },
    recommendation: recommendationFor(verdict),
  };
}

export function loadExaminerState(): ExaminerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    return parsed as ExaminerState;
  } catch {
    return {};
  }
}

export function saveExaminerState(state: ExaminerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Stockage indisponible : le verdict de la session reste affiché.
  }
}

/**
 * Enregistre un contrôle rendu : nouvel état immutable, verdict recalculé
 * sur l'historique complet du chapitre.
 */
export function recordExaminerSession(
  state: ExaminerState,
  result: ExaminerResult,
  now: number = Date.now(),
): { state: ExaminerState; verdict: ChapterVerdict } {
  const previous = state[result.chapterId];
  const correctness = [...(previous?.correctness ?? []), ...result.correctness];
  const entry: ChapterExaminerState = {
    sessions: (previous?.sessions ?? 0) + 1,
    correctness,
    lastScore: { correct: result.correct, total: result.total },
    verdict: verdictFor(computeMastery(correctness), correctness.length),
    checkedAt: now,
  };
  const next: ExaminerState = { ...state, [result.chapterId]: entry };
  return { state: next, verdict: chapterVerdict(next, result.chapterId) };
}

/** Chapitre suivant de la même matière, par numéro croissant. */
export function nextChapterAfter(chapterId: string): Chapter | null {
  const chapter = getChapter(chapterId);
  if (!chapter) return null;
  const ordered = [...chaptersOf(chapter.subjectId)].sort((a, b) => a.number - b.number);
  const index = ordered.findIndex((entry) => entry.id === chapterId);
  return index >= 0 ? ordered[index + 1] ?? null : null;
}

export function examinerSummary(state: ExaminerState): {
  mastered: number;
  progressing: number;
  retry: number;
  unchecked: number;
  total: number;
} {
  const summary = { mastered: 0, progressing: 0, retry: 0, unchecked: 0, total: CHAPTERS.length };
  for (const chapter of CHAPTERS) {
    summary[chapterVerdict(state, chapter.id).verdict] += 1;
  }
  return summary;
}
