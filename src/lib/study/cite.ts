// Cited retrieval (audit §9.2 SKG; DeepTutor
// `core/deeptutor/book/blocks/_rag_helpers.py`, `optional_rag_lookup`,
// Apache 2.0, HKUDS/DeepTutor v1.7.5). DeepTutor looks up local
// exploration chunks first (free, deterministic) and only then a live
// RAG call, swallowing failures because RAG is "nice to have". Offline
// there is no live call, so the local index IS the retrieval: keyword
// chunks over the locked programme chapters, anchors capped at 4 (the
// local limit in `_rag_helpers.py`), best-effort. Retrieval never
// creates content — it only names the chapter a statement already
// comes from. Port from the algorithm, zero lines copied.
import { CHAPTERS, type Chapter } from "./programme";
import { skillForExerciseId } from "./student-model";

export interface SourceAnchor {
  kind: "kb";
  chapterId: string;
  title: string;
  snippet: string;
}

const STOPWORDS = new Set([
  "les", "des", "une", "dans", "pour", "avec", "sur", "qui", "que", "est",
  "une", "son", "ses", "aux", "par", "plus", "the", "and", "for", "with",
  "soit", "calcule", "vaut", "alors", "donc", "peut", "être",
]);

export function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-zàâäéèêëîïôöùûüç0-9]+/u)
    .filter((token) => token.length >= 3 && !STOPWORDS.has(token));
}

function chapterText(chapter: Chapter): { title: string; formulas: string; points: string; summary: string; lesson: string } {
  return {
    title: chapter.title,
    formulas: (chapter.formulas ?? []).join(" "),
    points: chapter.keyPoints.join(" "),
    summary: chapter.summary,
    lesson: chapter.lesson,
  };
}

function scoreChapter(chapter: Chapter, tokens: readonly string[]): number {
  const text = chapterText(chapter);
  const lower = {
    title: text.title.toLowerCase(),
    formulas: text.formulas.toLowerCase(),
    points: text.points.toLowerCase(),
    summary: text.summary.toLowerCase(),
    lesson: text.lesson.toLowerCase(),
  };
  let score = 0;
  for (const token of tokens) {
    if (lower.title.includes(token)) score += 3;
    if (lower.formulas.includes(token)) score += 2;
    if (lower.points.includes(token)) score += 2;
    if (lower.summary.includes(token)) score += 1;
    if (lower.lesson.includes(token)) score += 1;
  }
  return score;
}

function snippetFor(chapter: Chapter, tokens: readonly string[]): string {
  const hit = (text: string): boolean => {
    const lower = text.toLowerCase();
    return tokens.some((token) => lower.includes(token));
  };
  for (const point of chapter.keyPoints) if (hit(point)) return point;
  for (const formula of chapter.formulas ?? []) if (hit(formula)) return formula;
  const firstSentence = chapter.summary.split(/(?<=[.!?])\s/)[0] ?? chapter.summary;
  return firstSentence;
}

/** Best-effort cited retrieval over the locked programme, most
 * relevant first, at most `limit` anchors (4, like DeepTutor's local
 * path). An empty or unmatched query returns no anchors. */
export function retrieveCitations(query: string, limit = 4): SourceAnchor[] {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return [];
  return CHAPTERS.map((chapter) => ({ chapter, score: scoreChapter(chapter, tokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.chapter.number - b.chapter.number)
    .slice(0, limit)
    .map(({ chapter }) => ({
      kind: "kb" as const,
      chapterId: chapter.id,
      title: chapter.title,
      snippet: snippetFor(chapter, tokens),
    }));
}

/** The citation for one tutor exercise: its own chapter first (the
 * exercise is drawn from it), then related chapters from retrieval. */
export function citeForExercise(exerciseId: string, statement: string): SourceAnchor[] {
  const skillId = skillForExerciseId(exerciseId);
  const primary = CHAPTERS.find((chapter) => chapter.id === skillId);
  const anchors: SourceAnchor[] = primary
    ? [{ kind: "kb", chapterId: primary.id, title: primary.title, snippet: snippetFor(primary, tokenizeQuery(statement)) }]
    : [];
  for (const anchor of retrieveCitations(statement, 4)) {
    if (anchor.chapterId !== skillId && anchors.length < 4) anchors.push(anchor);
  }
  return anchors;
}
