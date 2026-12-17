// Ported from HKUDS/DeepTutor v1.7.5 `core/deeptutor/learning/question_card.py`
// (Apache License 2.0, full text in `third_party/deeptutor/LICENSE`):
// `attempt_number`, `build_question_card`, `build_grade_result`.
// A mastery question is a graded artefact: it has an objective it tests, a
// stable id the gate is keyed on, an expected answer held server-side, a
// difficulty, and a place in a run of attempts on the same objective.
// The card the learner sees never carries `expected_answer` or
// `explanation`: both are withheld until the answer is committed, and are
// released the moment the card is graded — which is exactly when they are
// worth reading.

import type { QuestionType } from "./dt-grading";

export interface QuestionCard {
  questionId: string;
  prompt: string;
  questionType: QuestionType;
  objective: { id: string; name: string };
  difficulty: string;
  attempt: number;
  options: readonly { label: string; body: string }[];
  allowFreeText: true;
}

export interface PendingQuestion {
  questionId: string;
  prompt: string;
  questionType: QuestionType;
  expectedAnswer: string;
  knowledgePointId: string;
  moduleId: string;
  difficulty: string;
  options: readonly { label: string; body: string }[];
}

export function attemptNumber(attempts: readonly { knowledgePointId: string }[], knowledgePointId: string): number {
  if (!knowledgePointId) return 1;
  return attempts.filter((a) => a.knowledgePointId === knowledgePointId).length + 1;
}

export function buildQuestionCard(
  pending: PendingQuestion,
  options: { objectiveName?: string; attempt?: number } = {},
): QuestionCard {
  return {
    questionId: pending.questionId,
    prompt: pending.prompt,
    questionType: pending.questionType,
    objective: { id: pending.knowledgePointId, name: options.objectiveName ?? "" },
    difficulty: pending.difficulty || "",
    attempt: Math.max(1, options.attempt ?? 1),
    options: pending.options,
    allowFreeText: true,
  };
}

export interface GradeResult {
  questionId: string;
  isCorrect: boolean | null;
  final: boolean;
  needsClarification: boolean;
  feedback: string;
  confidence: number | null;
  learnerAnswer: string;
  learnerBody: string;
  correctLabel: string;
  correctBody: string;
  explanation: string;
  result?: string;
  independent?: boolean;
}

export function buildGradeResult(options: {
  questionId: string;
  isCorrect: boolean | null;
  learnerAnswer: string;
  correctLabel: string;
  choiceOptions: Record<string, string>;
  explanation: string;
  result?: string;
  independent?: boolean;
  final?: boolean;
  needsClarification?: boolean;
  feedback?: string;
  confidence?: number | null;
}): GradeResult {
  const label = options.correctLabel.trim();
  const picked = options.learnerAnswer.trim();
  const result: GradeResult = {
    questionId: options.questionId,
    isCorrect: options.isCorrect,
    final: options.final ?? true,
    needsClarification: options.needsClarification ?? false,
    feedback: options.feedback ?? "",
    confidence: options.confidence ?? null,
    learnerAnswer: options.learnerAnswer,
    learnerBody: picked ? options.choiceOptions[picked] ?? "" : "",
    correctLabel: label,
    correctBody: label ? options.choiceOptions[label] ?? "" : "",
    explanation: options.explanation,
  };
  if (options.result) result.result = options.result;
  if (options.independent !== undefined) result.independent = options.independent;
  return result;
}
