// Mock exam (audit §9.4, M11; assessment engine §9.3(g)): an exam
// without AI, timed, from the locked question bank. Six questions —
// one per subject, the first quiz question of each subject in the
// bank, in a fixed order — so the paper is the same for every learner
// and every answer is verifiable against `bank.ts`. No hints, no
// tutor, no solution on demand: the corrigé appears only once the
// paper is handed in (or the time runs out), with the score per
// programme skill (BKT skill id via `skillForCardId`). MausBot
// original; the "no-AI exam" rule follows Bovell (audit §9.4, M11).
import { QUIZ, type QuizQuestion } from "./bank";
import { skillForCardId } from "./student-model";

export const MOCK_EXAM_DURATION_MS = 10 * 60 * 1000;
export const MOCK_EXAM_SUBJECTS = ["maths", "physique", "svt", "philo", "francais", "anglais"] as const;

export interface MockExamItem {
  question: QuizQuestion;
  skillId: string;
}

export interface MockExam {
  items: readonly MockExamItem[];
  durationMs: number;
}

/** The paper: one locked question per subject, fixed order. */
export function buildMockExam(): MockExam {
  const items = MOCK_EXAM_SUBJECTS.map((subject) => {
    const question = QUIZ.find((item) => item.subject === subject)!;
    // `q-deriv` is the bank's aligned derivative question, not a chapter
    // card id: it belongs to the tutor's derivative skill (maths-l03).
    const skillId = question.id === "q-deriv" ? "maths-l03" : skillForCardId(question.id) ?? question.id;
    return { question, skillId };
  });
  return { items, durationMs: MOCK_EXAM_DURATION_MS };
}

export interface MockExamResultItem {
  item: MockExamItem;
  picked: number | null;
  correct: boolean;
}

export interface MockExamResult {
  items: readonly MockExamResultItem[];
  correct: number;
  total: number;
  /** Score per programme skill: correct / total. */
  perSkill: Record<string, { correct: number; total: number }>;
}

/** Grading is exact-answer only; an unanswered question counts wrong. */
export function gradeMockExam(exam: MockExam, picked: readonly (number | null)[]): MockExamResult {
  const items = exam.items.map((item, index) => {
    const answer = picked[index] ?? null;
    return { item, picked: answer, correct: answer !== null && answer === item.question.answer };
  });
  const perSkill: Record<string, { correct: number; total: number }> = {};
  for (const result of items) {
    const entry = (perSkill[result.item.skillId] ??= { correct: 0, total: 0 });
    entry.total += 1;
    if (result.correct) entry.correct += 1;
  }
  return { items, correct: items.filter((item) => item.correct).length, total: items.length, perSkill };
}

export function formatExamTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
