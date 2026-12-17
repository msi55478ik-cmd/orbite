// Centre de notifications des agents (pattern Hermes Mobile) : ce qui
// mérite l'œil, en un seul endroit — approbations en attente, relais
// terminés ou refusés, tâches finies non lues. Rien d'autre : pas de
// notifications de remplissage.

import type { Bot } from "@/state/store";
import { collectTeamApprovals } from "@/components/TeamApprovals";
import { collectHandoffs } from "./team-handoffs";

export type AgentNotificationKind = "approval" | "handoff-done" | "handoff-failed" | "handoff-waiting" | "finished";

export interface AgentNotification {
  id: string;
  kind: AgentNotificationKind;
  botId: string;
  at: number;
  /** Détail en une ligne (outil demandé, titre de tâche, contexte du relais). */
  detail: string;
  /** Relais : l'agent qui reçoit (l'action rapide ouvre sa conversation). */
  toBotId?: string;
  count?: number;
}

export function collectAgentNotifications(bots: readonly Bot[], limit = 12): AgentNotification[] {
  const visible = bots.filter((bot) => !bot.hidden);
  const notifications: AgentNotification[] = [];

  const byBot = new Map<string, number>();
  for (const item of collectTeamApprovals(visible).pending) {
    byBot.set(item.bot.id, (byBot.get(item.bot.id) ?? 0) + 1);
  }
  for (const [botId, count] of byBot) {
    const bot = visible.find((b) => b.id === botId)!;
    notifications.push({
      id: `approval:${botId}`, kind: "approval", botId, count,
      at: bot.messages.at(-1)?.at ?? 0,
      detail: collectTeamApprovals([bot]).pending[0]?.pending?.detail ?? "",
    });
  }

  for (const handoff of collectHandoffs(visible, 8)) {
    if (handoff.state === "done") notifications.push({ id: `handoff:${handoff.id}`, kind: "handoff-done", botId: handoff.fromBotId, toBotId: handoff.toBotId, at: handoff.at, detail: handoff.excerpt });
    else if (handoff.state === "failed") notifications.push({ id: `handoff:${handoff.id}`, kind: "handoff-failed", botId: handoff.fromBotId, toBotId: handoff.toBotId, at: handoff.at, detail: handoff.why ?? handoff.excerpt });
    else if (handoff.state === "waiting") notifications.push({ id: `handoff:${handoff.id}`, kind: "handoff-waiting", botId: handoff.fromBotId, toBotId: handoff.toBotId, at: handoff.at, detail: handoff.excerpt });
  }

  for (const bot of visible) {
    for (const task of bot.tasks ?? []) {
      if (task.unread && !task.busy && !task.archivedAt) {
        notifications.push({ id: `finished:${task.threadId}`, kind: "finished", botId: bot.id, at: task.updatedAt ?? task.createdAt, detail: task.title });
      }
    }
  }

  return notifications.sort((a, b) => b.at - a.at).slice(0, limit);
}
