// Offline lesson export (DeepTutor export.py + OpenMAIC standalone HTML).
import { describe, expect, it } from "vitest";

import { buildLessonHtml } from "./lesson-export";
import { CHAPTERS } from "./programme";

const LABELS = {
  points: "À retenir",
  formulas: "Formules",
  lesson: "Leçon",
  verify: "Vérifie-toi",
  answer: "Réponse",
  sources: "Sources",
  kicker: "{subject} · Leçon {number}",
};

describe("buildLessonHtml", () => {
  it("renders one self-contained document with the card's blocks and a Sources section", () => {
    const chapter = CHAPTERS.find((candidate) => candidate.id === "maths-l03")!;
    const html = buildLessonHtml(chapter, LABELS, "Mathématiques");
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain(`<title>${chapter.title}</title>`);
    expect(html).toContain("Mathématiques · Leçon 3");
    expect(html).toContain("À retenir");
    expect(html).toContain("Vérifie-toi");
    expect(html).toContain("Sources : Programme Terminale D");
    expect(html).toContain(chapter.id);
    expect(html).not.toContain("<script");
    expect(html).not.toContain("http://");
    expect(html).not.toContain("https://");
  });
  it("escapes chapter text instead of injecting it", () => {
    const chapter = { ...CHAPTERS.find((candidate) => candidate.id === "maths-l03")!, summary: 'A <b> & "C"' };
    const html = buildLessonHtml(chapter, LABELS, "Maths");
    expect(html).toContain("A &lt;b&gt; &amp; &quot;C&quot;");
    expect(html).not.toContain("A <b>");
  });
  it("includes the self-check with its answer and explanation", () => {
    const chapter = CHAPTERS.find((candidate) => candidate.id === "maths-l03")!;
    const quiz = chapter.quiz[0]!;
    const html = buildLessonHtml(chapter, LABELS, "Maths");
    expect(html).toContain(quiz.question);
    expect(html).toContain(quiz.choices[quiz.answer]!);
    expect(html).toContain(quiz.explanation);
  });
});
