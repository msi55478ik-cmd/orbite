// Manipulable exercises (audit §9.4, M10): sliders that transform an
// exercise live. The first manipulative is kinetic energy — a Terminale
// D physics situation (Ec = ½·m·v², `t-kinetic` in the bank): the
// learner moves the mass and speed sliders and watches Ec change, then
// finds the speed that reaches a target energy. No AI, no generated
// content: the target is seeded and the answer is recomputed from the
// formula. MausBot original.
export interface KineticChallenge {
  seed: number;
  massKg: number;
  targetEcJ: number;
  /** The speed that reaches the target, for the check. */
  targetSpeedMs: number;
  /** Acceptance window on Ec, in joules. */
  toleranceJ: number;
}

export function kineticEnergyJ(massKg: number, speedMs: number): number {
  return 0.5 * massKg * speedMs * speedMs;
}

export function speedForEnergyMs(massKg: number, energyJ: number): number {
  return Math.sqrt((2 * energyJ) / massKg);
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A deterministic challenge: a whole-number target speed (4–10 m/s)
 * and a mass (2–6 kg) drawn from the seed, so the target energy is
 * always reachable exactly on the slider. */
export function buildKineticChallenge(seed: number): KineticChallenge {
  const rand = mulberry32(seed);
  const massKg = 2 + Math.floor(rand() * 5);
  const targetSpeedMs = 4 + Math.floor(rand() * 7);
  return {
    seed,
    massKg,
    targetEcJ: kineticEnergyJ(massKg, targetSpeedMs),
    targetSpeedMs,
    toleranceJ: 1,
  };
}

/** The learner's slider position reaches the target when Ec is within
 * the tolerance — the check is on the energy, not on guessing the
 * speed, so any equivalent speed counts. */
export function kineticChallengeReached(challenge: KineticChallenge, speedMs: number): boolean {
  return Math.abs(kineticEnergyJ(challenge.massKg, speedMs) - challenge.targetEcJ) <= challenge.toleranceJ;
}
