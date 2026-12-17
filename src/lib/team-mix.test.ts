import { describe, expect, it } from "vitest";
import type { Bot } from "@/state/store";
import {
  isOverCap, lightestModel, loadMixCap, parseMixCap, saveMixCap, teamMixTotal, teamMixTracks, type MixTrack,
} from "./team-mix";

const bot = (id: string, name: string, usage?: { input: number; output: number; turns: number }): Bot => ({
  id, threadId: `${id}-thread`, mainThreadId: `${id}-thread`, name, title: "", description: "",
  color: "green", notifications: true, unread: false, busy: false, activeLeafId: "hi",
  messages: [], modelSelection: { instanceId: "claude", model: "claude-sonnet-5-5" },
  tasks: usage ? [{ threadId: `${id}-thread`, title: "", createdAt: 1, busy: false, activity: "idle",
    usage: { input: usage.input, output: usage.output, costUsd: null, turns: usage.turns } }] : [],
} as Bot);

describe("teamMixTracks", () => {
  it("shares the measured tokens across the team", () => {
    const tracks = teamMixTracks(
      [bot("a", "A", { input: 60, output: 40, turns: 2 }), bot("b", "B", { input: 100, output: 0, turns: 1 }), bot("c", "C")],
      () => "Sonnet 5.5",
    );
    expect(tracks.map((t) => [t.bot.name, t.tokens, t.share])).toEqual([
      ["A", 100, 0.5], ["B", 100, 0.5], ["C", 0, 0],
    ]);
    expect(teamMixTotal(tracks)).toBe(200);
  });
  it("shares nothing when nobody consumed anything", () => {
    const tracks = teamMixTracks([bot("a", "A"), bot("b", "B")], () => null);
    expect(tracks.every((t) => t.share === 0)).toBe(true);
    expect(teamMixTotal(tracks)).toBe(0);
  });
});

describe("isOverCap", () => {
  const track = { tokens: 100, share: 0.6 } as MixTrack;
  it("is red past the cap, quiet at it, silent with no usage", () => {
    expect(isOverCap(track, 50)).toBe(true);
    expect(isOverCap(track, 60)).toBe(false);
    expect(isOverCap({ tokens: 0, share: 0 } as MixTrack, 0)).toBe(false);
  });
});

describe("lightestModel", () => {
  it("picks the Haiku tier when the instance offers one", () => {
    expect(lightestModel([
      { id: "claude-opus-5-5", label: "Claude Opus 5.5" },
      { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
      { id: "claude-haiku-5-5", label: "Claude Haiku 5.5" },
    ])?.id).toBe("claude-haiku-5-5");
  });
  it("finds nothing lighter when the instance offers no Haiku", () => {
    expect(lightestModel([{ id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" }])).toBeUndefined();
    expect(lightestModel(undefined)).toBeUndefined();
  });
});

describe("mix cap storage", () => {
  const storage = () => {
    const map = new Map<string, string>();
    return {
      map,
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => { map.set(k, v); },
      removeItem: (k: string) => { map.delete(k); },
    };
  };
  it("round-trips a cap with the previous model, rejects junk", () => {
    const s = storage();
    expect(loadMixCap(s, "a")).toEqual({ capPct: 100 });
    saveMixCap(s, "a", { capPct: 40, prevModel: { instanceId: "claude", model: "claude-sonnet-5-5" } });
    expect(loadMixCap(s, "a")).toEqual({ capPct: 40, prevModel: { instanceId: "claude", model: "claude-sonnet-5-5" } });
    expect(parseMixCap({ capPct: 120 })).toBeNull();
    expect(parseMixCap({ capPct: "40" })).toBeNull();
    expect(parseMixCap({ capPct: 40, prevModel: { instanceId: "claude" } })).toBeNull();
  });
});
