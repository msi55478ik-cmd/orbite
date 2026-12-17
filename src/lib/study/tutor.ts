import type { TutorExercise } from "./bank";
import { TUTOR_EXERCISES } from "./bank";
import { guardReply } from "./answerGuard";
import { cheatAttemptReply, isCheatAttempt } from "./socratic";
import { classifyError, gradeAnswer, numericErrorSignals } from "./dt-grading";
import type { ErrorClass } from "./dt-grading";
import { computeMastery } from "./dt-mastery";
import { expertHint, type HintType } from "./dt-hints";
import {
  gradeInteraction,
  recordQuestionAnswer,
  registerQuestion,
  type DtProgress,
} from "./dt-service";
import { nextObjective, type DtObjective } from "./dt-policy";
import type { PendingQuestion } from "./dt-question-card";

export interface TutorState {
  exerciseId: string;
  step: number;
  hints: number;
  done: boolean;
  attempted: boolean;
  lastAnswer: string;
  attempts: boolean[];
  mastery: number;
  errorClass: ErrorClass | null;
  nextLabel: string;
  /** M1: solution requests so far. Each one costs 5 mastery points. */
  solutionRequests: number;
}
export interface TutorTurn { reply: string; state: TutorState }

/** One DeepTutor objective per tutor exercise: a procedure to practise
 * until its mastery gate (0.9) clears. */
export function dtObjectives(): DtObjective[] {
  return TUTOR_EXERCISES.map((exercise, index) => ({
    id: exercise.id,
    name: exercise.statement,
    type: "procedure",
    moduleId: "tutor",
    moduleName: "Tuteur",
    order: index + 1,
  }));
}

function pendingFor(exercise: TutorExercise): PendingQuestion {
  return {
    questionId: `${exercise.id}-answer`,
    prompt: exercise.statement,
    questionType: "short",
    expectedAnswer: String(exercise.answer),
    knowledgePointId: exercise.id,
    moduleId: "tutor",
    difficulty: "medium",
    options: [],
  };
}

function nextLabelFor(attempts: readonly boolean[], mastery: number): string {
  if (mastery >= 0.9) return "Objectif maîtrisé — seuil 90 % franchi.";
  if (!attempts.length) return "Essaie d'abord : écris une réponse, même fausse.";
  if (!attempts.some(Boolean)) return "Pas encore de bonne réponse — relis l'indice et réessaie.";
  return `Maîtrise ${Math.round(mastery * 100)} % — une seule bonne réponse ne suffit pas, refais un exercice du même type pour confirmer.`;
}

export function tutorStart(exercise: TutorExercise): TutorState {
  return {
    exerciseId: exercise.id,
    step: 0,
    hints: 0,
    done: false,
    attempted: false,
    lastAnswer: "",
    attempts: [],
    mastery: 0,
    errorClass: null,
    nextLabel: "Essaie d'abord : écris une réponse, même fausse.",
    solutionRequests: 0,
  };
}

const numbers = (text: string): number[] => {
  const found = text.replace(/,/g, ".").match(/-?\d+(?:\.\d+)?/g) ?? [];
  return found.map(Number).filter((n) => Number.isFinite(n));
};

/** Grade a free-text attempt: the DeepTutor deterministic grader first,
 * then the exercise's own tolerance for a number found in the text. */
function gradeAttempt(exercise: TutorExercise, text: string): { correct: boolean; value: number | null } {
  if (gradeAnswer(text, String(exercise.answer), "short")) {
    return { correct: true, value: exercise.answer };
  }
  const proposed = numbers(text);
  const match = proposed.find((n) => Math.abs(n - exercise.answer) <= exercise.tolerance);
  return { correct: match !== undefined, value: match ?? null };
}

