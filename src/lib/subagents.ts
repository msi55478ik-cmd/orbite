// Sous-agents-lunes (pattern Hermes Agent, MIT NousResearch/hermes-agent —
// repris comme pattern, code original) : depuis une carte agent ou le
// tableau des tâches, on lance un sous-agent (mission courte, modèle,
// budget estimé) ; il vit comme une petite lune temporaire en orbite
// autour de son agent parent, travaille en direct, et peut être arrêté.
// Ce module ne porte que le registre local et sa logique pure ; le
// lancement (nouvelle tâche + premier message) est dans les composants.

import type { Bot } from "@/state/store";

export const SUBAGENTS_STORAGE_KEY = "omb-subagents-v1";

export interface SubagentRecord {
  id: string;
  parentBotId: string;
  mission: string;
  modelLabel: string;
  budgetLabel: string | null;
  startedAt: number;
  /** Fil réel une fois la tâche créée ; null pendant le lancement. */
  threadId: string | null;
  stoppedAt: number | null;
}

export type SubagentStatus = "launching" | "working" | "done" | "stopped";

export function loadSubagents(storage: Pick<Storage, "getItem"> | null = safeStorage()): SubagentRecord[] {
  try {
    const raw = storage?.getItem(SUBAGENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is SubagentRecord =>
      Boolean(entry) && typeof entry === "object"
      && typeof (entry as SubagentRecord).id === "string"
      && typeof (entry as SubagentRecord).parentBotId === "string"
      && typeof (entry as SubagentRecord).mission === "string");
  } catch {
    return [];
  }
}

export function saveSubagents(records: readonly SubagentRecord[], storage: Pick<Storage, "setItem"> | null = safeStorage()): void {
  try {
    storage?.setItem(SUBAGENTS_STORAGE_KEY, JSON.stringify(records.slice(-24)));
  } catch {
    // Stockage plein ou bloqué : le registre de session reste en mémoire.
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Lie un sous-agent en lancement à la tâche réelle créée pour lui : la
 * plus récente tâche du parent apparue après le lancement, pas encore liée. */
export function bindSubagentThread(record: SubagentRecord, bot: Bot | undefined, boundThreadIds: ReadonlySet<string>): SubagentRecord {
  if (record.threadId || !bot) return record;
  const candidate = (bot.tasks ?? [])
    .filter((task) => task.createdAt >= record.startedAt - 5000 && !boundThreadIds.has(task.threadId))
    .sort((a, b) => a.createdAt - b.createdAt)[0];
  return candidate ? { ...record, threadId: candidate.threadId } : record;
}

/** L'état d'un sous-agent, depuis l'état réel de sa tâche. */
export function subagentStatus(record: SubagentRecord, bot: Bot | undefined): SubagentStatus {
  if (record.stoppedAt) return "stopped";
  if (!record.threadId) return "launching";
  const task = bot?.tasks?.find((candidate) => candidate.threadId === record.threadId);
  if (!task) return "done";
  return task.busy || task.activity === "working" ? "working" : "done";
}

/** Les sous-agents encore en orbite (lancement ou travail) pour un parent. */
export function orbitingSubagents(records: readonly SubagentRecord[], bots: readonly Bot[]): Array<{ record: SubagentRecord; status: SubagentStatus }> {
  return records
    .map((record) => ({ record, status: subagentStatus(record, bots.find((bot) => bot.id === record.parentBotId)) }))
    .filter(({ status }) => status === "launching" || status === "working");
}
