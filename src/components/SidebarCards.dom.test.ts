// @vitest-environment happy-dom
// Les cartes vivantes : un agent qui attend, Études et le contexte, dans
// l'ordre par défaut ; repli persisté ; tap = détail ; flèches du clavier
// sur la poignée réorganisent.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Bot } from "@/state/store";
import { StoreSourceContext, type StoreSource } from "@/state/store-context";
import { loadSidebarCardsState } from "@/lib/sidebar-cards";
import { SidebarCards } from "./SidebarCards";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const bot = (patch: Partial<Bot>): Bot => ({
  id: "jules",
  name: "Jules",
  threadId: "jules-main",
  color: "#1F8BF3",
  messages: [],
  tasks: [],
  modelSelection: { instanceId: "fake", model: "m" },
  ...patch,
} as unknown as Bot);

let root: Root;
const dispatch = vi.fn();
const source: StoreSource = {
  dispatch,
  flushBotPatches: async () => null,
  refreshInstances: async () => {},
  refreshModels: async () => {},
  getState: () => ({} as never),
  subscribe: () => () => {},
};

const mount = (bots: Bot[]) => act(async () => {
  root.render(createElement(StoreSourceContext.Provider, { value: source },
    createElement(SidebarCards, { bots, pendingQueued: {}, onOpenBot: vi.fn() })));
});

const cardIds = () => [...document.querySelectorAll<HTMLElement>("[data-sidebar-card]")].map((el) => el.dataset.sidebarCard);

beforeEach(() => {
  localStorage.clear();
  dispatch.mockClear();
  root = createRoot(document.body.appendChild(document.createElement("div")));
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
});

describe("les cartes vivantes", () => {
  it("montre l'agent qui attend et le contexte, dans cet ordre — jamais de carte Études", async () => {
    await mount([bot({ activity: "waiting-on-you" })]);
    expect(cardIds()).toEqual(["agent:jules", "contexte"]);
    expect(document.querySelector("[data-card-etudes-review]")).toBeNull();
    expect(document.querySelector("[data-card-ask='jules']")).not.toBeNull();
  });

  it("ne crée pas de carte pour un agent au repos, mais le montre en rangée", async () => {
    await mount([bot({})]);
    expect(cardIds()).toEqual(["contexte"]);
    expect(document.querySelector("[data-card-resting='jules']")).not.toBeNull();
  });

  it("replie une carte et persiste le repli", async () => {
    await mount([bot({ activity: "waiting-on-you" })]);
    const collapse = document.querySelector<HTMLElement>("[data-card-collapse='contexte']")!;
    await act(async () => collapse.click());
    expect(document.querySelector("[data-card-contexte-routines]")).toBeNull();
    expect(loadSidebarCardsState().collapsed).toEqual(["contexte"]);
  });

  it("ouvre le détail au tap sur le titre et le referme", async () => {
    await mount([bot({ activity: "waiting-on-you" })]);
    await act(async () => document.querySelector<HTMLElement>("[data-card-open='contexte']")!.click());
    expect(document.querySelector("[data-card-detail='contexte']")).not.toBeNull();
    await act(async () => document.querySelector<HTMLElement>("[data-card-detail-close]")!.click());
    expect(document.querySelector("[data-card-detail]")).toBeNull();
  });

  it("réorganise au clavier depuis la poignée et persiste l'ordre", async () => {
    await mount([bot({ activity: "waiting-on-you" })]);
    const grip = document.querySelector<HTMLElement>("[data-card-grip='contexte']")!;
    await act(async () => {
      grip.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    });
    expect(cardIds()).toEqual(["contexte", "agent:jules"]);
    expect(loadSidebarCardsState().order).toEqual(["contexte", "agent:jules"]);
  });
});
