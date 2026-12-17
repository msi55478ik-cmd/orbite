// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { Bot } from "@/state/store";
import type { TeamStatusRowData } from "./TeamStatus";

vi.mock("@copilotkit/react-core/v2", () => ({
  CopilotKitProvider: ({ children }: { children: ReactNode }) => children,
  useAgent: () => ({ agent: { subscribe: () => ({ unsubscribe: () => {} }), isRunning: false, runAgent: async () => {} }, isReady: false }),
  useAgentContext: () => undefined,
}));

vi.mock("@/state/turn-status", () => ({ useTurnLive: () => ({ ended: false, status: null }) }));
vi.mock("./SidebarWorkingStep", async (original) => ({
  ...(await original<typeof import("./SidebarWorkingStep")>()),
  useHeldText: (text: unknown) => text,
  workingThreadId: (bot: Bot) => bot.threadId,
}));
vi.mock("./Avatar", () => ({ BotAvatar: () => createElement("span", { "data-mock-avatar": "" }) }));

const { TeamStatusPanel, teamStatusRows } = await import("./TeamStatus");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NAMES = ["Jules", "Astra", "Jojo", "Mariner", "MausBot", "Opal", "Rétro-ingénierie", "Stitch", "Todd", "Whisk"];

let root: Root | null = null;
let host: HTMLDivElement;
beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => { root?.unmount(); });
  root = null;
  host.remove();
  document.body.innerHTML = "";
});

function renderPanel(openIndex?: number) {
  const bots = NAMES.map((name, i) => ({
    id: `b${i}`, threadId: `t${i}`, name, title: `Role ${i}`, messages: [],
  } as unknown as Bot));
  const rows: TeamStatusRowData[] = bots.map((bot) => ({ bot, kind: "idle", threadId: bot.threadId, since: null }));
  act(() => {
    root!.render(createElement(TeamStatusPanel, { rows, bots, openBot: openIndex !== undefined ? bots[openIndex] : undefined, onClose: () => {}, onOpen: () => {} }));
  });
  const panel = document.querySelector("[data-team-status-panel]")!;
  const scroller = panel.querySelector<HTMLElement>('[class*="overflow-y-auto"]')!;
  return { panel, scroller, bots };
}

describe("the Team list order", () => {
  it("leads with the chief of staff, then alphabetically, while a bot that needs you still leads", () => {
    const bot = (name: string, extra: Record<string, unknown> = {}) =>
      ({ id: name, threadId: `t-${name}`, name, messages: [], tasks: [], ...extra } as unknown as Bot);
    expect(teamStatusRows([bot("Astra"), bot("Jules", { chiefOfStaff: true }), bot("Jojo")], {})
      .map((row) => row.bot.name)).toEqual(["Jules", "Astra", "Jojo"]);
    expect(teamStatusRows([bot("Astra"), bot("Jules", { chiefOfStaff: true }), bot("Opal", { activity: "waiting-on-you" })], {})
      .map((row) => row.bot.name)).toEqual(["Opal", "Jules", "Astra"]);
  });
});

describe("the Team sheet list", () => {
  it("sizes its scroller by flex layout, never by percentage height, so a long list scrolls inside the sheet", () => {
    const { panel, scroller } = renderPanel();
    expect(panel.querySelectorAll("[data-team-status-row]")).toHaveLength(10);
    expect(scroller.className.split(" ")).toContain("flex-1");
    expect(scroller.className.split(" ")).toContain("min-h-0");
    expect(scroller.className.split(" ")).not.toContain("h-full");
    expect(scroller.className.split(" ")).not.toContain("absolute");
    expect(scroller.parentElement!.className.split(" ")).toContain("flex-col");
  });

  it("keeps the Team/Plan/Approvals tabs outside the list scroller, so scrolling the list never moves them", () => {
    const { panel, scroller } = renderPanel();
    const tabs = panel.querySelector('[role="tablist"]')!;
    expect(scroller.contains(tabs)).toBe(false);
    expect(tabs.parentElement).toBe(panel);
  });

  it("shows the plan's micro-bar only on the open thread's row, never on every bot", () => {
    // The V7 capture seeded the same plan under every thread: every row then
    // showed the same 1/3. The plan belongs to the open thread, so only its
    // row carries the bar.
    const plan = JSON.stringify({ version: 1, steps: [
      { id: "s1", text: "Ask for the GitHub username", done: true },
      { id: "s2", text: "Draft the plan", done: false },
      { id: "s3", text: "Send it", done: false },
    ] });
    for (let i = 0; i < 10; i++) window.localStorage.setItem(`omb-team-plan:v1:t${i}`, plan);
    const { panel } = renderPanel(0);
    expect(panel.querySelectorAll("[data-team-plan-bar]")).toHaveLength(1);
    expect(panel.querySelector("[data-team-status-row='b0'] [data-team-plan-bar]")).not.toBeNull();
    expect(panel.querySelector("[data-team-status-row='b0']")?.textContent).toContain("1/3");
    for (let i = 0; i < 10; i++) window.localStorage.removeItem(`omb-team-plan:v1:t${i}`);
  });

  it("shows no micro-bar when no thread is open", () => {
    window.localStorage.setItem("omb-team-plan:v1:t0", JSON.stringify({ version: 1, steps: [
      { id: "s1", text: "Ask for the GitHub username", done: true },
      { id: "s2", text: "Draft the plan", done: false },
    ] }));
    const { panel } = renderPanel();
    expect(panel.querySelectorAll("[data-team-plan-bar]")).toHaveLength(0);
    window.localStorage.removeItem("omb-team-plan:v1:t0");
  });

  it("shows the bottom fade while more rows sit below, and hides it once scrolled to the end", () => {
    const { panel, scroller } = renderPanel();
    const fade = () => panel.querySelector('[class*="bg-gradient-to-t"]');
    expect(fade()).toBeNull();
    Object.defineProperty(scroller, "scrollHeight", { configurable: true, get: () => 645 });
    Object.defineProperty(scroller, "clientHeight", { configurable: true, get: () => 551 });
    Object.defineProperty(scroller, "scrollTop", { configurable: true, get: () => 0 });
    act(() => { scroller.dispatchEvent(new Event("scroll")); });
    expect(fade()).not.toBeNull();
    Object.defineProperty(scroller, "scrollTop", { configurable: true, get: () => 94 });
    act(() => { scroller.dispatchEvent(new Event("scroll")); });
    expect(fade()).toBeNull();
  });
});
