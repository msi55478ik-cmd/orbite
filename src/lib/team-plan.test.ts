import { describe, expect, it } from "vitest";

import {
  addStep,
  emptyPlan,
  insertStep,
  loadPlan,
  moveStep,
  parsePlan,
  planProgress,
  removeStep,
  renameStep,
  savePlan,
  stepState,
  teamPlanKey,
  toggleStep,
} from "./team-plan";

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = { ...initial };
  return {
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => { data[key] = value; },
    removeItem: (key: string) => { delete data[key]; },
    clear: () => { for (const key of Object.keys(data)) delete data[key]; },
    key: (index: number) => Object.keys(data)[index] ?? null,
    get length() { return Object.keys(data).length; },
  };
}

describe("team plan", () => {
  it("adds, renames, moves, toggles and removes steps in order", () => {
    let plan = emptyPlan();
    plan = addStep(plan, "  Ask for the GitHub username  ");
    plan = addStep(plan, "Connect the repo");
    plan = addStep(plan, "Summarize the setup");
    expect(plan.steps.map((step) => step.text)).toEqual(["Ask for the GitHub username", "Connect the repo", "Summarize the setup"]);
    expect(addStep(plan, "   ")).toBe(plan);

    const second = plan.steps[1]!;
    plan = renameStep(plan, second.id, "Connect the project repo");
    expect(plan.steps[1]!.text).toBe("Connect the project repo");
    expect(renameStep(plan, second.id, "  ")).toBe(plan);

    plan = moveStep(plan, second.id, 1);
    expect(plan.steps.map((step) => step.text)).toEqual(["Ask for the GitHub username", "Summarize the setup", "Connect the project repo"]);
    expect(moveStep(plan, plan.steps[2]!.id, 1)).toBe(plan);
    expect(moveStep(plan, plan.steps[0]!.id, -1)).toBe(plan);

    plan = toggleStep(plan, plan.steps[0]!.id);
    expect(planProgress(plan)).toEqual({ done: 1, total: 3 });
    expect(stepState(plan, 0, true)).toBe("done");
    expect(stepState(plan, 1, true)).toBe("current");
    expect(stepState(plan, 2, true)).toBe("upcoming");
    expect(stepState(plan, 1, false)).toBe("upcoming");

    plan = removeStep(plan, plan.steps[0]!.id);
    expect(plan.steps).toHaveLength(2);
  });

  it("puts a removed step back where it was", () => {
    const plan = addStep(addStep(addStep(emptyPlan(), "One"), "Two"), "Three");
    const removed = plan.steps[1]!;
    const cut = removeStep(plan, removed.id);
    expect(insertStep(cut, removed, 1).steps.map((step) => step.text)).toEqual(["One", "Two", "Three"]);
    expect(insertStep(cut, removed, 99).steps.map((step) => step.text)).toEqual(["One", "Three", "Two"]);
  });

  it("round-trips through storage and drops malformed stored JSON", () => {
    const storage = memoryStorage();
    const plan = addStep(addStep(emptyPlan(), "One"), "Two");
    savePlan(storage, "thread-1", plan);
    expect(storage.getItem(teamPlanKey("thread-1"))).toContain("\"version\":1");
    expect(loadPlan(storage, "thread-1")).toEqual(plan);
    expect(loadPlan(storage, "thread-2")).toEqual(emptyPlan());

    storage.setItem(teamPlanKey("thread-1"), "{\"version\":2,\"steps\":[]}");
    expect(loadPlan(storage, "thread-1")).toEqual(emptyPlan());
    storage.setItem(teamPlanKey("thread-1"), "not json");
    expect(loadPlan(storage, "thread-1")).toEqual(emptyPlan());
    expect(parsePlan({ version: 1, steps: [{ id: "a", text: "  ", done: false }, { id: "b", text: "Keep", done: true }] })?.steps)
      .toEqual([{ id: "b", text: "Keep", done: true }]);
  });
});
