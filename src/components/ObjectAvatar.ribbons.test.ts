import { describe, expect, it } from "vitest";

import { computePose } from "../../packages/phone-protocol/src/open-bot-avatar/motion.ts";

/** A working or waiting mascot never shows the ribbon hoop: the band orbits detached from the body,
 * so on a phone it reads as a stray rainbow arc that comes and goes with the turn. The body turn
 * itself (yaw, roll, lift, gaze) stays: it is anchored to the mascot. The done celebration keeps its
 * cage: one brief, deliberate moment after finishing, not a working state. */
describe("the mascot's ribbons", () => {
  it("never orbits a detached band while working, at any age", () => {
    for (const seed of [1, 7, 42]) {
      for (let age = 0; age <= 40; age += 0.25) {
        const pose = computePose({ seed, time: age, state: "working", stateAge: age, reducedMotion: false });
        expect(pose.ribbons).toBe(0);
      }
    }
  });

  it("never shows ribbons while waiting, thinking or idle", () => {
    for (const state of ["waiting", "thinking", "idle"] as const) {
      for (let age = 0; age <= 20; age += 1) {
        expect(computePose({ seed: 3, time: age, state, stateAge: age, reducedMotion: false }).ribbons).toBe(0);
      }
    }
  });

  it("still turns its body while working, without the band", () => {
    const still = computePose({ seed: 7, time: 0, state: "working", stateAge: 0, reducedMotion: false });
    const turning = computePose({ seed: 7, time: 5, state: "working", stateAge: 5, reducedMotion: false });
    expect(turning.yaw).not.toBe(still.yaw);
    expect(turning.ribbons).toBe(0);
  });

  it("keeps the done celebration cage", () => {
    const poses = Array.from({ length: 40 }, (_, i) =>
      computePose({ seed: 5, time: i / 10, state: "done", stateAge: i / 10, reducedMotion: false }),
    );
    expect(poses.some((pose) => pose.ribbons > 0)).toBe(true);
    expect(poses.some((pose) => pose.cage === 1)).toBe(true);
  });
});
