import { afterEach, describe, expect, it } from "vitest";
import { setLocale } from "@/lib/i18n";
import { composerPlaceholder } from "./composer-simple";

afterEach(() => { setLocale("en"); });

const base: Omit<Parameters<typeof composerPlaceholder>[0], "botName"> = {
  simple: true, approval: false, attaching: false, listening: false, replying: false,
  busy: false, canSteer: false, queued: false, busyName: "", sendLabel: "Enter",
  members: [], jevOn: false, goal: false, setupHint: null,
};

describe("composer placeholder with a long bot name", () => {
  it("on a phone, leaves the name out instead of cutting it mid-word", () => {
    expect(composerPlaceholder({ ...base, phone: true, botName: "Rétro-ingénierie" })).toBe("Give me a task");
    expect(composerPlaceholder({ ...base, phone: true, botName: "Rétro-ingénierie" })).not.toContain("…");
  });

  it("on a phone, keeps a short name in place", () => {
    expect(composerPlaceholder({ ...base, phone: true, botName: "Jules" })).toBe("A task for Jules");
  });

  it("off a phone, keeps the long name whole", () => {
    expect(composerPlaceholder({ ...base, phone: false, botName: "Rétro-ingénierie" })).toBe("A task for Rétro-ingénierie");
  });

  it("in advanced mode on a phone, leaves the long name out too", () => {
    expect(composerPlaceholder({ ...base, simple: false, phone: true, botName: "Rétro-ingénierie" })).toBe("Give me a task");
  });

  it("on a phone while the bot works, keeps the placeholder short next to Stop", () => {
    expect(composerPlaceholder({ ...base, phone: true, busy: true, botName: "Jules" })).toBe("Add detail\u2026");
    setLocale("fr");
    expect(composerPlaceholder({ ...base, phone: true, busy: true, botName: "Jules" })).toBe("Pr\u00e9ciser\u2026");
  });

  it("in French on a phone, leaves the long name out too", () => {
    setLocale("fr");
    expect(composerPlaceholder({ ...base, phone: true, botName: "Rétro-ingénierie" })).toBe("Donnez-moi une tâche");
  });
});
