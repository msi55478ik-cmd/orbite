// Examinateur séparé (Opsimath) : sélection hors questions enseignées,
// feedback jamais-la-réponse, verdicts aux seuils, progression.
import { describe, expect, it } from "vitest";

import { containsDirectAnswer } from "./answerGuard";
import {
  answerCurrent,
  buildExaminerCheck,
  chapterVerdict,
  currentQuestion,
  EXAMINER_MIN_QUESTIONS,
  examinerSummary,
  finishExaminerSession,
  gradeExaminerCheck,
  nextChapterAfter,
  recordExaminerSession,
  sessionProgress,
  startExaminerSession,
  verdictFor,
  type ExaminerState,
} from "./examiner";
import { CHAPTERS, getChapter } from "./programme";

const chapter = CHAPTERS.find((entry) => entry.quiz.length >= 5)!;

/** Index affiché du bon choix pour une question du contrôle. */
function correctPicked(chapterId: string, check: NonNullable<ReturnType<typeof buildExaminerCheck>>, questionId: string): number {
  const source = getChapter(chapterId)!.quiz.find((q) => q.id === questionId)!;
  const shown = check.questions.find((q) => q.id === questionId)!;
  return shown.choices.indexOf(source.choices[source.answer]!);
}

describe("buildExaminerCheck — sélection", () => {
  it("construit un contrôle depuis le quiz du chapitre, sans champ de réponse", () => {
    const check = buildExaminerCheck(chapter.id, 1)!;
    expect(check).not.toBeNull();
    expect(check.questions.length).toBeGreaterThanOrEqual(EXAMINER_MIN_QUESTIONS);
    for (const question of check.questions) {
      expect(Object.keys(question).sort()).toEqual(["choices", "id", "question"]);
      expect(JSON.stringify(question)).not.toContain("answer");
      expect(JSON.stringify(question)).not.toContain("explanation");
    }
  });

  it("exclut les questions vues pendant l'enseignement", () => {
    const taught = new Set(chapter.quiz.slice(0, 2).map((q) => q.id));
    const check = buildExaminerCheck(chapter.id, 1, taught)!;
    expect(check).not.toBeNull();
    for (const question of check.questions) {
      expect(taught.has(question.id)).toBe(false);
    }
    expect(check.questions).toHaveLength(chapter.quiz.length - 2);
  });

  it("retourne null s'il reste moins de 3 questions non enseignées, ou chapitre inconnu", () => {
    const taught = new Set(chapter.quiz.slice(0, chapter.quiz.length - 2).map((q) => q.id));
    expect(buildExaminerCheck(chapter.id, 1, taught)).toBeNull();
    expect(buildExaminerCheck("chapitre-inconnu", 1)).toBeNull();
  });

  it("est déterministe par session et ne mute pas le programme", () => {
    const before = JSON.stringify(chapter.quiz);
    const a = buildExaminerCheck(chapter.id, 3)!;
    const b = buildExaminerCheck(chapter.id, 3)!;
    expect(a).toEqual(b);
    expect(JSON.stringify(chapter.quiz)).toBe(before);
  });

  it("mélange l'ordre des choix sans perdre ni dupliquer un choix", () => {
    const check = buildExaminerCheck(chapter.id, 2)!;
    for (const question of check.questions) {
      const source = chapter.quiz.find((q) => q.id === question.id)!;
      expect([...question.choices].sort()).toEqual([...source.choices].sort());
    }
  });
});

describe("session — une question à la fois, feedback jamais-la-réponse", () => {
  it("progresse question par question jusqu'à la fin", () => {
    const check = buildExaminerCheck(chapter.id, 1)!;
    let session = startExaminerSession(check);
    expect(sessionProgress(session)).toEqual({ current: 1, total: check.questions.length, answered: 0 });
    expect(currentQuestion(session)!.id).toBe(check.questions[0]!.id);
    for (let i = 0; i < check.questions.length; i++) {
      const step = answerCurrent(session, 0);
      session = step.session;
      expect(sessionProgress(session).answered).toBe(i + 1);
    }
    expect(currentQuestion(session)).toBeNull();
    const late = answerCurrent(session, 0);
    expect(late.session).toBe(session);
    expect(late.feedback).toEqual({ correct: false, methodHint: null });
  });

  it("ne mute pas la session d'origine", () => {
    const session = startExaminerSession(buildExaminerCheck(chapter.id, 1)!);
    const next = answerCurrent(session, 0).session;
    expect(session.answers).toHaveLength(0);
    expect(next.answers).toHaveLength(1);
  });

  it("feedback correct : aucun indice, aucune solution", () => {
    const check = buildExaminerCheck(chapter.id, 1)!;
    const session = startExaminerSession(check);
    const picked = correctPicked(chapter.id, check, check.questions[0]!.id);
    const { feedback } = answerCurrent(session, picked);
    expect(feedback.correct).toBe(true);
    expect(feedback.methodHint).toBeNull();
  });

  it("feedback faux : indice de méthode seulement, jamais la solution", () => {
    for (const entry of CHAPTERS) {
      const check = buildExaminerCheck(entry.id, 1);
      if (!check) continue;
      let session = startExaminerSession(check);
      for (const question of check.questions) {
        const source = entry.quiz.find((q) => q.id === question.id)!;
        const good = correctPicked(entry.id, check, question.id);
        const wrong = (good + 1) % question.choices.length;
        const step = answerCurrent(session, wrong);
        session = step.session;
        expect(step.feedback.correct).toBe(false);
        const hint = step.feedback.methodHint!;
        expect(hint).toBeTruthy();
        // Jamais l'explication, jamais une formule de solution livrée.
        expect(hint).not.toContain(source.explanation);
        expect(containsDirectAnswer(hint)).toBe(false);
        // L'indice ne désigne pas le bon choix.
        const goodText = source.choices[source.answer]!;
        if (goodText.length > 3) expect(hint).not.toContain(goodText);
      }
    }
  });

  it("sans réponse = faux, avec indice de méthode", () => {
    const session = startExaminerSession(buildExaminerCheck(chapter.id, 1)!);
    const { feedback } = answerCurrent(session, null);
    expect(feedback.correct).toBe(false);
    expect(feedback.methodHint).toBeTruthy();
  });
});

