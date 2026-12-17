// @vitest-environment happy-dom
// Undo Allow/Deny (`OptionCard`): an approval decision waits out the Undo
// toast before it reaches the server, and Undo drops it entirely.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { initialState, StoreProvider, type AppState, type Message } from "@/state/store";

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

let host: HTMLElement;
let root: Root;

const approvalMessage = (): Message => ({
  id: "m1",
  role: "bot",
  kind: "options",
  at: 1,
  card: {
    title: "Approval needed",
    subtitle: "run rm -rf",
    options: ["Allow", "Deny"],
    requestId: "req-1",
    tool: "Bash",
  },
} as unknown as Message);

beforeEach(() => {
  vi.useFakeTimers();
  dispatchSpy.mockClear();
  const bot = {
    id: "b1",
    threadId: "t1",
    name: "Jules",
    messages: [approvalMessage()],
  } as unknown as AppState["bots"][number];
  cannedState.state = { ...initialState, bots: [bot], forkPanel: null, groups: [] };
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => { root.unmount(); });
  host.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderCard() {
  act(() => {
    root.render(createElement(StoreProvider, null,
      createElement(OptionCard, { botId: "b1", threadId: "t1", message: approvalMessage() })));
  });
}

function choice(label: string): HTMLButtonElement {
  const button = [...host.querySelectorAll("button")].find((el) => el.textContent?.trim() === label);
  if (!button) throw new Error(`no ${label} choice`);
  return button as HTMLButtonElement;
}

function undoButton(): HTMLButtonElement | undefined {
  return [...document.body.querySelectorAll("button")].find((el) => /Undo/.test(el.textContent ?? "")) as HTMLButtonElement | undefined;
}

describe("Undo Allow/Deny", () => {
  it("holds the Allow decision for the toast window, then sends it", () => {
    renderCard();
    act(() => { choice("Allow").click(); });
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("Allowed");
    expect(undoButton()).toBeDefined();
    expect(choice("Deny").disabled).toBe(true);
    act(() => { vi.advanceTimersByTime(5999); });
    expect(dispatchSpy).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({
      type: "answerCard",
      messageId: "m1",
      answer: "Allow",
    }));
  });

  it("drops the decision entirely when Undo is tapped inside the window", () => {
    renderCard();
    act(() => { choice("Deny").click(); });
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("Denied");
    act(() => { undoButton()!.click(); });
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(choice("Deny").disabled).toBe(false);
  });

  it("vibrates 20 ms on an approval decision, and not on a plain answer", () => {
    const vibrate = vi.fn();
    vi.stubGlobal("navigator", { vibrate });
    renderCard();
    act(() => { choice("Allow").click(); });
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledWith(20);
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it("sends a plain question answer at once, with no hold", () => {
    const question = approvalMessage();
    question.card = { ...question.card!, requestId: undefined, tool: undefined, options: ["Yes", "No"] };
    const bot = cannedState.state.bots[0]!;
    cannedState.state = { ...cannedState.state, bots: [{ ...bot, messages: [question] }] };
    act(() => {
      root.render(createElement(StoreProvider, null,
        createElement(OptionCard, { botId: "b1", threadId: "t1", message: question })));
    });
    act(() => { choice("Yes").click(); });
    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({ type: "answerCard", answer: "Yes" }));
    expect(document.body.textContent).not.toContain("Allowed");
  });
});
