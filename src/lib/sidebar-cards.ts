// Cartes vivantes de la sidebar Orbite — pattern « sidebar cards » de Buzz
// (block/buzz-app, Apache-2.0, API sidebarSections.registerCard) adapté en
// registre interne : des cartes (agents, contexte — partie normale
// uniquement, jamais les Études) vivent entre la
// vue orbitale et les conversations, réarrangeables au doigt, repliables,
// tap = détail. Ce module ne porte que la logique pure (ordre, repli,
// persistance, prochaine tâche) ; le rendu est dans SidebarCards.tsx.

export const SIDEBAR_CARDS_STORAGE_KEY = "omb-sidebar-cards-v1";

export type SidebarCardId = string;

export interface SidebarCardsState {
  order: SidebarCardId[];
  collapsed: SidebarCardId[];
}

export const CONTEXTE_CARD_ID = "contexte";
export const agentCardId = (botId: string): SidebarCardId => `agent:${botId}`;
export const isAgentCardId = (id: SidebarCardId): boolean => id.startsWith("agent:");
export const agentIdOfCard = (id: SidebarCardId): string => id.slice("agent:".length);

/** Ordre par défaut : les agents qui demandent l'œil d'abord, puis le contexte. */
export function defaultCardOrder(agentIds: readonly string[]): SidebarCardId[] {
  return [...agentIds.map(agentCardId), CONTEXTE_CARD_ID];
}

/**
 * Réconcilie l'ordre sauvegardé avec les cartes présentes : les cartes
 * disparues sortent, les nouvelles entrent à leur place par défaut
 * (avant la première carte présente qui les suit dans l'ordre par défaut).
 */
export function reconcileCardOrder(saved: readonly SidebarCardId[], available: readonly SidebarCardId[]): SidebarCardId[] {
  const present = new Set(available);
  const order = saved.filter((id) => present.has(id));
  for (const id of available) {
    if (order.includes(id)) continue;
    const after = available.slice(available.indexOf(id) + 1);
    const anchor = order.findIndex((candidate) => after.includes(candidate));
    if (anchor === -1) order.push(id);
    else order.splice(anchor, 0, id);
  }
  return order;
}

/** Déplace une carte à l'index cible (borné) ; renvoie un nouvel ordre. */
export function moveCard(order: readonly SidebarCardId[], id: SidebarCardId, toIndex: number): SidebarCardId[] {
  const from = order.indexOf(id);
  if (from === -1) return [...order];
  const next = [...order];
  next.splice(from, 1);
  const target = Math.max(0, Math.min(toIndex, next.length));
  next.splice(target, 0, id);
  return next;
}

/** Index cible pendant un glisser : nombre de milieux de cartes franchis par le pointeur. */
export function dragTargetIndex(pointerY: number, midpoints: readonly number[]): number {
  let index = 0;
  for (const mid of midpoints) if (pointerY > mid) index++;
  return index;
}

export function toggleCollapsed(collapsed: readonly SidebarCardId[], id: SidebarCardId): SidebarCardId[] {
  return collapsed.includes(id) ? collapsed.filter((candidate) => candidate !== id) : [...collapsed, id];
}

export function loadSidebarCardsState(storage: Pick<Storage, "getItem"> | null = safeStorage()): SidebarCardsState {
  try {
    const raw = storage?.getItem(SIDEBAR_CARDS_STORAGE_KEY);
    if (!raw) return { order: [], collapsed: [] };
    const parsed = JSON.parse(raw) as Partial<SidebarCardsState>;
    const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);
    return { order: strings(parsed.order), collapsed: strings(parsed.collapsed) };
  } catch {
    return { order: [], collapsed: [] };
  }
}

export function saveSidebarCardsState(state: SidebarCardsState, storage: Pick<Storage, "setItem"> | null = safeStorage()): void {
  try {
    storage?.setItem(SIDEBAR_CARDS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Stockage plein ou bloqué : l'ordre de session reste en mémoire.
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export interface NextRoutinePick<R> {
  routine: R;
  at: number;
}

/** La prochaine tâche planifiée active, la plus proche dans le futur. */
export function nextRoutine<R extends { enabled: boolean; nextRunAt: number | null }>(routines: readonly R[], now: number): NextRoutinePick<R> | null {
  let best: NextRoutinePick<R> | null = null;
  for (const routine of routines) {
    if (!routine.enabled || routine.nextRunAt == null || routine.nextRunAt < now) continue;
    if (!best || routine.nextRunAt < best.at) best = { routine, at: routine.nextRunAt };
  }
  return best;
}

/** Les prochaines tâches actives, triées par échéance (pour le détail contexte). */
export function upcomingRoutines<R extends { enabled: boolean; nextRunAt: number | null }>(routines: readonly R[], now: number, limit = 3): Array<NextRoutinePick<R>> {
  return routines
    .filter((routine) => routine.enabled && routine.nextRunAt != null && routine.nextRunAt >= now)
    .map((routine) => ({ routine, at: routine.nextRunAt as number }))
    .sort((a, b) => a.at - b.at)
    .slice(0, limit);
}
