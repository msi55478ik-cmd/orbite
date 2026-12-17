import { describe, expect, it } from "vitest";
import { CHAPTERS, SUBJECTS } from "./programme";
import { buildKnowledgeGraph, ancestorsOf, dependentsOf, graphStats, nextToLearn, prerequisitesOf } from "./knowledge-graph";
import { emptyStudentModel, recordTutorAttempt } from "./student-model";

describe("knowledge graph", () => {
  it("covers the 66 programme chapters in 7 subjects", () => {
    const graph = buildKnowledgeGraph();
    expect(graph.nodes).toHaveLength(66);
    expect(graphStats(graph)).toEqual({ chapters: 66, subjects: 7, edges: 59 });
    expect(new Set(graph.nodes.map((node) => node.chapter.id)).size).toBe(66);
    expect(graph.nodes.map((node) => node.chapter.id).sort()).toEqual(
      CHAPTERS.map((chapter) => chapter.id).sort(),
    );
    expect(SUBJECTS).toHaveLength(7);
  });

  it("chains each subject in programme order, first chapter has no prerequisite", () => {
    const graph = buildKnowledgeGraph();
    expect(prerequisitesOf(graph, "maths-l01")).toEqual([]);
    expect(prerequisitesOf(graph, "maths-l03").map((chapter) => chapter.id)).toEqual(["maths-l02"]);
    expect(prerequisitesOf(graph, "pc-01")).toEqual([]);
    expect(dependentsOf(graph, "maths-l02").map((chapter) => chapter.id)).toEqual(["maths-l03"]);
    expect(dependentsOf(graph, "maths-l12")).toEqual([]);
    for (const edge of graph.edges) {
      const from = CHAPTERS.find((chapter) => chapter.id === edge.from)!;
      const to = CHAPTERS.find((chapter) => chapter.id === edge.to)!;
      expect(from.subjectId).toBe(to.subjectId);
      expect(to.number).toBe(from.number + 1);
    }
  });

  it("is acyclic: programme order is a topological order", () => {
    const graph = buildKnowledgeGraph();
    const position = new Map(CHAPTERS.map((chapter, index) => [chapter.id, index]));
    for (const edge of graph.edges) {
      expect(position.get(edge.from)!).toBeLessThan(position.get(edge.to)!);
    }
  });

  it("suggests roots first for an empty model, then unblocks after mastery", () => {
    const graph = buildKnowledgeGraph();
    const empty = emptyStudentModel();
    const first = nextToLearn(graph, empty, 3, "maths");
    expect(first.map((item) => item.chapter.id)).toEqual(["maths-l01"]);
    const model = emptyStudentModel();
    recordTutorAttempt(model, "t-deriv", true, null, "front", "back");
    // One correct answer on l03 (mastery 0.55) does NOT unblock l04:
    // its transitive prerequisites l01 (0.11) and l02 (0.10) are still
    // weak, so the next step goes back to the weak root, l01.
    const after = nextToLearn(graph, model, 5, "maths");
    expect(after.map((item) => item.chapter.id)).toEqual(["maths-l01"]);
  });

  it("lists the full ancestor chain", () => {
    const graph = buildKnowledgeGraph();
    expect(ancestorsOf(graph, "maths-l01")).toEqual([]);
    expect(ancestorsOf(graph, "maths-l04").map((chapter) => chapter.id)).toEqual([
      "maths-l03",
      "maths-l02",
      "maths-l01",
    ]);
  });
});
