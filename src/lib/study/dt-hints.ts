// Hint service for the tutor loop. Three sources, all French:
//  - the six hint TYPES of the Harvard AI Physics Tutor (Kestin et al.
//    2025, Sci Rep): small hint, explain the idea, simpler example, check
//    independence, worked mini-example, try again on your own;
//  - the Bridge method of Stanford Tutor CoPilot (Wang et al. 2024,
//    arXiv:2410.03017): hints modelled on expert teachers' think-aloud
//    reasoning — a question that makes the learner think, never an
//    explanation handed over, and never the answer;
//  - DeepTutor `services/chat_hints.py`: when the tutor ends on a check
//    question, the next line offered is a hint request or a clarifying
//    question, never the answer, a guess, a number or a formula.
// Hint templates are keyed by DeepTutor's `classify_error` classes
// (metacognitive / application) plus deterministic sub-signals read off
// the numeric comparison (sign, rounding, unit, changed digit).

import type { ErrorClass } from "./dt-grading";
import type { numericErrorSignals } from "./dt-grading";

export type HintType =
  | "small"
  | "explain"
  | "simpler"
  | "independence"
  | "worked"
  | "retry";

export const HINT_TYPES: readonly { id: HintType; labelFr: string; labelEn: string }[] = [
  { id: "small", labelFr: "Petit indice", labelEn: "Small hint" },
  { id: "explain", labelFr: "Expliquer l'idée", labelEn: "Explain the idea" },
  { id: "simpler", labelFr: "Exemple plus simple", labelEn: "Try a simpler example" },
  { id: "independence", labelFr: "Vérifier l'indépendance", labelEn: "Check independence" },
  { id: "worked", labelFr: "Mini-exemple résolu", labelEn: "See a worked mini-example" },
  { id: "retry", labelFr: "Réessayer seul", labelEn: "Try again on your own" },
];

export interface HintContext {
  errorClass: ErrorClass;
  signals: ReturnType<typeof numericErrorSignals>;
  question: string;
  step: number;
  stepsTotal: number;
  hintsUsed: number;
}

/** Expert-teacher hint templates (Bridge): each one is a question that
 * makes the learner think, grounded in what they just did. None of them
 * states the answer, a number, or a formula for the current question. */
