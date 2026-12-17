import { useSyncExternalStore } from "react";

export type PointedContext =
  | { kind: "message"; threadId: string; messageId: string }
  | { kind: "exercise"; exerciseId: string; statementExcerpt: string }
  | { kind: "approval"; requestId: string; tool: string }
  | { kind: "team-row"; botId: string; status: string }
  | { kind: "selection"; threadId: string; text: string }
  | { kind: "card"; surface: string; id: string; title: string };

export const SELECTION_MAX = 500;

export function boundSelection(text: string): { text: string; truncated: boolean } {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= SELECTION_MAX) return { text: clean, truncated: false };
  return { text: `${clean.slice(0, SELECTION_MAX)}…`, truncated: true };
}

export function pointedExcerpt(ctx: PointedContext): string {
  switch (ctx.kind) {
    case "message":
      return "";
    case "exercise":
      return boundSelection(ctx.statementExcerpt).text;
    case "approval":
      return ctx.tool;
    case "team-row":
      return ctx.status;
    case "selection":
      return boundSelection(ctx.text).text;
    case "card":
      return ctx.title;
  }
}

export function pointedContextPrefix(ctx: PointedContext): string {
  switch (ctx.kind) {
    case "message":
      return "";
    case "exercise":
      return `[Exercice pointé — règle : un indice, jamais la réponse] ${pointedExcerpt(ctx)}`;
    case "approval":
      return `[Approbation pointée : ${ctx.tool}]`;
    case "team-row":
      return `[Membre d'équipe pointé : ${ctx.status}]`;
    case "selection":
      return `[Passage pointé] ${pointedExcerpt(ctx)}`;
    case "card":
      return `[Carte pointée : ${ctx.title}]`;
  }
}

let pointed: Readonly<Record<string, PointedContext>> = {};
let pending: PointedContext | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setPointedContext(threadId: string, ctx: PointedContext): void {
  pointed = { ...pointed, [threadId]: ctx };
  emit();
}

export function setPointedAsk(threadId: string, messageId: string): void {
  setPointedContext(threadId, { kind: "message", threadId, messageId });
}

export function clearPointedAsk(threadId: string): void {
  if (!(threadId in pointed)) return;
  const { [threadId]: _gone, ...rest } = pointed;
  pointed = rest;
  emit();
}

export function setPendingPointedContext(ctx: PointedContext): void {
  pending = ctx;
  emit();
}

export function usePendingPointedContext(): PointedContext | null {
  return useSyncExternalStore(subscribe, () => pending, () => null);
}

export function adoptPendingPointedContext(threadId: string): PointedContext | null {
  if (!pending) return null;
  const ctx = pending;
  pending = null;
  setPointedContext(threadId, ctx);
  return ctx;
}

export function usePointedContext(threadId: string): PointedContext | null {
  return useSyncExternalStore(subscribe, () => pointed[threadId] ?? null, () => null);
}

export function usePointedAsk(threadId: string): string | null {
  const ctx = usePointedContext(threadId);
  return ctx?.kind === "message" ? ctx.messageId : null;
}
