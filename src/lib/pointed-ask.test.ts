import { describe, expect, it } from "vitest";

import {
  adoptPendingPointedContext,
  boundSelection,
  clearPointedAsk,
  pointedContextPrefix,
  pointedExcerpt,
  setPendingPointedContext,
  setPointedAsk,
  setPointedContext,
  SELECTION_MAX,
} from "./pointed-ask";

describe("boundSelection", () => {
  it("borne à 500 caractères avec mention de troncature", () => {
    const long = "a".repeat(SELECTION_MAX + 50);
    const bounded = boundSelection(long);
    expect(bounded.truncated).toBe(true);
    expect(bounded.text.length).toBe(SELECTION_MAX + 1);
    expect(bounded.text.endsWith("…")).toBe(true);
  });

  it("normalise les espaces sans tronquer un texte court", () => {
    expect(boundSelection("  bonjour\n  le   monde ")).toEqual({ text: "bonjour le monde", truncated: false });
  });
});

describe("contexte typé", () => {
  it("l'exercice porte la règle jamais-la-réponse dans son préfixe", () => {
    const ctx = { kind: "exercise", exerciseId: "ex1", statementExcerpt: "Résoudre x + 2 = 5" } as const;
    expect(pointedContextPrefix(ctx)).toContain("jamais la réponse");
    expect(pointedExcerpt(ctx)).toBe("Résoudre x + 2 = 5");
  });

  it("un message ne produit aucun préfixe (le replyTo suffit)", () => {
    expect(pointedContextPrefix({ kind: "message", threadId: "t", messageId: "m" })).toBe("");
  });

  it("le contexte en attente est adopté une seule fois par le prochain fil", () => {
    setPendingPointedContext({ kind: "card", surface: "a2ui", id: "c1", title: "Météo" });
    expect(adoptPendingPointedContext("thread-a")?.kind).toBe("card");
    expect(adoptPendingPointedContext("thread-b")).toBeNull();
    clearPointedAsk("thread-a");
  });

  it("un contexte posé pendant qu'on est déjà dans le fil est adoptable par ce même fil", () => {
    setPendingPointedContext({ kind: "exercise", exerciseId: "ex2", statementExcerpt: "Dériver f" });
    expect(adoptPendingPointedContext("thread-courant")?.kind).toBe("exercise");
    clearPointedAsk("thread-courant");
  });

  it("setPointedAsk reste compatible avec le contexte message", () => {
    setPointedAsk("thread-c", "msg-1");
    setPointedContext("thread-c", { kind: "team-row", botId: "b1", status: "travaille" });
    clearPointedAsk("thread-c");
    expect(adoptPendingPointedContext("thread-c")).toBeNull();
  });
});
