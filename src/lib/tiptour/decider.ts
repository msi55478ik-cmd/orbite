import { normalizeLabel, type ScreenModel, type TipTourAction } from "./screen-model";

export const THRESHOLDS = { act: 0.8, surface: 0.5 } as const;

export interface Decision {
  action: TipTourAction;
  elementId: string | null;
  confidence: number;
  rationale: string;
  expect?: { appears?: string; disappears?: string };
  forbiddenHint?: boolean;
}

export type Decider = (input: { goal: string; screen: ScreenModel; step: number }) => Promise<Decision> | Decision;

const STOP_WORDS = new Set([
  "ouvre", "ouvrir", "aller", "va", "montre", "montrer", "touche", "toucher", "clique", "appuie",
  "les", "des", "une", "dans", "sur", "pour", "avec", "the", "open", "go", "to", "show", "tap",
]);

function goalTokens(goal: string): string[] {
  return normalizeLabel(goal)
    .split(" ")
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export function scoreElement(goal: string, label: string): number {
  const tokens = goalTokens(goal);
  if (!tokens.length) return 0;
  const text = normalizeLabel(label);
  if (!text) return 0;
  const hits = tokens.filter((tok) => text.includes(tok)).length;
  if (hits === 0) return 0;
  const coverage = hits / tokens.length;
  const exact = tokens.some((tok) => text === tok) ? 0.15 : 0;
  return Math.min(0.99, 0.45 + coverage * 0.45 + exact);
}

export function ruleDecider(input: { goal: string; screen: ScreenModel; step: number }): Decision {
  const candidates = input.screen.elements
    .filter((el) => !el.password && el.enabled)
    .map((el) => ({ el, score: scoreElement(input.goal, el.label) }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score);
  const best = candidates[0];
  if (!best) {
    return {
      action: "done",
      elementId: null,
      confidence: 0.4,
      rationale: "Aucun élément visible ne correspond à l'objectif.",
    };
  }
  const second = candidates[1]?.score ?? 0;
  const margin = best.score - second;
  const confidence = Math.max(0.3, Math.min(0.99, best.score - (margin < 0.1 ? 0.25 : 0)));
  return {
    action: best.el.clickable ? "click" : "highlight",
    elementId: best.el.id,
    confidence,
    rationale: `« ${best.el.label} » correspond à l'objectif.`,
  };
}
