import { describe, expect, it } from "vitest";

import { classifyAction, checkApproval, approvalBinding, LEVEL } from "./policy";
import { runTipTour, STOP, type TipTourProvider } from "./loop";
import { ruleDecider, scoreElement } from "./decider";
import { createJournal } from "./journal";
import type { ScreenElement, ScreenModel } from "./screen-model";

const el = (id: string, label: string, extra: Partial<ScreenElement> = {}): ScreenElement => ({
  id,
  role: "button",
  label,
  bounds: { x: 10, y: 10, w: 120, h: 48 },
  clickable: true,
  editable: false,
  password: false,
  enabled: true,
  ...extra,
});

const screen = (elements: ScreenElement[]): ScreenModel => ({
  id: "s1",
  packageName: "app.outlaw.mobile",
  title: "Orbite",
  elements,
});

describe("politique", () => {
  it("un libellé payer/envoyer/supprimer est interdit, jamais proposé", () => {
    for (const label of ["Payer", "Envoyer le message", "Supprimer le compte", "Mot de passe"]) {
      expect(classifyAction(screen([el("a", label)]), "click", el("a", label)).level).toBe(LEVEL.FORBIDDEN);
    }
  });

  it("un champ mot de passe est interdit et ne porte aucun libellé", () => {
    const pwd = el("p", "", { role: "textbox", editable: true, password: true, clickable: false });
    expect(classifyAction(screen([pwd]), "type", pwd).level).toBe(LEVEL.FORBIDDEN);
  });

  it("la surbrillance est sûre, tout clic exige une approbation", () => {
    const btn = el("b", "Études");
    expect(classifyAction(screen([btn]), "highlight", btn).level).toBe(LEVEL.SAFE);
    expect(classifyAction(screen([btn]), "click", btn).level).toBe(LEVEL.APPROVAL);
  });

  it("une approbation est liée, à usage unique et expire en 30 s", () => {
    const binding = approvalBinding("fp", "click", "el");
    const ok = { binding, decision: "allow" as const, issuedAt: 1000 };
    expect(checkApproval(ok, binding, 2000).ok).toBe(true);
    expect(checkApproval(ok, "autre", 2000).ok).toBe(false);
    expect(checkApproval({ ...ok, used: true }, binding, 2000).ok).toBe(false);
    expect(checkApproval(ok, binding, 1000 + 31_000).ok).toBe(false);
    expect(checkApproval({ ...ok, decision: "deny" }, binding, 2000).ok).toBe(false);
  });
});

describe("décideur local", () => {
  it("score un libellé qui recouvre l'objectif", () => {
    expect(scoreElement("ouvrir les Études", "Études")).toBeGreaterThan(0.5);
    expect(scoreElement("ouvrir les Études", "Réglages")).toBe(0);
  });

  it("propose le meilleur élément, ou done sans correspondance", () => {
    const s = screen([el("a", "Études"), el("b", "Réglages")]);
    expect(ruleDecider({ goal: "ouvrir les Études", screen: s, step: 1 }).elementId).toBe("a");
    expect(ruleDecider({ goal: "météo demain", screen: s, step: 1 }).action).toBe("done");
  });
});

describe("boucle guidée", () => {
  const provider = (s: ScreenModel, executed: string[]): TipTourProvider => ({
    snapshot: () => s,
    execute: (_action, element) => {
      executed.push(element.id);
      return { screen: s };
    },
  });

  it("exécute après approbation liée et journalise chaque étape", async () => {
    const executed: string[] = [];
    const s = screen([el("etudes", "Études")]);
    const result = await runTipTour({
      goal: "ouvrir les Études",
      provider: provider(s, executed),
      decider: ruleDecider,
      approve: (req) => ({ binding: req.binding, decision: "allow", issuedAt: Date.now() }),
      maxSteps: 1,
    });
    expect(executed).toEqual(["etudes"]);
    expect(result.stop).toBe(STOP.MAX_STEPS);
    expect(result.journalText).toContain("Autorisé par l'utilisateur");
    expect(result.journalText).toContain("exécution");
  });

  it("n'exécute rien sans approbation", async () => {
    const executed: string[] = [];
    const s = screen([el("etudes", "Études")]);
    const result = await runTipTour({
      goal: "ouvrir les Études",
      provider: provider(s, executed),
      decider: ruleDecider,
      approve: (req) => ({ binding: req.binding, decision: "deny", issuedAt: Date.now() }),
    });
    expect(executed).toEqual([]);
    expect(result.stop).toBe(STOP.REFUSED);
  });

  it("bloque une zone interdite avant toute approbation", async () => {
    const executed: string[] = [];
    const s = screen([el("pay", "Payer maintenant")]);
    let asked = false;
    const result = await runTipTour({
      goal: "payer",
      provider: provider(s, executed),
      decider: () => ({ action: "click", elementId: "pay", confidence: 0.95, rationale: "test" }),
      approve: () => {
        asked = true;
        return null;
      },
    });
    expect(asked).toBe(false);
    expect(executed).toEqual([]);
    expect(result.stop).toBe(STOP.FORBIDDEN);
  });

  it("s'arrête sur confiance basse et sur Stop utilisateur", async () => {
    const s = screen([el("a", "Études")]);
    const low = await runTipTour({
      goal: "études",
      provider: provider(s, []),
      decider: () => ({ action: "click", elementId: "a", confidence: 0.3, rationale: "doute" }),
      approve: () => null,
    });
    expect(low.stop).toBe(STOP.LOW_CONFIDENCE);
    const stopped = await runTipTour({
      goal: "études",
      provider: provider(s, []),
      decider: ruleDecider,
      approve: () => null,
      stopSignal: { stopped: true },
    });
    expect(stopped.stop).toBe(STOP.USER_STOP);
  });

  it("n'exécute pas si la cible a bougé à la re-détection", async () => {
    const executed: string[] = [];
    const before = screen([el("a", "Études")]);
    const moved = screen([el("a", "Études", { bounds: { x: 200, y: 10, w: 120, h: 48 } })]);
    let calls = 0;
    const result = await runTipTour({
      goal: "ouvrir les Études",
      provider: {
        snapshot: () => (calls++ === 0 ? before : moved),
        execute: (_a, e) => {
          executed.push(e.id);
          return { screen: moved };
        },
      },
      decider: ruleDecider,
      approve: (req) => ({ binding: req.binding, decision: "allow", issuedAt: Date.now() }),
    });
    expect(executed).toEqual([]);
    expect(result.stop).toBe(STOP.TARGET_LOST);
  });
});

describe("journal", () => {
  it("rend des lignes lisibles numérotées", () => {
    const j = createJournal(() => 0);
    j.log("début", "Objectif: « test »");
    j.log("fin", "Arrêt: objectif atteint");
    expect(j.render()).toBe("01 [début] Objectif: « test »\n02 [fin] Arrêt: objectif atteint");
  });
});
