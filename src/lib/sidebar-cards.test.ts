import { describe, expect, it } from "vitest";
import {
  agentCardId,
  defaultCardOrder,
  dragTargetIndex,
  loadSidebarCardsState,
  moveCard,
  nextRoutine,
  reconcileCardOrder,
  saveSidebarCardsState,
  SIDEBAR_CARDS_STORAGE_KEY,
  toggleCollapsed,
  upcomingRoutines,
} from "./sidebar-cards";

describe("sidebar cards — ordre", () => {
  it("place les agents avant Études puis le contexte par défaut", () => {
    expect(defaultCardOrder(["jules", "jojo"])).toEqual(["agent:jules", "agent:jojo", "contexte"]);
  });

  it("garde l'ordre sauvegardé et retire les cartes disparues", () => {
    expect(reconcileCardOrder(["contexte", "agent:parti", "etudes"], ["contexte"])).toEqual(["contexte"]);
  });

  it("insère une nouvelle carte à sa place par défaut", () => {
    const available = defaultCardOrder(["jules"]);
    expect(reconcileCardOrder(["contexte", "etudes"], available)).toEqual(["agent:jules", "contexte"]);
  });

  it("déplace une carte aux bornes sans perdre les autres", () => {
    const order = ["agent:jules", "agent:jojo", "contexte"];
    expect(moveCard(order, "contexte", 0)).toEqual(["contexte", "agent:jules", "agent:jojo"]);
    expect(moveCard(order, "agent:jules", 99)).toEqual(["agent:jojo", "contexte", "agent:jules"]);
    expect(moveCard(order, "agent:absent", 0)).toEqual(order);
  });

  it("compte les milieux franchis pendant un glisser", () => {
    expect(dragTargetIndex(50, [100, 200, 300])).toBe(0);
    expect(dragTargetIndex(150, [100, 200, 300])).toBe(1);
    expect(dragTargetIndex(350, [100, 200, 300])).toBe(3);
  });
});

describe("sidebar cards — repli et persistance", () => {
  it("bascule le repli dans les deux sens", () => {
    expect(toggleCollapsed([], "contexte")).toEqual(["contexte"]);
    expect(toggleCollapsed(["agent:jules", "contexte"], "agent:jules")).toEqual(["contexte"]);
  });

  it("relit l'état sauvegardé et survit à un stockage cassé", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    };
    saveSidebarCardsState({ order: ["contexte", agentCardId("jules")], collapsed: ["contexte"] }, storage);
    expect(store.has(SIDEBAR_CARDS_STORAGE_KEY)).toBe(true);
    expect(loadSidebarCardsState(storage)).toEqual({ order: ["contexte", "agent:jules"], collapsed: ["contexte"] });
    expect(loadSidebarCardsState({ getItem: () => "{cassé" })).toEqual({ order: [], collapsed: [] });
    expect(loadSidebarCardsState(null)).toEqual({ order: [], collapsed: [] });
  });
});

describe("sidebar cards — prochaine tâche", () => {
  const routines = [
    { id: "a", enabled: true, nextRunAt: 300 },
    { id: "b", enabled: true, nextRunAt: 100 },
    { id: "c", enabled: false, nextRunAt: 50 },
    { id: "d", enabled: true, nextRunAt: null },
    { id: "e", enabled: true, nextRunAt: 10 },
  ];

  it("choisit la plus proche tâche active dans le futur", () => {
    expect(nextRoutine(routines, 90)?.routine.id).toBe("b");
    expect(nextRoutine(routines, 400)).toBeNull();
  });

  it("liste les prochaines tâches triées, bornées", () => {
    expect(upcomingRoutines(routines, 90, 2).map((pick) => pick.routine.id)).toEqual(["b", "a"]);
  });
});
