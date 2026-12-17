import { describe, expect, it } from "vitest";
import { BudgetError, expectedRollouts, expectedSessions, Ledger } from "./ledger";

describe("ledger (Harness² core/ledger.py port)", () => {
  it("R = 4k and P = 3k", () => {
    expect(expectedRollouts(1)).toBe(4);
    expect(expectedSessions(1)).toBe(3);
    expect(expectedRollouts(2)).toBe(8);
    expect(expectedSessions(2)).toBe(6);
  });
  it("counts rollouts and sessions separately and sums usd to 6 decimals", () => {
    const ledger = new Ledger("seq", "t1", 1);
    ledger.rollout("base", 0.1);
    ledger.rollout("cand-1", 0.2);
    ledger.session("inv", 0.5, { attempts: 2 });
    expect(ledger.R).toBe(2);
    expect(ledger.P).toBe(1);
    expect(ledger.usd).toBeCloseTo(0.8, 6);
    expect(ledger.labels("rollout")).toEqual(["base", "cand-1"]);
  });
  it("assertIdentity passes on exactly R=4k and P=3k", () => {
    const ledger = new Ledger("seq", "t1", 1);
    for (let i = 0; i < 4; i++) ledger.rollout(`r${i}`);
    for (let i = 0; i < 3; i++) ledger.session(`s${i}`);
    expect(() => ledger.assertIdentity()).not.toThrow();
    expect((ledger.toDict().R as number)).toBe(4);
    expect((ledger.toDict().P as number)).toBe(3);
  });
  it("assertIdentity raises on a short ledger and on a duplicate label", () => {
    const short = new Ledger("seq", "t1", 1);
    short.rollout("r0");
    expect(() => short.assertIdentity()).toThrow(BudgetError);
    const dupe = new Ledger("seq", "t1", 1);
    for (let i = 0; i < 4; i++) dupe.rollout(i < 3 ? `r${i}` : "r0");
    for (let i = 0; i < 3; i++) dupe.session(`s${i}`);
    expect(() => dupe.assertIdentity()).toThrow(/DUPLICATE/);
  });
});
