import { describe, expect, it } from "vitest";
import { validateSurface } from "./a2ui";
import {
  buildLessonCardSurface, buildLessonCardSurfaceForChapter, gradeLessonCheck, lessonCardChapter, lessonCardChapterById, LESSON_CARD_COUNT,
  type LessonCardLabels,
} from "./generative";

const LABELS: LessonCardLabels = {
  check: "Check", next: "Next", close: "Close",
  points: "Key points", verify: "Check yourself",
  kicker: "{subject} · Lesson {number}",
};

describe("lesson cards (generative UI, A2UI data)", () => {
  it("cycles through three programme chapters, each with a vetted self-check", () => {
    expect(LESSON_CARD_COUNT).toBe(3);
    const ids = [0, 1, 2].map((index) => buildLessonCardSurface(index, LABELS, "Maths").chapter.id);
    expect(ids).toEqual(["maths-l01", "maths-l03", "maths-l08"]);
    expect(buildLessonCardSurface(3, LABELS, "Maths").chapter.id).toBe("maths-l01");
    for (const index of [0, 1, 2]) {
      const { chapter } = buildLessonCardSurface(index, LABELS, "Maths");
      expect(chapter.quiz[0]!.choices[chapter.quiz[0]!.answer]).toBeDefined();
    }
    // The three self-check answers, recomputed rather than trusted:
    // lim(x→+∞) (3x² + 2x) / (x² − 1) → 3/1 = 3
    expect(3 / 1).toBe(3);
    // (x³ − 2x)′ = 3x² − 2, so f′(2) = 3×4 − 2 = 10
    expect(3 * 2 * 2 - 2).toBe(10);
    // u_0 = 3, r = 4 → u_5 = 3 + 5 × 4 = 23
    expect(3 + 5 * 4).toBe(23);
    expect(lessonCardChapter(0).quiz[0]!.choices[lessonCardChapter(0).quiz[0]!.answer]).toBe("3");
    expect(lessonCardChapter(1).quiz[0]!.choices[lessonCardChapter(1).quiz[0]!.answer]).toBe("3x² − 2");
    expect(lessonCardChapter(2).quiz[0]!.choices[lessonCardChapter(2).quiz[0]!.answer]).toBe("23");
  });

  it("emits a valid surface built only from catalogue primitives", () => {
    for (let index = 0; index < LESSON_CARD_COUNT; index++) {
      const { surface, chapter } = buildLessonCardSurface(index, LABELS, "Maths");
      expect(validateSurface(surface)).toEqual([]);
      expect(surface.surfaceId).toBe(`study-lesson-${chapter.id}`);
      expect(surface.catalogId).toContain("a2ui.org");
      const types = surface.components.map((component) => component.type);
      expect(types).toContain("Card");
      expect(types).toContain("ChoicePicker");
      expect(types).toContain("Divider");
      expect(surface.components.filter((component) => component.type === "Button")).toHaveLength(3);
      expect(surface.components.filter((component) => component.type === "Text" && component.role === "title")).toHaveLength(2);
    }
  });

  it("shows the chapter content, not a generic shell", () => {
    const { surface } = buildLessonCardSurface(1, LABELS, "Maths");
    const texts = surface.components.filter((component) => component.type === "Text").map((component) => (component as { text: string }).text);
    expect(texts).toContain("Dérivabilité");
    expect(texts).toContain("Maths · Lesson 3");
    expect(texts.some((text) => text.startsWith("• "))).toBe(true);
    expect(texts).toContain("f′(a) = lim(h→0) [f(a+h) − f(a)] / h");
    expect(texts).toContain("Que vaut la dérivée de f(x) = x³ − 2x ?");
    const picker = surface.components.find((component) => component.type === "ChoicePicker")!;
    expect((picker as { options: { value: string; label: string }[] }).options).toHaveLength(4);
  });

  it("grades the self-check against the chapter's own answer", () => {
    const chapter = lessonCardChapter(1);
    expect(gradeLessonCheck("0", chapter)).toBe(true);
    expect(gradeLessonCheck("1", chapter)).toBe(false);
    expect(gradeLessonCheck("", chapter)).toBe(false);
  });

  it("opens the exercise's own chapter, not the rotating one", () => {
    // t-deriv's skill is maths-l03 (Dérivabilité); the rotating card starts on maths-l01 (Limites et continuité).
    const chapter = lessonCardChapterById("maths-l03");
    expect(chapter?.title).toBe("Dérivabilité");
    const { surface } = buildLessonCardSurfaceForChapter(chapter!, LABELS, "Maths");
    expect(validateSurface(surface)).toEqual([]);
    const texts = surface.components.filter((component) => component.type === "Text").map((component) => (component as { text: string }).text);
    expect(texts).toContain("Dérivabilité");
    expect(texts).not.toContain("Limites et continuité");
    expect(lessonCardChapterById("maths-l08")?.title).toBe("Suites numériques");
    expect(lessonCardChapterById("pc-03")).toBeUndefined();
    expect(lessonCardChapterById("nope")).toBeUndefined();
  });
});
