// Manipulable exercises (M10): kinetic-energy sliders, seeded targets.
import { describe, expect, it } from "vitest";

import { buildKineticChallenge, kineticChallengeReached, kineticEnergyJ, speedForEnergyMs } from "./manipulative";

describe("kineticEnergyJ", () => {
  it("recomputes Ec = ½·m·v² (bank exercise: 4 kg at 5 m/s = 50 J)", () => {
    expect(kineticEnergyJ(4, 5)).toBe(50);
    expect(kineticEnergyJ(2, 10)).toBe(100);
    expect(kineticEnergyJ(1, 0)).toBe(0);
  });
  it("inverts exactly: the speed for an energy reaches it back", () => {
    for (const [m, ec] of [[4, 50], [2, 100], [5, 200]] as const) {
      expect(kineticEnergyJ(m, speedForEnergyMs(m, ec))).toBeCloseTo(ec, 9);
    }
  });
});

describe("buildKineticChallenge", () => {
  it("is deterministic per seed and always reachable on the slider", () => {
    for (const seed of [1, 2, 3, 15, 42, 100]) {
      const a = buildKineticChallenge(seed);
      const b = buildKineticChallenge(seed);
      expect(a).toEqual(b);
      expect(Number.isInteger(a.targetSpeedMs)).toBe(true);
      expect(a.targetSpeedMs).toBeGreaterThanOrEqual(4);
      expect(a.targetSpeedMs).toBeLessThanOrEqual(10);
      expect(a.massKg).toBeGreaterThanOrEqual(2);
      expect(a.massKg).toBeLessThanOrEqual(6);
      expect(kineticChallengeReached(a, a.targetSpeedMs)).toBe(true);
    }
  });
  it("rejects speeds off target by more than the tolerance", () => {
    const challenge = buildKineticChallenge(15);
    expect(kineticChallengeReached(challenge, challenge.targetSpeedMs + 2)).toBe(false);
    expect(kineticChallengeReached(challenge, 0)).toBe(false);
  });
  it("accepts a neighbouring speed whose energy stays within 1 J", () => {
    const challenge = buildKineticChallenge(15);
    const near = challenge.targetSpeedMs + 0.05;
    const within = Math.abs(kineticEnergyJ(challenge.massKg, near) - challenge.targetEcJ) <= 1;
    expect(kineticChallengeReached(challenge, near)).toBe(within);
  });
});