export function expertHint(type: HintType, context: HintContext): string {
  const { errorClass, signals } = context;
  if (errorClass === "metacognitive") {
    switch (type) {
      case "small":
        return "Que sais-tu déjà sur cette question, même si ce n'est qu'un mot ? Commence par là.";
      case "explain":
        return "Avant de calculer : que cherche-t-on vraiment ici ? Dis-le avec tes mots, sans chiffres.";
      case "simpler":
        return "Prends un cas minuscule que tu connais par cœur. Que se passe-t-il là ? Et ici, qu'est-ce qui change ?";
      case "independence":
        return "Cette étape dépend-elle de la précédente, ou peux-tu la faire seule ? Essaie-la seule, sur un brouillon.";
      case "worked":
        return "Revois un exemple du cours qui ressemble à celui-ci. Quelle est la première chose qu'on y fait — et pourquoi ?";
      case "retry":
        return "Écris une première tentative, même fausse : c'est elle qui nous dira où tu en es. Je corrige après.";
    }
  }
  if (signals.signMismatch) {
    switch (type) {
      case "small":
        return "Ton calcul est proche — vérifie le signe à chaque étape. Où un moins a-t-il pu se perdre ?";
      case "explain":
        return "Le signe du résultat, c'est le sens du phénomène. Que devrait-il être ici, avant même de calculer ?";
      case "simpler":
        return "Refais le même calcul avec des nombres très simples dont tu connais le signe. Le signe change-t-il ?";
      case "independence":
        return "Le signe dépend-il du calcul précédent, ou peux-tu le déterminer seul, par le sens ?";
      case "worked":
        return "Dans l'exemple du cours, à quelle étape le signe se décide-t-il ? Retrouve cette étape ici.";
      case "retry":
        return "Refais ce calcul en ne surveillant que les signes, ligne par ligne. Que trouves-tu ?";
    }
  }
  if (signals.digitChanged) {
    switch (type) {
      case "small":
        return "Un chiffre a changé en route — ce n'est jamais une faute de frappe. Recopie chaque nombre depuis l'énoncé et compare.";
      case "explain":
        return "Quel nombre de l'énoncé utilises-tu à chaque étape ? Nomme-les un par un, sans calculer.";
      case "simpler":
        return "Remplace les nombres par 1 et 2 : la méthode tient-elle ? Si oui, le problème est dans la recopie.";
      case "independence":
        return "Chaque nombre est-il recopié tel quel depuis l'énoncé ? Vérifie-les un par un, sans refaire le calcul.";
      case "worked":
        return "Dans l'exemple du cours, quel nombre joue le même rôle que celui-ci ? Compare les deux écritures.";
      case "retry":
        return "Réécris l'énoncé avec ses nombres, puis refais le calcul sans regarder ta première version.";
    }
  }
  if (signals.rounded) {
    switch (type) {
      case "small":
        return "Ton arrondi ne tombe pas sur la précision demandée. Combien de décimales l'énoncé demande-t-il ?";
      case "explain":
        return "Arrondir, c'est choisir une précision. Quelle précision a du sens ici, et pourquoi ?";
      case "simpler":
        return "Essaie avec deux décimales de plus que demandé, puis arrondis à la fin seulement. Que change-t-il ?";
      case "independence":
        return "L'arrondi se fait-il à la fin, ou l'as-tu fait au milieu du calcul ? Qu'est-ce que ça change ?";
      case "worked":
        return "Dans l'exemple du cours, à quelle étape arrondit-on ? Avant ou après le dernier calcul ?";
      case "retry":
        return "Refais le calcul sans arrondir du tout, puis arrondis une seule fois, à la fin.";
    }
  }
  if (signals.unitMismatch) {
    switch (type) {
      case "small":
        return "Vérifie l'unité : la réponse attendue en a-t-elle une ? La tienne correspond-elle ?";
      case "explain":
        return "Que mesure-t-on ici, et en quelle unité ? Une réponse sans la bonne unité ne répond pas à la question.";
      case "simpler":
        return "Oublie les nombres : quelles unités entrent, quelles unités sortent ? Le compte est-il bon ?";
      case "independence":
        return "L'unité se déduit-elle de l'énoncé seul, sans le calcul ? Que dit l'énoncé ?";
      case "worked":
        return "Dans l'exemple du cours, où l'unité apparaît-elle ? Au début, à la fin, ou à chaque étape ?";
      case "retry":
        return "Refais le calcul en écrivant l'unité à chaque étape. Où s'arrête-t-elle de coller ?";
    }
  }
  switch (type) {
    case "small":
      return "Reprends la question en cours, une étape à la fois. Quelle est la toute première chose à faire — et pourquoi celle-là ?";
    case "explain":
      return "Quelle idée du cours est derrière cette question ? Nomme-la, puis dis ce qu'elle affirme, avec tes mots.";
    case "simpler":
      return "Prends le même problème avec des nombres plus simples. Résous-le, puis regarde ce qui reste pareil ici.";
    case "independence":
      return "Cette étape peut-elle se faire sans la précédente ? Essaie-la seule : si elle tient, tu as isolé le problème.";
    case "worked":
      return "Trouve dans ton cours un exemple qui utilise la même idée. Quelle est sa première étape ? Fais la même ici.";
    case "retry":
      return "Recommence cet exercice depuis le début, sans regarder tes notes. Note où tu bloques : c'est là qu'on travaillera.";
  }
}

/** The composer placeholder rule from `services/chat_hints.py`: when the
 * tutor has just posed a check question, the line offered is a hint
 * request — never the answer, a guess, a number or a formula. */
export function askHintPlaceholder(questionPending: boolean): string {
  return questionPending ? "Je peux avoir un indice ?" : "Écris ta réponse…";
}
