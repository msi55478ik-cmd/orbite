// "Explique-le à Jules" — the mirror test (Martell): learn → do → teach.
// The learner explains the exercise as if teaching Jules; the explanation
// is scored deterministically against the exercise itself: too short is
// vague, a wrong final number is wrong, low coverage of the exercise's
// own key terms is fuzzy. No LLM judgement, no invented rubric.
//
// Calibration (V12, documented — never retuned silently): the key terms
// are the exercise's mathematical content — statement + hints + questions —
// stemmed with a light French stemmer (dérive/dérivée/dériver → dériv,
// remplace/remplacer → remplac, cohérent/cohérence → cohér) and with the
// scaffolding words of the step questions ("cherche", "mots", "quelle",
// "celle", "vaut", "soit") excluded as stopwords, because a good
// explanation in the learner's own words need not repeat the prompts.
// The threshold stays 0.34 (V11); what changed is the term set. The
// calibration corpus in explain.test.ts pins the four levels:
//   vague     — under 30 characters
//   partielle — the rule only, no evaluation, no interpretation (flou)
//   complète  — the V11 Jules explanation (rule + substitution + result
//               + tangent interpretation): 50 % coverage → solide
//   complète+étapes — rule + substitution + check: 40 % → solide
// A partial explanation stays "flou" on purpose: the fuzzy message tells
// the learner which steps to name (what, which rule, which calculation,
// which check), it does not hand them the answer.
import type { TutorExercise } from "./bank";

export type ExplanationVerdict = "vague" | "faux" | "flou" | "solide";

export interface ExplanationScore {
  verdict: ExplanationVerdict;
  coverage: number;
  wrongValue?: number;
}

/** Coverage threshold for "solide". Unchanged since V11; see the header. */
export const EXPLAIN_SOLID_THRESHOLD = 0.34;

const STOPWORDS = new Set(
  "de la le les des du un une et ou à dans pour que qui ce cette il on je tu nous vous est sont ai as a avec sans plus moins par sur au aux en ne pas se sa son ses leur leurs comme quand si donc car mais alors puis après avant entre chez très tout tous toute toutes faire fait faut peut dois doit être avoir y il elle ils elles ce ci ça c'est j'ai tu as nous avons vous avez ils ont soit cherche cherchent mots quelle quelles quel quels celle celui celles ceux vaut dis".split(" "),
);

function stemFr(word: string): string {
  let stem = word;
  if (stem.length > 3 && stem.endsWith("s")) stem = stem.slice(0, -1);
  if (stem.endsWith("ence")) stem = stem.slice(0, -4);
  else if (stem.endsWith("ent")) stem = stem.slice(0, -3);
  else if (stem.endsWith("ées")) stem = stem.slice(0, -3);
  else if (stem.endsWith("ée") || stem.endsWith("és")) stem = stem.slice(0, -2);
  else if (stem.endsWith("er")) stem = stem.slice(0, -2);
  else if (stem.endsWith("e")) stem = stem.slice(0, -1);
  return stem;
}

function contentWords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[²³]/g, "")
    .split(/[^a-zàâäéèêëîïôöùûüç0-9]+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w))
    .map(stemFr);
  return [...new Set(words)];
}

function numbersIn(text: string): number[] {
  return (text.replace(/,/g, ".").match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number).filter(Number.isFinite);
}

export function scoreExplanation(text: string, exercise: TutorExercise): ExplanationScore {
  const trimmed = text.trim();
  if (trimmed.length < 30) {
    return {
      verdict: "vague",
      coverage: 0,
    };
  }
  const keyTerms = contentWords(
    [exercise.statement, ...exercise.questions, ...exercise.hints].join(" "),
  );
  const said = new Set(contentWords(trimmed));
  const matched = keyTerms.filter((term) => said.has(term)).length;
  const coverage = keyTerms.length ? matched / keyTerms.length : 0;
  const statementNumbers = new Set(numbersIn([exercise.statement, ...exercise.questions].join(" ")));
  const claimed = [...trimmed.matchAll(/=\s*(-?\d+(?:[.,]\d+)?)/g)].map((m) => Number(m[1]!.replace(",", ".")));
  const wrong = claimed.find(
    (n) => Math.abs(n - exercise.answer) > exercise.tolerance && !statementNumbers.has(n),
  );
  if (wrong !== undefined) {
    return {
      verdict: "faux",
      coverage,
      wrongValue: wrong,
    };
  }
  if (coverage < EXPLAIN_SOLID_THRESHOLD) {
    return {
      verdict: "flou",
      coverage,
    };
  }
  return {
    verdict: "solide",
    coverage,
  };
}
