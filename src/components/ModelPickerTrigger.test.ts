import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, describe, expect, it, vi } from "vitest";
import { SimpleModelTrigger } from "./ModelPickerTrigger";

const fixture = vi.hoisted(() => {
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
  return { dispatch: vi.fn() };
});
vi.mock("@/state/store-select", async (importOriginal) => (await import("@/testing/plain-store-select")).plainStoreSelect(await importOriginal()));
vi.mock("@/state/store", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/state/store")>()),
  useStore: () => ({
    state: { instances: [], bots: [], modelVariantSessions: {} },
    dispatch: fixture.dispatch,
    refreshInstances: vi.fn(),
    refreshModels: vi.fn(),
  }),
}));

afterAll(() => vi.unstubAllGlobals());

describe("simple model trigger", () => {
  it("sizes the contained panel button for a coarse pointer", () => {
    const markup = renderToStaticMarkup(createElement(SimpleModelTrigger, {
      active: undefined,
      selection: { instanceId: "claude", model: "claude-sonnet-5-5" },
      attention: undefined,
      contained: true,
      size: "md",
      summary: "Claude Sonnet 5.5",
    }));
    expect(markup).toContain("touch:h-12");
  });
});
