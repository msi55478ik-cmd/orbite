// Knowledge graph of the Terminale D programme (audit §9.3(b), Phase 2).
// Nodes are the 66 chapters of `programme.ts`; an edge A → B means "B
// requires A". The rule is declared, not validated: a chapter requires
// the previous chapter of the same subject, in programme order (DPFC
// lessons are numbered sequentially). No cross-subject edge is claimed,
// and no teacher validation is claimed — the validated competency map
// is blocked on Sam. Mastery comes from the Student Model (BKT).
import { CHAPTERS, SUBJECTS, chaptersOf, type Chapter } from "./programme";
import { BKT_LOW, BKT_MASTERED } from "./bkt";
import { skillMasteryAt, type StudentModel } from "./student-model";

export interface KnowledgeNode {
  chapter: Chapter;
  prerequisites: string[];
  dependents: string[];
}

export interface KnowledgeGraph {
  nodes: KnowledgeNode[];
  /** Directed edges prerequisite → chapter. */
  edges: { from: string; to: string }[];
}

export function buildKnowledgeGraph(): KnowledgeGraph {
  const nodes: KnowledgeNode[] = [];
  const edges: { from: string; to: string }[] = [];
  for (const subject of SUBJECTS) {
    const chapters = chaptersOf(subject.id);
    for (let index = 0; index < chapters.length; index += 1) {
      const chapter = chapters[index]!;
      const previous = index > 0 ? chapters[index - 1]! : null;
      nodes.push({
        chapter,
        prerequisites: previous ? [previous.id] : [],
        dependents: index + 1 < chapters.length ? [chapters[index + 1]!.id] : [],
      });
      if (previous) edges.push({ from: previous.id, to: chapter.id });
    }
  }
  return { nodes, edges };
}

export function graphStats(graph: KnowledgeGraph): { chapters: number; subjects: number; edges: number } {
  return { chapters: graph.nodes.length, subjects: SUBJECTS.length, edges: graph.edges.length };
}

export function prerequisitesOf(graph: KnowledgeGraph, chapterId: string): Chapter[] {
  const node = graph.nodes.find((candidate) => candidate.chapter.id === chapterId);
  if (!node) return [];
  return node.prerequisites.map((id) => CHAPTERS.find((chapter) => chapter.id === id)!);
}

export function dependentsOf(graph: KnowledgeGraph, chapterId: string): Chapter[] {
  const node = graph.nodes.find((candidate) => candidate.chapter.id === chapterId);
  if (!node) return [];
  return node.dependents.map((id) => CHAPTERS.find((chapter) => chapter.id === id)!);
}

/** All ancestors of a chapter (its prerequisite, its prerequisite's
 * prerequisite, …) — the chain is linear, one prerequisite per chapter. */
export function ancestorsOf(graph: KnowledgeGraph, chapterId: string): Chapter[] {
  const ancestors: Chapter[] = [];
  let current = graph.nodes.find((node) => node.chapter.id === chapterId);
  while (current && current.prerequisites.length > 0) {
    const previous = CHAPTERS.find((chapter) => chapter.id === current!.prerequisites[0])!;
    ancestors.push(previous);
    current = graph.nodes.find((node) => node.chapter.id === previous.id);
  }
  return ancestors;
}

/** Next chapters to learn: unmastered chapters whose TRANSITIVE
 * prerequisites are all at least low-mastery, weakest first. Direct
 * prerequisites alone are not enough: suggesting Primitives while
 * Limites sits at 11 % skips the weak root the chain actually rests on.
 * Roots (no prerequisites) qualify from the start, so an empty model
 * still suggests a first step. */
export function nextToLearn(
  graph: KnowledgeGraph,
  model: StudentModel,
  limit = 3,
  subjectId?: string,
): { chapter: Chapter; mastery: number }[] {
  const masteryOf = (chapterId: string): number => {
    const record = model.skills[chapterId];
    return record ? skillMasteryAt(record) : 0.1;
  };
  return graph.nodes
    .filter((node) => subjectId === undefined || node.chapter.subjectId === subjectId)
    .filter((node) => masteryOf(node.chapter.id) < BKT_MASTERED)
    .filter((node) => ancestorsOf(graph, node.chapter.id).every((ancestor) => masteryOf(ancestor.id) >= BKT_LOW))
    .map((node) => ({ chapter: node.chapter, mastery: masteryOf(node.chapter.id) }))
    .sort((a, b) => a.mastery - b.mastery || a.chapter.number - b.chapter.number)
    .slice(0, limit);
}
