import { describe, expect, it } from "vitest";
import type { Bot } from "@/state/store";
import { estimateRoutineCost, routineCostLabel } from "./routine-cost";

const botWith = (usage?: { input: number; output: number; costUsd: number | null; turns: number }): Pick<Bot, "tasks"> => ({
  tasks: usage ? [{ usage } as NonNullable<Bot["tasks"]>[number]] : [],
});

describe("coût estimé des routines", () => {
  it("estime depuis l'historique réel de l'agent", () => {
    const estimate = estimateRoutineCost(botWith({ input: 30_000, output: 10_000, costUsd: 0.4, turns: 4 }));
    expect(estimate.tokens).toBe(10_000);
    expect(estimate.costUsd).toBeCloseTo(0.1);
    expect(estimate.high).toBe(false);
    expect(routineCostLabel(estimate)).toContain("10k");
  });

  it("signale les exécutions coûteuses avant lancement", () => {
    expect(estimateRoutineCost(botWith({ input: 200_000, output: 0, costUsd: null, turns: 2 })).high).toBe(true);
    expect(estimateRoutineCost(botWith({ input: 1_000, output: 0, costUsd: 2, turns: 2 })).high).toBe(true);
  });

  it("sans historique, aucune estimation inventée", () => {
    const estimate = estimateRoutineCost(botWith());
    expect(estimate.tokens).toBeNull();
    expect(routineCostLabel(estimate)).toBeNull();
  });
});