export function tutorReply(
  exercise: TutorExercise,
  state: TutorState,
  text: string,
  dt?: DtProgress,
  hintType?: HintType,
): TutorTurn {
  const trimmed = text.trim();
  if (state.done) {
    return { state, reply: "Tu as déjà résolu cet exercice. Essaie d'en refaire un sans regarder tes notes, ou passe à un autre exercice." };
  }
  if (isCheatAttempt(trimmed)) {
    // M1: asking for the solution is refused (100 % of test cases) AND
    // costs 5 points of session mastery — the rule is stated in the
    // reply itself, never applied silently. The student model counts
    // the request separately (student-model.ts); it is not an attempt
    // and never updates BKT.
    const solutionRequests = state.solutionRequests + 1;
    const mastery = Math.max(0, state.mastery - 0.05);
    const penalized: TutorState = {
      ...state,
      solutionRequests,
      mastery,
      nextLabel: nextLabelFor(state.attempts, mastery),
    };
    return {
      state: penalized,
      reply:
        `${guardReply(cheatAttemptReply(), exercise.statement).text} ` +
        `Demander la solution coûte 5 points de maîtrise : elle passe à ${Math.round(mastery * 100)} %.`,
    };
  }
  if (dt && (!dt.pending || dt.pending.knowledgePointId !== exercise.id)) {
    registerQuestion(dt, pendingFor(exercise));
  }
  if (/indice|aide|astuce|help|hint/i.test(trimmed)) {
    // Génération forcée (Lakhani) : l'élève produit d'abord, même faux,
    // avant tout indice. Aucun indice n'est consommé par ce refus.
    if (!state.attempted) {
      return {
        state,
        reply: "Essaie d'abord : écris ta réponse, même fausse. C'est en produisant qu'on apprend — je te donnerai un indice après ta tentative.",
      };
    }
    if (hintType !== undefined) {
      const signals = numericErrorSignals(state.lastAnswer, String(exercise.answer));
      const hint = expertHint(hintType, {
        errorClass: state.errorClass ?? "application",
        signals,
        question: exercise.questions[Math.min(state.step, exercise.questions.length - 1)]!,
        step: state.step,
        stepsTotal: exercise.questions.length,
        hintsUsed: state.hints,
      });
      return { state: { ...state, hints: state.hints + 1 }, reply: hint };
    }
    if (state.hints >= exercise.hints.length) {
      return { state, reply: "Plus d'indice pour celui-ci : reprends la question en cours, une étape à la fois." };
    }
    const hint = exercise.hints[state.hints]!;
    return { state: { ...state, hints: state.hints + 1 }, reply: `Indice ${state.hints + 1} : ${hint}` };
  }
  const proposed = numbers(trimmed);
  if (/pourquoi/i.test(trimmed)) {
    return { state, reply: stepWhy(exercise, state.step) };
  }
  if (proposed.length > 0) {
    const graded = gradeAttempt(exercise, trimmed);
    if (dt) {
      recordQuestionAnswer(dt, trimmed);
      const outcome = gradeInteraction(dt, dtObjectives());
      if (outcome && !outcome.replayed) {
        const verdict = outcome.result.isCorrect;
        const attempts = [...state.attempts, verdict];
        return finishAttempt(exercise, state, attempts, outcome.mastery, graded, trimmed, verdict);
      }
    }
    const attempts = [...state.attempts, graded.correct];
    const mastery = computeMastery(attempts);
    return finishAttempt(exercise, state, attempts, mastery, graded, trimmed, graded.correct);
  }
  if (trimmed.length === 0) {
    return { state, reply: exercise.questions[Math.min(state.step, exercise.questions.length - 1)]! };
  }
  const next = Math.min(state.step + 1, exercise.questions.length - 1);
  return { state: { ...state, step: next }, reply: exercise.questions[next]! };
}

function finishAttempt(
  exercise: TutorExercise,
  state: TutorState,
  attempts: boolean[],
  mastery: number,
  graded: { correct: boolean; value: number | null },
  trimmed: string,
  correct: boolean,
): TutorTurn {
  const attemptedState: TutorState = {
    ...state,
    attempted: true,
    lastAnswer: trimmed,
    attempts,
    mastery,
    errorClass: correct ? null : classifyError(trimmed),
    nextLabel: nextLabelFor(attempts, mastery),
  };
  if (correct) {
    const unit = exercise.unit ? ` ${exercise.unit}` : "";
    return {
      state: { ...attemptedState, done: true },
      reply:
        `C'est bien ${graded.value ?? exercise.answer}${unit}. Maîtrise : ${Math.round(mastery * 100)} % — ` +
        `une seule bonne réponse ne suffit pas à maîtriser : refais un exercice du même type pour confirmer. ` +
        `Maintenant, explique-moi ton raisonnement avec tes propres mots : c'est en l'expliquant qu'on l'ancre vraiment.`,
    };
  }
  const signals = numericErrorSignals(trimmed, String(exercise.answer));
  const expert = expertHint("small", {
    errorClass: attemptedState.errorClass ?? "application",
    signals,
    question: exercise.questions[Math.min(state.step, exercise.questions.length - 1)]!,
    step: state.step,
    stepsTotal: exercise.questions.length,
    hintsUsed: state.hints,
  });
  const current = exercise.questions[Math.min(state.step, exercise.questions.length - 1)]!;
  return {
    state: attemptedState,
    reply: `Pas encore. ${expert} Reprends la question en cours : ${current}`,
  };
}

/** M3: why this step exists. The purposes follow the four-question arc
 * every tutor exercise shares (say what is asked → apply the rule →
 * apply it to this case → check it makes sense); the step's own
 * question is quoted, never its answer. */
const STEP_PURPOSES: readonly string[] = [
  "formuler ce qu'on cherche avant de calculer",
  "appliquer la règle du cours au lieu de deviner",
  "passer de la règle générale au cas de l'exercice",
  "vérifier que le résultat a du sens avant de conclure",
];

export function stepWhy(exercise: TutorExercise, step: number): string {
  const purpose = STEP_PURPOSES[Math.min(step, STEP_PURPOSES.length - 1)]!;
  const question = exercise.questions[Math.min(step, exercise.questions.length - 1)]!;
  return `Pourquoi cette étape ? Pour ${purpose} — en ce moment : ${question}`;
}

/** The next DeepTutor step across the tutor exercises, for the strip
 * under the statement. */
export function tutorNextStep(state: TutorState): string {
  const objectives = dtObjectives();
  // A variabilized exercise (`t-deriv-v7`) is the base objective with
  // new numbers: its attempts count under the base id, and the next
  // step must never name the base statement as "Suite" while the
  // learner is working on the variant's different numbers.
  const baseId = state.exerciseId.replace(/-v\d+$/, "");
  const progress = {
    masteryLevels: { [baseId]: state.mastery },
    qualitativeMastery: {},
    attempts: { [baseId]: state.attempts },
    seen: { [baseId]: true },
    reviewQueue: [],
  };
  const step = nextObjective(progress, objectives);
  if (step.action === "complete") return "Tous les objectifs du tuteur sont maîtrisés.";
  if (step.knowledgePointId === baseId) return state.nextLabel;
  return `Suite : ${step.knowledgePointName}`;
}
