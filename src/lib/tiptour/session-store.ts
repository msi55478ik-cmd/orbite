import { useSyncExternalStore } from "react";

interface TipTourSessionState {
  open: boolean;
  agentName: string;
}

let state: TipTourSessionState = { open: false, agentName: "" };
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function openTipTour(agentName: string): void {
  state = { open: true, agentName };
  emit();
}

export function closeTipTour(): void {
  state = { ...state, open: false };
  emit();
}

export function useTipTourSession(): TipTourSessionState {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
