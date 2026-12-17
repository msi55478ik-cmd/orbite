// Cited retrieval (DeepTutor RAG, local-chunks path): keyword search
// over the locked programme, anchors capped at 4.
import { describe, expect, it } from "vitest";

import { citeForExercise, retrieveCitations, tokenizeQuery } from "./cite";

describe("tokenizeQuery", () => {
  it("yields no keyword for a formula-only statement (single letters drop out)", () => {
    expect(tokenizeQuery("Soit f(x) = x³ − 3x. Calcule f'(2).")).toEqual([]);
  });
  it("keeps content words from a worded statement", () => {
    expect(tokenizeQuery("Calcule l'énergie cinétique d'un solide de masse 4 kg")).toEqual([
      "énergie", "cinétique", "solide", "masse",
    ]);
  });
});

describe("retrieveCitations", () => {
  it("names the derivative chapter for a derivation query", () => {
    const anchors = retrieveCitations("dérivée fonction f'(2)");
    expect(anchors.length).toBeGreaterThan(0);
    expect(anchors[0]!.title.toLowerCase()).toContain("dériv");
  });
  it("names the kinetic-energy chapter for a physics query", () => {
    const anchors = retrieveCitations("énergie cinétique masse vitesse");
    expect(anchors.length).toBeGreaterThan(0);
    expect(anchors[0]!.chapterId).toBe("pc-03");
  });
  it("returns nothing for an unmatched query and caps at 4", () => {
    expect(retrieveCitations("zzzz qqww xxkk")).toEqual([]);
    expect(retrieveCitations("les fonctions limites dérivées intégrales suites")).toHaveLength(4);
    for (const anchor of retrieveCitations("mathématiques physique chimie")) {
      expect(anchor.kind).toBe("kb");
      expect(anchor.snippet.length).toBeGreaterThan(0);
    }
  });
});

describe("citeForExercise", () => {
  it("puts the exercise's own chapter first", () => {
    const anchors = citeForExercise("t-deriv", "Soit f(x) = x³ − 3x. Calcule f'(2).");
    expect(anchors[0]!.chapterId).toBe("maths-l03");
    expect(anchors.length).toBeLessThanOrEqual(4);
  });
  it("puts the kinetic chapter first for t-kinetic, including variants", () => {
    const anchors = citeForExercise("t-kinetic-v7", "Calcule l'énergie cinétique d'un solide de masse 4 kg qui se déplace à 5 m/s.");
    expect(anchors[0]!.chapterId).toBe("pc-03");
  });
});
