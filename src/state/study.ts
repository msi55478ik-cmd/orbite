import { useSyncExternalStore } from "react";

export type StudyTab = "tutor" | "quiz" | "review" | "graph" | "know";

export interface StudyPanelState { open: boolean; tab: StudyTab }

function store<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) { value = next; for (const listener of listeners) listener(); },
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}

const panel = store<StudyPanelState>({ open: false, tab: "tutor" });
export const useStudyPanel = (): StudyPanelState => useSyncExternalStore(panel.subscribe, panel.get, panel.get);
export const currentStudyPanel = panel.get;

export function openStudy(tab: StudyTab = "tutor"): void {
  panel.set({ open: true, tab });
}
export function closeStudy(): void {
  panel.set({ ...panel.get(), open: false });
}
export function setStudyTab(tab: StudyTab): void {
  panel.set({ ...panel.get(), tab });
}
