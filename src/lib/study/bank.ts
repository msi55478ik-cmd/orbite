// Banque d'exercices — contenu du programme Terminale D (Côte d'Ivoire)
// repris de Study Agent (src/data/programme.full.ts, code de Sam Abou) :
// 66 chapitres, 330 questions de quiz, 396 flashcards, validés par
// `npm run validate-content` côté Study Agent. La première question du quiz
// est l'exercice f'(2) aligné avec le tuteur (f(x) = x³ − 3x, réponse 9).
import { CHAPTERS, allFlashcards, type Chapter } from "./programme";

export type StudySubject = "maths" | "physique" | "svt" | "philo" | "francais" | "anglais" | "hg";

export interface Flashcard { id: string; subject: StudySubject; front: string; back: string }
export interface QuizQuestion { id: string; subject: StudySubject; question: string; choices: [string, string, string, string]; answer: number; why: string }
export interface TutorExercise {
  id: string; subject: StudySubject; statement: string;
  answer: number; tolerance: number; unit: string;
  questions: [string, string, string, string];
  hints: [string, string, string];
}

/** Matière du programme → matière de l'onglet Études. */
function toSubject(programmeSubject: string): StudySubject {
  if (programmeSubject === "pc") return "physique";
  if (programmeSubject === "francais" || programmeSubject === "anglais" || programmeSubject === "hg") return programmeSubject;
  if (programmeSubject === "svt" || programmeSubject === "philo") return programmeSubject;
  return "maths";
}

const chapterSubject = (chapter: Chapter): StudySubject => toSubject(chapter.subjectId);

export const FLASHCARDS: readonly Flashcard[] = allFlashcards().map((card) => ({
  id: card.id,
  subject: toSubject(card.subjectId),
  front: card.front,
  back: card.back,
}));

/** f(x) = x³ − 3x → f'(x) = 3x² − 3 → f'(2) = 3 × 4 − 3 = 9. Même exercice que le tuteur. */
const ALIGNED_DERIVATIVE: QuizQuestion = {
  id: "q-deriv", subject: "maths", question: "f(x) = x³ − 3x. Que vaut f'(2) ?",
  choices: ["6", "9", "12", "15"], answer: 1,
  why: "f'(x) = 3x² − 3, donc f'(2) = 3 × 4 − 3 = 9.",
};

export const QUIZ: readonly QuizQuestion[] = [
  ALIGNED_DERIVATIVE,
  ...CHAPTERS.flatMap((chapter) =>
    chapter.quiz.map((q): QuizQuestion => ({
      id: q.id,
      subject: chapterSubject(chapter),
      question: q.question,
      choices: q.choices as [string, string, string, string],
      answer: q.answer,
      why: q.explanation,
    })),
  ),
];

export const TUTOR_EXERCISES: readonly TutorExercise[] = [
  {
    id: "t-deriv", subject: "maths", statement: "Soit f(x) = x³ − 3x. Calcule f'(2).",
    answer: 9, tolerance: 0.001, unit: "",
    questions: [
      "Que cherche-t-on quand on dérive f en 2 ? Dis-le avec tes mots.",
      "Quelle est la dérivée de x³ ? Et celle de −3x ?",
      "Tu as f'(x). Que vaut-elle pour x = 2 ?",
      "Ton résultat est-il cohérent avec la pente de la tangente en 2 ?",
    ],
    hints: ["La dérivée de x^n est n·x^(n−1).", "Dérive terme à terme : f'(x) = 3x² − 3.", "Remplace x par 2 dans f'(x)."],
  },
  {
    id: "t-arith", subject: "maths", statement: "Une suite arithmétique a pour premier terme u_0 = 2 et pour raison r = 3. Calcule u_10.",
    answer: 32, tolerance: 0.001, unit: "",
    questions: [
      "Que valent u_1 et u_2 ? Compte de proche en proche.",
      "Quelle formule relie u_n à u_0, n et r ?",
      "Applique-la pour n = 10.",
      "Vérifie : en ajoutant 3 dix fois à 2, retombes-tu sur ton résultat ?",
    ],
    hints: ["u_n = u_0 + n·r.", "u_10 = 2 + 10 × 3.", "10 × 3 = 30 : il ne reste qu'à ajouter 2."],
  },
  {
    id: "t-kinetic", subject: "physique", statement: "Calcule l'énergie cinétique d'un solide de masse 4 kg qui se déplace à 5 m/s.",
    answer: 50, tolerance: 0.001, unit: "J",
    questions: [
      "Quelle grandeur mesure l'énergie du mouvement ?",
      "Quelle formule relie Ec, la masse et la vitesse ?",
      "Calcule v² d'abord, puis multiplie.",
      "Ton résultat est-il en joules ?",
    ],
    hints: ["Ec = ½ · m · v².", "v² = 25.", "½ × 4 × 25 : fais le produit."],
  },
];
