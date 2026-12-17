// Kanban mobile des tâches des agents (pattern Hermes Agent, MIT
// NousResearch/hermes-agent — repris comme pattern, code original) :
// colonnes À faire / En cours / Terminé empilées pour le téléphone, jamais
// trois colonnes desktop compressées. Ce module ne porte que la logique
// pure : dérivation des colonnes depuis l'état réel des tâches et
// résolution d'un dépôt de carte (colonne ou agent = relais).

import type { Bot, Task } from "@/state/store";

export type KanbanColumn = "todo" | "doing" | "done";

export interface KanbanCard {
  bot: Bot;
  task: Task;
  column: KanbanColumn;
  /** Un relais (handoff Nod) est en cours vers cet agent pour cette tâche. */
  handoffActive: boolean;
  updatedAt: number;
}

export const KANBAN_COLUMNS: KanbanColumn[] = ["todo", "doing", "done"];
export const KANBAN_DONE_LIMIT = 6;

/** La colonne d'une tâche, depuis son état réel : une tâche qui attend la
 * personne est « À faire », une tâche occupée est « En cours », le reste
 * est « Terminé ». */
export function kanbanColumnOf(task: Task): KanbanColumn {
  if (task.activity === "waiting-on-you" || (task.openAsks ?? 0) > 0) return "todo";
  if (task.busy || task.activity === "working" || task.waitingForTeammates) return "doing";
  return "done";
}

/** Les cartes du tableau : une par tâche visible des agents, les
 * terminées limitées aux plus récentes. */
export function kanbanCards(bots: readonly Bot[], handoffBotIds: ReadonlySet<string> = new Set()): Record<KanbanColumn, KanbanCard[]> {
  const columns: Record<KanbanColumn, KanbanCard[]> = { todo: [], doing: [], done: [] };
  for (const bot of bots) {
    if (bot.hidden) continue;
    for (const task of bot.tasks ?? []) {
      if (task.archivedAt) continue;
      const column = kanbanColumnOf(task);
      columns[column].push({
        bot,
        task,
        column,
        handoffActive: column !== "done" && handoffBotIds.has(bot.id),
        updatedAt: task.updatedAt ?? task.lastThreadOrderAt ?? task.createdAt,
      });
    }
  }
  for (const column of KANBAN_COLUMNS) {
    columns[column].sort((a, b) => b.updatedAt - a.updatedAt);
  }
  columns.done = columns.done.slice(0, KANBAN_DONE_LIMIT);
  return columns;
}

export type KanbanDrop =
  | { kind: "reassign"; botId: string }
  | { kind: "open"; column: KanbanColumn }
  | { kind: "none" };

/**
 * Ce que fait un dépôt de carte : sur un agent = relais (l'agent reprend
 * la tâche) ; sur une autre colonne = ouvrir la tâche (À faire → En cours
 * relance l'œil sur la tâche, Terminé → À faire la rouvre) ; sur sa propre
 * colonne = rien.
 */
export function resolveKanbanDrop(card: Pick<KanbanCard, "column" | "bot">, target: { botId?: string; column?: KanbanColumn }): KanbanDrop {
  if (target.botId && target.botId !== card.bot.id) return { kind: "reassign", botId: target.botId };
  if (target.column && target.column !== card.column) return { kind: "open", column: target.column };
  return { kind: "none" };
}
