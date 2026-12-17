import { describe, expect, it } from "vitest";
import {
  applyA2UIMessage, buildCustomExerciseSurface, gradeNumeric, validateSurface,
  type A2UISurface, type CustomExerciseLabels,
} from "./a2ui";

const LABELS: CustomExerciseLabels = {
  title: "Custom exercise", answer: "Your answer", check: "Check", hint: "Hint", close: "Close",
};

describe("custom exercises (tutor-generated, A2UI)", () => {
  it("emits three deterministic exercises with answers verified by calculation", () => {
    const answers = [10, 8, 45];
    for (let index = 0; index < 3; index++) {
      const { exercise } = buildCustomExerciseSurface(index, LABELS);
      expect(exercise.answer).toBe(answers[index]);
    }
    // f(x) = x³ − 2x → f'(x) = 3x² − 2 → f'(2) = 12 − 2 = 10
    expect(3 * 2 * 2 - 2).toBe(10);
    // f(x) = x³ − 4x → f'(2) = 12 − 4 = 8
    expect(3 * 2 * 2 - 4).toBe(8);
    // u_0 = 5, r = 4 → u_10 = 5 + 10 × 4 = 45
    expect(5 + 10 * 4).toBe(45);
  });
  it("cycles through the exercises", () => {
    expect(buildCustomExerciseSurface(0, LABELS).exercise.id).toBe(buildCustomExerciseSurface(3, LABELS).exercise.id);
    expect(buildCustomExerciseSurface(0, LABELS).exercise.id).not.toBe(buildCustomExerciseSurface(1, LABELS).exercise.id);
  });
  it("emits a valid surface: known types, unique ids, data paths, known actions", () => {
    const { surface } = buildCustomExerciseSurface(0, LABELS);
    expect(validateSurface(surface)).toEqual([]);
    expect(surface.catalogId).toContain("a2ui.org");
    expect(surface.components.some((c) => c.type === "TextField")).toBe(true);
  });
  it("never states the answer in a hint", () => {
    for (let index = 0; index < 3; index++) {
      const { exercise } = buildCustomExerciseSurface(index, LABELS);
      for (const hint of exercise.hints) expect(hint).not.toContain(String(exercise.answer));
    }
  });
});

describe("validateSurface", () => {
  const valid: A2UISurface = {
    surfaceId: "s1", catalogId: "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json",
    components: [{ id: "root", type: "Column", children: ["t"] }, { id: "t", type: "Text", text: "Hi" }],
    dataModel: {},
  };
  it("accepts a valid surface", () => {
    expect(validateSurface(valid)).toEqual([]);
  });
  it("refuses an unknown component type, a duplicate id, a missing child and a missing data path", () => {
    const bad: A2UISurface = {
      ...valid,
      components: [
        { id: "root", type: "Column", children: ["ghost"] },
        { id: "root", type: "Text", text: "dup" },
        { id: "weird", type: "VideoPlayer" as never, text: "?" } as never,
        { id: "field", type: "TextField", label: "x", path: "missing" },
      ],
    };
    const problems = validateSurface(bad);
    expect(problems).toContain("unknown component type VideoPlayer");
    expect(problems).toContain("duplicate id root");
    expect(problems).toContain("missing child ghost");
    expect(problems).toContain("missing data path missing");
  });
  it("refuses an unknown action", () => {
    const bad: A2UISurface = { ...valid, components: [...valid.components, { id: "b", type: "Button", label: "Go", action: "launch-missiles" }] };
    expect(validateSurface(bad)).toContain("unknown action launch-missiles");
  });
});

describe("applyA2UIMessage", () => {
  it("creates, updates and deletes a surface in protocol order", () => {
    let state = applyA2UIMessage({ surface: null }, { createSurface: { surfaceId: "s1", catalogId: "c" } });
    expect(state.surface?.surfaceId).toBe("s1");
    const { surface } = buildCustomExerciseSurface(0, LABELS);
    state = applyA2UIMessage(state, { updateComponents: { surfaceId: "s1", components: surface.components } });
    expect(state.surface?.components).toHaveLength(surface.components.length);
    state = applyA2UIMessage(state, { updateDataModel: { surfaceId: "s1", path: "answer", value: "10" } });
    expect(state.surface?.dataModel.answer).toBe("10");
    state = applyA2UIMessage(state, { deleteSurface: { surfaceId: "s1" } });
    expect(state.surface).toBeNull();
  });
  it("ignores messages for another surface", () => {
    const state = applyA2UIMessage({ surface: null }, { createSurface: { surfaceId: "s1", catalogId: "c" } });
    const next = applyA2UIMessage(state, { updateDataModel: { surfaceId: "other", path: "answer", value: "10" } });
    expect(next.surface?.dataModel.answer).toBeUndefined();
  });
});

describe("gradeNumeric", () => {
  it("accepts the exact answer and comma decimals, refuses the wrong ones", () => {
    expect(gradeNumeric("10", 10)).toBe(true);
    expect(gradeNumeric("10,0", 10)).toBe(true);
    expect(gradeNumeric(" 10 ", 10)).toBe(true);
    expect(gradeNumeric("9", 10)).toBe(false);
    expect(gradeNumeric("dix", 10)).toBe(false);
    expect(gradeNumeric("", 10)).toBe(false);
  });
});
