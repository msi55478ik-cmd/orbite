// Passages de relais visibles entre agents (pattern Nod de n8n, Apache-2.0,
// intégré comme pattern — aucun code repris) : l'équipe comme organisme
// visible. La source de vérité est le statut de relais du protocole
// (message.handoff / tâche du receveur), pas une déduction d'interface.

import type { Bot, Message } from "@/state/store";

export type HandoffState = "claimed" | "working" | "waiting" | "done" | "failed";

export interface TeamHandoff {
  id: string;
  fromBotId: string;
  toBotId: string;
  at: number;
  /** Contexte transmis, en une ligne lisible. */
  excerpt: string;
  state: HandoffState;
  /** En attente : sur qui (nom d'agent, ou la personne). */
  waitingOn?: string;
  /** Échoué : pourquoi, en une ligne. */
  why?: string;
}

function excerptOf(message: Message): string {
  const text = (message.text ?? "").replace(/\s+/g, " ").trim();
  return text.length > 110 ? `${text.slice(0, 109)}…` : text;
}

export function collectHandoffs(bots: readonly Bot[], limit = 6): TeamHandoff[] {
  const seen = new Set<string>();
  const handoffs: TeamHandoff[] = [];
  for (const bot of bots) {
    if (bot.hidden) continue;
    for (const message of bot.messages ?? []) {
      const line = message.handoff;
      const toBotId = message.comm?.withBotId;
      if (!toBotId || toBotId === bot.id) continue;
      if (!line && !message.handoffRefused) continue;
      const id = line?.id ?? `${bot.id}->${toBotId}:${message.id}`;
      if (seen.has(id)) continue;
      seen.add(id);
      handoffs.push({
        id,
        fromBotId: bot.id,
        toBotId,
        at: line?.at ?? message.at,
        excerpt: excerptOf(message),
        state: message.handoffRefused ? "failed" : (line?.state ?? "working"),
        waitingOn: line?.waitingOn?.kind === "bot" ? line.waitingOn.name : undefined,
        why: line?.why,
      });
    }
  }
  return handoffs.sort((a, b) => b.at - a.at).slice(0, limit);
}

/** Enchaîne les relais en parcours : A→B puis B→C devient un seul parcours
 * visible (pattern Hermes Mobile : les workflows multi-agents comme chemin). */
export function chainHandoffs(handoffs: readonly TeamHandoff[]): { chains: TeamHandoff[][]; singles: TeamHandoff[] } {
  const ordered = [...handoffs].sort((a, b) => a.at - b.at);
  const used = new Set<string>();
  const chains: TeamHandoff[][] = [];
  for (const start of ordered) {
    if (used.has(start.id)) continue;
    const chain = [start];
    used.add(start.id);
    let tail = start;
    for (;;) {
      const next = ordered.find((h) => !used.has(h.id) && h.fromBotId === tail.toBotId && h.at >= tail.at);
      if (!next) break;
      chain.push(next);
      used.add(next.id);
      tail = next;
    }
    chains.push(chain);
  }
  return {
    chains: chains.filter((chain) => chain.length > 1),
    singles: chains.filter((chain) => chain.length === 1).map((chain) => chain[0]),
  };
}
