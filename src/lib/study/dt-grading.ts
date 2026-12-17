// Ported from HKUDS/DeepTutor v1.7.5 `core/deeptutor/learning/grading.py`
// (Apache License 2.0, full text in `third_party/deeptutor/LICENSE`):
// `grade_answer` (:15) and `classify_error` (:377). Same thresholds, same
// fail-closed behaviour: with no stored expected answer the attempt is
// recorded wrong, never right.

import { isNumericAnswer, numericEquivalent } from "./dt-numeric";

export type QuestionType = "choice" | "short" | "open";

/** DeepTutor's coarse error taxonomy. The richer four-type taxonomy is
 * assigned later by the LLM in the error-diagnosis stage, not here. */
export type ErrorClass = "metacognitive" | "application";

export function gradeAnswer(userAnswer: string, expectedAnswer: string, questionType: QuestionType = "short"): boolean {
  const user = userAnswer.trim().toLowerCase();
  const expected = expectedAnswer.trim().toLowerCase();
  if (!expected) return false;
  if (questionType === "choice") {
    return user.replace(/ /g, "") === expected.replace(/ /g, "");
  }
  if (questionType === "short") {
    if (user === expected) return true;
    // A numeric key is never fuzzy-matched: "1250.60" is not "1250.50".
    if (isNumericAnswer(expectedAnswer)) {
      return numericEquivalent(userAnswer, expectedAnswer).correct;
    }
    // A changed digit is never a typo: "1.240,-" is not "1.250,-".
    if (user.replace(/\D/g, "") !== expected.replace(/\D/g, "")) return false;
    if (expected.length <= 30) return sequenceRatio(user, expected) >= 0.85;
    return false;
  }
  if (questionType === "open") {
    const keywords = expected.split(/[,;，；。\n]+/).map((k) => k.trim()).filter(Boolean);
    if (!keywords.length) return false;
    const matched = keywords.filter((kw) => user.includes(kw)).length;
    return matched / keywords.length >= 0.6;
  }
  return false;
}

function sequenceRatio(a: string, b: string): number {
  // difflib.SequenceMatcher ratio over the longest matching blocks.
  if (!a && !b) return 1;
  const matches = matchingBlocks(a, b);
  return (2 * matches) / (a.length + b.length);
}

function matchingBlocks(a: string, b: string): number {
  // Longest common substring, summed recursively like SequenceMatcher.
  let bestI = 0;
  let bestJ = 0;
  let bestSize = 0;
  const index = new Map<string, number[]>();
  for (let j = 0; j < b.length; j++) {
    const list = index.get(b[j]!) ?? [];
    list.push(j);
    index.set(b[j]!, list);
  }
  for (let i = 0; i < a.length; i++) {
    for (const j of index.get(a[i]!) ?? []) {
      let size = 0;
      while (i + size < a.length && j + size < b.length && a[i + size] === b[j + size]) size++;
      if (size > bestSize) {
        bestI = i;
        bestJ = j;
        bestSize = size;
      }
    }
  }
  if (!bestSize) return 0;
  return (
    bestSize +
    matchingBlocks(a.slice(0, bestI), b.slice(0, bestJ)) +
    matchingBlocks(a.slice(bestI + bestSize), b.slice(bestJ + bestSize))
  );
}

export function classifyError(userAnswer: string): ErrorClass {
  return userAnswer.trim() ? "application" : "metacognitive";
}

/** Deterministic sub-signals read off the numeric comparison, for hint
 * templates. These are observations on the answer, not a new taxonomy:
 * the verdict stays `classifyError`. The number the learner proposed is
 * read out of a free-text message first ("Je trouve -9" proposes -9). */
export function numericErrorSignals(userAnswer: string, expectedAnswer: string): {
  signMismatch: boolean;
  rounded: boolean;
  unitMismatch: boolean;
  digitChanged: boolean;
} {
  const proposed = userAnswer.replace(/,/g, ".").match(/-?\d+(?:\.\d+)?/g) ?? [];
  const candidate = proposed.length ? proposed[proposed.length - 1]! : userAnswer;
  const result = numericEquivalent(candidate, expectedAnswer);
  const userDigits = candidate.replace(/\D/g, "");
  const expectedDigits = expectedAnswer.replace(/\D/g, "");
  const userHasMinus = /−|-/.test(candidate);
  const expectedHasMinus = /−|-/.test(expectedAnswer);
  return {
    signMismatch: result.comparable && userHasMinus !== expectedHasMinus && !result.correct,
    rounded: result.ambiguous && !result.correct,
    unitMismatch: !result.comparable,
    digitChanged:
      userDigits.length === expectedDigits.length &&
      userDigits !== expectedDigits &&
      userDigits.length > 0,
  };
}
