/** The editable plan checklist for one thread: the steps the person set before the team runs, kept as plain JSON so a
 * paused turn resumes from the same list. */
import { useMemo, useSyncExternalStore } from "react";

export interface TeamPlanStep {
  id: string;
  text: string;
  done: boolean;
}

export interface TeamPlan {
  version: 1;
  steps: TeamPlanStep[];
}

export const TEAM_PLAN_STORAGE_PREFIX = "omb-team-plan:v1:";

export function teamPlanKey(threadId: string): string {
  return `${TEAM_PLAN_STORAGE_PREFIX}${threadId}`;
}

export function emptyPlan(): TeamPlan {
  return { version: 1, steps: [] };
}

function newStepId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `step-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

/** Unknown stored JSON becomes a plan only when its shape holds; anything else is dropped, never thrown. */
export function parsePlan(value: unknown): TeamPlan | null {
  if (!value || typeof value !== "object" || (value as TeamPlan).version !== 1 || !Array.isArray((value as TeamPlan).steps)) return null;
  const steps: TeamPlanStep[] = [];
  for (const entry of (value as TeamPlan).steps) {
    if (!entry || typeof entry !== "object" || typeof entry.id !== "string" || typeof entry.text !== "string" || typeof entry.done !== "boolean") continue;
    if (entry.text.trim().length === 0) continue;
    steps.push({ id: entry.id, text: entry.text, done: entry.done });
  }
  return { version: 1, steps };
}

type PlanStorage = Pick<Storage, "getItem" | "setItem">;

export function loadPlan(storage: PlanStorage | undefined, threadId: string): TeamPlan {
  if (!storage || !threadId) return emptyPlan();
  try {
    const raw = storage.getItem(teamPlanKey(threadId));
    if (!raw) return emptyPlan();
    return parsePlan(JSON.parse(raw) as unknown) ?? emptyPlan();
  } catch {
    return emptyPlan();
  }
}

export function savePlan(storage: PlanStorage | undefined, threadId: string, plan: TeamPlan): void {
  if (!storage || !threadId) return;
  try {
    storage.setItem(teamPlanKey(threadId), JSON.stringify(plan));
    notifyTeamPlanChanged();
  } catch {
    // A full or unavailable store leaves the in-memory plan alone.
  }
}

/** Every save bumps one counter, so any view of a plan's progress re-reads the same store instead of its own copy. */
let planVersion = 0;
const planListeners = new Set<() => void>();

export function notifyTeamPlanChanged(): void {
  planVersion += 1;
  for (const listener of planListeners) listener();
}

function subscribeTeamPlanChanged(listener: () => void): () => void {
  planListeners.add(listener);
  return () => {
    planListeners.delete(listener);
  };
}

/** A thread's plan progress, live: re-read whenever any plan is saved, so a progress bar never shows a stale count. */
export function useTeamPlanProgress(threadId: string): { done: number; total: number } {
  const version = useSyncExternalStore(subscribeTeamPlanChanged, () => planVersion);
  return useMemo(() => {
    const storage = typeof window === "undefined" ? undefined : window.localStorage;
    return planProgress(loadPlan(storage, threadId));
  }, [threadId, version]);
}

export function addStep(plan: TeamPlan, text: string): TeamPlan {
  const trimmed = text.trim();
  if (!trimmed) return plan;
  return { version: 1, steps: [...plan.steps, { id: newStepId(), text: trimmed, done: false }] };
}

export function renameStep(plan: TeamPlan, id: string, text: string): TeamPlan {
  const trimmed = text.trim();
  if (!trimmed) return plan;
  return { version: 1, steps: plan.steps.map((step) => (step.id === id ? { ...step, text: trimmed } : step)) };
}

export function moveStep(plan: TeamPlan, id: string, direction: -1 | 1): TeamPlan {
  const index = plan.steps.findIndex((step) => step.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= plan.steps.length) return plan;
  const steps = [...plan.steps];
  const [step] = steps.splice(index, 1);
  steps.splice(target, 0, step!);
  return { version: 1, steps };
}

export function removeStep(plan: TeamPlan, id: string): TeamPlan {
  return { version: 1, steps: plan.steps.filter((step) => step.id !== id) };
}

export function insertStep(plan: TeamPlan, step: TeamPlanStep, index: number): TeamPlan {
  const steps = [...plan.steps];
  steps.splice(Math.max(0, Math.min(index, steps.length)), 0, step);
  return { version: 1, steps };
}

export function toggleStep(plan: TeamPlan, id: string): TeamPlan {
  return { version: 1, steps: plan.steps.map((step) => (step.id === id ? { ...step, done: !step.done } : step)) };
}

export function planProgress(plan: TeamPlan): { done: number; total: number } {
  return { done: plan.steps.filter((step) => step.done).length, total: plan.steps.length };
}

export type TeamPlanStepState = "done" | "current" | "upcoming";

/** Where a step stands while the list runs: done steps stay done, the first open step is the one in progress while the
 * team works on this thread, the rest wait behind it. */
export function stepState(plan: TeamPlan, index: number, active: boolean): TeamPlanStepState {
  const step = plan.steps[index];
  if (!step) return "upcoming";
  if (step.done) return "done";
  const firstOpen = plan.steps.findIndex((entry) => !entry.done);
  if (index === firstOpen) return active ? "current" : "upcoming";
  return "upcoming";
}
