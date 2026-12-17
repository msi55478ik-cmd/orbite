// The mixing desk names a model once when every track runs it, instead
// of repeating it on every member.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TeamMixer } from "./TeamMixer";
import type { AppState, Bot } from "@/state/store";

const bot = (id: string, name: string, model: string): Bot => ({
  id,
  threadId: `t-${id}`,
  name,
  messages: [],
  modelSelection: { instanceId: "i1", model },
} as unknown as Bot);

const instances = (labels: Record<string, string>): AppState["instances"] => [{
  instanceId: "i1",
  driverKind: "claudeAgent",
  displayName: "Claude",
  snapshot: { state: "available" },
  models: {
    default: "m1",
    options: Object.entries(labels).map(([id, label]) => ({ id, label })),
  },
} as unknown as AppState["instances"][number]];

const count = (html: string, text: string) => html.split(text).length - 1;

describe("TeamMixer shared model", () => {
  it("names the model once in the header when every track runs it", () => {
    const html = renderToStaticMarkup(createElement(TeamMixer, {
      bots: [bot("a", "Astra", "m1"), bot("j", "Jules", "m1")],
      instances: instances({ m1: "Claude Sonnet 5.5" }),
    }));
    expect(count(html, "Claude Sonnet 5.5")).toBe(1);
    expect(html).toContain("All on Claude Sonnet 5.5");
    expect(html).toContain("data-team-mix-shared-model");
  });

  it("keeps the per-track model when members run different models", () => {
    const html = renderToStaticMarkup(createElement(TeamMixer, {
      bots: [bot("a", "Astra", "m1"), bot("j", "Jules", "m2")],
      instances: instances({ m1: "Claude Sonnet 5.5", m2: "Claude Opus 4.5" }),
    }));
    expect(count(html, "Claude Sonnet 5.5")).toBe(1);
    expect(count(html, "Claude Opus 4.5")).toBe(1);
    expect(html).not.toContain("data-team-mix-shared-model");
  });
});
