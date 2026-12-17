// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLocale } from "@/lib/i18n";
import { initialState, StoreProvider, type AppState, type Message } from "@/state/store";
import type { McpChangeRequest } from "../../shared/mcp-request";

const dispatchSpy = vi.fn();
const cannedState = vi.hoisted(() => ({ state: null as unknown as AppState }));

vi.mock("@/state/store-select", () => ({
  useStoreDispatch: () => dispatchSpy,
  useStoreSelector: (select: (state: unknown) => unknown) => select(cannedState.state),
  sameFields: (a: unknown, b: unknown) => a === b,
}));
vi.mock("@/state/api", async (original) => {
  const mod = await original<typeof import("@/state/api")>();
  return { ...mod, api: vi.fn(async () => ({})) };
});

const { OptionCard } = await import("./OptionCard");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.useFakeTimers();
  dispatchSpy.mockClear();
  cannedState.state = { ...initialState, bots: [], forkPanel: null, groups: [] };
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => { root.unmount(); });
  host.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
  setLocale("en");
});

function message(action: McpChangeRequest["action"], option: string): Message {
  return {
    id: "mcp-card", role: "bot", kind: "options", at: 1,
    card: {
      title: `${option} linear?`, subtitle: "https://mcp.linear.app/mcp", options: [option, "Cancel"],
      requestId: "mcp-request", tool: "mcp_server", fixedOptions: true,
      mcpRequest: { requestId: "mcp-request", botId: "bot-1", threadId: "thread-1", action, name: "linear", targetHash: "0".repeat(64) },
    },
  };
}

const render = (msg: Message) => {
  const bot = {
    id: "bot-1", threadId: "thread-1", name: "Bot", messages: [msg],
  } as unknown as AppState["bots"][number];
  cannedState.state = { ...initialState, bots: [bot], forkPanel: null, groups: [] };
  act(() => {
    root.render(createElement(StoreProvider, null,
      createElement(OptionCard, { botId: "bot-1", threadId: "thread-1", message: msg })));
  });
};
const buttons = () => [...host.querySelectorAll<HTMLButtonElement>("[data-ask-choice]")];
// An MCP answer waits out the Undo toast (6000 ms) before it is dispatched.
const flushAnswer = () => act(() => { vi.advanceTimersByTime(6000); });

const actions = [
  ["enable", "Turn on", "Ligar"],
  ["update", "Change", "Alterar"],
  ["remove", "Remove", "Remover"],
] as const;

describe("MCP option cards", () => {
  it.each(actions)("localizes MCP %s choices but answers with their original protocol tokens", (action, english, portuguese) => {
    const card = message(action, english);
    render(card);
    expect(buttons().map((button) => button.textContent)).toEqual([english, "Cancel"]);
    setLocale("pt-br");
    render(card);
    expect(buttons().map((button) => button.textContent)).toEqual([portuguese, "Cancelar"]);
    act(() => buttons()[0]!.click());
    expect(dispatchSpy).not.toHaveBeenCalled();
    flushAnswer();
    expect(dispatchSpy).toHaveBeenLastCalledWith({ type: "answerCard", botId: "bot-1", threadId: "thread-1", messageId: "mcp-card", answer: english, groupId: undefined });
    act(() => buttons()[1]!.click());
    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    flushAnswer();
    expect(dispatchSpy).toHaveBeenLastCalledWith({ type: "answerCard", botId: "bot-1", threadId: "thread-1", messageId: "mcp-card", answer: "Cancel", groupId: undefined });
    expect(card.card!.options).toEqual([english, "Cancel"]);
  });

  it.each(actions)("localizes a settled MCP %s answer without changing the saved answer", (action, english, portuguese) => {
    const card = message(action, english);
    card.card!.answered = "answer";
    card.card!.answeredText = english;
    render(card);
    expect(host.textContent).toContain(english);
    setLocale("pt-br");
    render(card);
    expect(host.textContent).toContain(portuguese);
    expect(card.card!.answeredText).toBe(english);
    expect(host.querySelector("[data-ask-choice]")).toBeNull();
  });

  it("leaves bot-authored choices unchanged when there is no MCP request", () => {
    const card = message("update", "Change");
    delete card.card!.mcpRequest;
    setLocale("pt-br");
    render(card);
    expect(buttons().map((button) => button.textContent)).toEqual(["Change", "Cancel"]);
  });
});
