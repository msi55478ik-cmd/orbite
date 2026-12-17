import { describe, expect, it } from "vitest";

import { shouldUseViewTransition } from "./view-transition";

describe("shouldUseViewTransition", () => {
  it("utilise l'API quand elle existe et que le mouvement est permis", () => {
    expect(shouldUseViewTransition({ hasApi: true, reducedMotion: false })).toBe(true);
  });

  it("replie en mise à jour directe sans API ou en reduced-motion", () => {
    expect(shouldUseViewTransition({ hasApi: false, reducedMotion: false })).toBe(false);
    expect(shouldUseViewTransition({ hasApi: true, reducedMotion: true })).toBe(false);
  });
});
