// Coût estimé d'une tâche planifiée avant lancement (pattern Nod de n8n,
// Apache-2.0, intégré comme pattern) : estimé depuis l'historique réel de
// l'agent (jetons par tour), jamais inventé. Sans historique, on le dit.

import type { Bot } from "@/state/store";
import { botUsage, formatTokens, formatUsd } from "./usage";

export interface RoutineCostEstimate {
  /** Jetons estimés pour une exécution ; null sans historique. */
  tokens: number | null;
  costUsd: number | null;
  /** Au-dessus du seuil : confirmation demandée avant lancement. */
  high: boolean;
}

export const ROUTINE_HIGH_TOKENS = 50_000;
export const ROUTINE_HIGH_COST_USD = 0.5;

export function estimateRoutineCost(bot: Pick<Bot, "tasks">): RoutineCostEstimate {
  const usage = botUsage(bot);
  if (!usage.turns) return { tokens: null, costUsd: null, high: false };
  const tokens = Math.round((usage.input + usage.output) / usage.turns);
  const costUsd = usage.costUsd === null ? null : usage.costUsd / usage.turns;
  return {
    tokens,
    costUsd,
    high: tokens >= ROUTINE_HIGH_TOKENS || (costUsd !== null && costUsd >= ROUTINE_HIGH_COST_USD),
  };
}

export function routineCostLabel(estimate: RoutineCostEstimate): string | null {
  if (estimate.tokens === null) return null;
  const tokens = formatTokens(estimate.tokens);
  return estimate.costUsd === null ? `≈ ${tokens}` : `≈ ${tokens} · ${formatUsd(estimate.costUsd)}`;
}
