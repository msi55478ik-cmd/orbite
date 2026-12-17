import { A2UI_CATALOG_ID, validateSurface, type A2UISurface } from "./a2ui";
import { CHAPTERS, type Chapter } from "./programme";

/** The chapters the tutor cycles through, in programme order. */
export const LESSON_CARD_CHAPTER_IDS = ["maths-l01", "maths-l03", "maths-l08"] as const;

export const LESSON_CARD_COUNT = LESSON_CARD_CHAPTER_IDS.length;

export interface LessonCardLabels {
  check: string;
  next: string;
  close: string;
  points: string;
  verify: string;
  /** Template with {subject} and {number}, e.g. "{subject} · Lesson {number}". */
  kicker: string;
}

export function lessonCardChapter(index: number): Chapter {
  const id = LESSON_CARD_CHAPTER_IDS[index % LESSON_CARD_CHAPTER_IDS.length]!;
  const chapter = CHAPTERS.find((candidate) => candidate.id === id);
  if (!chapter || chapter.quiz.length === 0) throw new Error(`lesson card chapter missing: ${id}`);
  return chapter;
}

/** The lesson-card chapter for a chapter id, if the tutor has a card for it. */
export function lessonCardChapterById(id: string): Chapter | undefined {
  if (!(LESSON_CARD_CHAPTER_IDS as readonly string[]).includes(id)) return undefined;
  const chapter = CHAPTERS.find((candidate) => candidate.id === id);
  return chapter && chapter.quiz.length > 0 ? chapter : undefined;
}

/** A chapter as an A2UI surface: kicker, title, summary, key-points card,
 * first formula, self-check (the chapter's first quiz question), feedback. */
export function buildLessonCardSurface(index: number, labels: LessonCardLabels, subjectLabel: string): { surface: A2UISurface; chapter: Chapter } {
  return buildLessonCardSurfaceForChapter(lessonCardChapter(index), labels, subjectLabel);
}

/** The same card for a chapter picked directly (the current exercise's). */
export function buildLessonCardSurfaceForChapter(chapter: Chapter, labels: LessonCardLabels, subjectLabel: string): { surface: A2UISurface; chapter: Chapter } {
  const quiz = chapter.quiz[0]!;
  const pointIds = chapter.keyPoints.slice(0, 3).map((_, i) => `point-${i}`);
  const components: A2UISurface["components"] = [
    { id: "root", type: "Column", children: ["kicker", "title", "summary", "points", ...(chapter.formulas?.length ? ["formula"] : []), "divider", "verify-title", "question", "picker", "feedback", "actions"] },
    { id: "kicker", type: "Text", text: labels.kicker.replace("{subject}", subjectLabel).replace("{number}", String(chapter.number)), role: "hint" },
    { id: "title", type: "Text", text: chapter.title, role: "title" },
    { id: "summary", type: "Text", text: chapter.summary, role: "body" },
    { id: "points", type: "Card", children: ["points-title", ...pointIds] },
    { id: "points-title", type: "Text", text: labels.points, role: "body" },
    ...chapter.keyPoints.slice(0, 3).map((point, i) => ({ id: `point-${i}`, type: "Text" as const, text: `• ${point}`, role: "body" as const })),
    ...(chapter.formulas?.length ? [{ id: "formula", type: "Text" as const, text: chapter.formulas[0]!, role: "body" as const }] : []),
    { id: "divider", type: "Divider" },
    { id: "verify-title", type: "Text", text: labels.verify, role: "title" },
    { id: "question", type: "Text", text: quiz.question, role: "body" },
    { id: "picker", type: "ChoicePicker", path: "check", options: quiz.choices.map((choice, i) => ({ value: String(i), label: choice })) },
    { id: "feedback", type: "Text", text: "", bind: "feedback", role: "body" },
    { id: "actions", type: "Row", children: ["check-btn", "next-btn", "close-btn"] },
    { id: "check-btn", type: "Button", label: labels.check, action: "check", variant: "primary" },
    { id: "next-btn", type: "Button", label: labels.next, action: "next" },
    { id: "close-btn", type: "Button", label: labels.close, action: "close" },
  ];
  const surface: A2UISurface = {
    surfaceId: `study-lesson-${chapter.id}`,
    catalogId: A2UI_CATALOG_ID,
    components,
    dataModel: { check: "", feedback: "" },
  };
  const problems = validateSurface(surface);
  if (problems.length > 0) throw new Error(`invalid lesson card surface: ${problems.join("; ")}`);
  return { surface, chapter };
}

/** The self-check answer is the chapter's own quiz answer: the picked option
 * index must equal it. */
export function gradeLessonCheck(picked: string, chapter: Chapter): boolean {
  return picked !== "" && picked === String(chapter.quiz[0]!.answer);
}