describe("notation et verdicts", () => {
  it("note juste malgré le mélange des choix", () => {
    const check = buildExaminerCheck(chapter.id, 4)!;
    const allRight = check.questions.map((q) => correctPicked(chapter.id, check, q.id));
    const result = gradeExaminerCheck(check, allRight);
    expect(result.correct).toBe(check.questions.length);
    expect(result.correctness).toEqual(check.questions.map(() => true));
    const blanks = gradeExaminerCheck(check, check.questions.map(() => null));
    expect(blanks.correct).toBe(0);
    expect(blanks.items.every((item) => item.picked === null && !item.correct)).toBe(true);
  });

  it("finishExaminerSession compte les non-répondues comme fausses", () => {
    const check = buildExaminerCheck(chapter.id, 1)!;
    let session = startExaminerSession(check);
    session = answerCurrent(session, correctPicked(chapter.id, check, check.questions[0]!.id)).session;
    const result = finishExaminerSession(session);
    expect(result.total).toBe(check.questions.length);
    expect(result.correct).toBe(1);
    expect(result.items[1]!.picked).toBeNull();
  });

  it("seuils de verdict : 0,8 + 3 réponses = maîtrisé, 0,5 = en progrès", () => {
    expect(verdictFor(0.8, 3)).toBe("mastered");
    expect(verdictFor(1, 5)).toBe("mastered");
    expect(verdictFor(0.8, 2)).toBe("progressing");
    expect(verdictFor(0.79, 5)).toBe("progressing");
    expect(verdictFor(0.5, 4)).toBe("progressing");
    expect(verdictFor(0.49, 4)).toBe("retry");
    expect(verdictFor(0, 0)).toBe("retry");
  });

  it("recordExaminerSession accumule les preuves et produit le verdict du chapitre", () => {
    const check = buildExaminerCheck(chapter.id, 1)!;
    const allRight = gradeExaminerCheck(check, check.questions.map((q) => correctPicked(chapter.id, check, q.id)));
    const first = recordExaminerSession({}, allRight, 1000);
    expect(first.verdict.verdict).toBe("mastered");
    expect(first.verdict.recommendation).toBe("next-chapter");
    expect(first.verdict.evidence.sessions).toBe(1);
    expect(first.verdict.evidence.answered).toBe(check.questions.length);
    expect(first.verdict.score).toEqual({ correct: check.questions.length, total: check.questions.length });

    const allWrong = gradeExaminerCheck(check, check.questions.map(() => null));
    const second = recordExaminerSession(first.state, allWrong, 2000);
    expect(second.verdict.evidence.sessions).toBe(2);
    expect(second.verdict.evidence.answered).toBe(check.questions.length * 2);
    expect(second.verdict.verdict).not.toBe("mastered");
    // Immutabilité : l'état d'origine n'a pas bougé.
    expect(first.state[chapter.id]!.sessions).toBe(1);
  });

  it("chapitre jamais examiné : unchecked, recommandation réexaminer", () => {
    const verdict = chapterVerdict({}, chapter.id);
    expect(verdict.verdict).toBe("unchecked");
    expect(verdict.mastery).toBe(0);
    expect(verdict.recommendation).toBe("re-examine");
  });

  it("échec répété : retry, recommandation revoir avec le tuteur", () => {
    const check = buildExaminerCheck(chapter.id, 1)!;
    const allWrong = gradeExaminerCheck(check, check.questions.map(() => null));
    const { verdict } = recordExaminerSession({}, allWrong, 1000);
    expect(verdict.verdict).toBe("retry");
    expect(verdict.recommendation).toBe("review-with-tutor");
  });
});

describe("navigation et résumé", () => {
  it("nextChapterAfter suit la matière par numéro croissant", () => {
    const maths = CHAPTERS.filter((entry) => entry.subjectId === "maths").sort((a, b) => a.number - b.number);
    expect(nextChapterAfter(maths[0]!.id)!.id).toBe(maths[1]!.id);
    expect(nextChapterAfter(maths[maths.length - 1]!.id)).toBeNull();
    expect(nextChapterAfter("inconnu")).toBeNull();
  });

  it("examinerSummary compte les 66 chapitres", () => {
    const check = buildExaminerCheck(chapter.id, 1)!;
    const allRight = gradeExaminerCheck(check, check.questions.map((q) => correctPicked(chapter.id, check, q.id)));
    const state: ExaminerState = recordExaminerSession({}, allRight, 1000).state;
    const summary = examinerSummary(state);
    expect(summary.total).toBe(CHAPTERS.length);
    expect(summary.mastered).toBe(1);
    expect(summary.unchecked).toBe(CHAPTERS.length - 1);
    expect(summary.mastered + summary.progressing + summary.retry + summary.unchecked).toBe(summary.total);
  });
});
