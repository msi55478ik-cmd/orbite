// @vitest-environment happy-dom
// Archived bot delete (`ArchivedBotsPanel`): confirming a delete waits out
// the Undo toast before it reaches the store, and Undo drops it entirely.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { initialState, type AppState, type Bot } from "@/state/store";
import { UNDO_TOAST_MS } from "./UndoToast";
import { ArchivedBotsPanel } from "./ArchivedBotsPanel";

const dispatchSpy = vi.fn();
const cannedState = vi.hoisted(() => ({ state: null as unknown as AppState }));

vi.mock("@/state/store-select", () => ({
  useStoreDispatch: () => dispatchSpy,
  useStoreSelector: (select: (state: unknown) => unknown) => select(cannedState.state),
  sameFields: (a: unknown, b: unknown) => a === b,
}));
vi.mock("@/lib/thread-preferences", () => ({ useShowThreads: () => true }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let root: Root;

const waffle = (id: string, name: string): Bot => ({
  id, threadId: `thread-${id}`, name, title: `Archived ${name.toLowerCase()}`, description: "",
  notifications: true, color: "green", unread: false, hidden: true,
  modelSelection: { instanceId: "claude", model: "test" }, messages: [],
});
const bots = [waffle("waffle", "Waffle"), waffle("crumpet", "Crumpet")];

beforeEach(() => {
  vi.useFakeTimers();
  dispatchSpy.mockClear();
  cannedState.state = { ...initialState, deletingBots: {}, forkPanel: null, groups: [] };
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => {
    root.render(createElement(ArchivedBotsPanel, { bots, onClose: vi.fn(), onRestored: vi.fn() }));
  });
});

afterEach(async () => {
  await act(async () => { root.unmount(); });
  host.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

function clickButton(label: string, scope: ParentNode = document.body) {
  const found = [...scope.querySelectorAll("button")].find((el) => el.textContent?.trim() === label);
  if (!found) throw new Error(`no ${label} button`);
  act(() => { found.click(); });
}

function clickAria(label: string) {
  const found = document.querySelector(`button[aria-label="${label}"]`);
  if (!found) throw new Error(`no button aria-label ${label}`);
  act(() => { (found as HTMLButtonElement).click(); });
}

function undoButton(): HTMLButtonElement | undefined {
  return [...document.body.querySelectorAll("button")].find((el) => /Undo/.test(el.textContent ?? "")) as HTMLButtonElement | undefined;
}

describe("ArchivedBotsPanel undo", () => {
  it("holds a single bot delete for the toast window, then dispatches it", () => {
    clickAria("Delete Waffle");
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain("Delete Waffle?");
    clickButton("Delete", document.querySelector('[role="alertdialog"]')!);
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("Deleting Waffle…");
    expect(undoButton()).toBeDefined();
    act(() => { vi.advanceTimersByTime(UNDO_TOAST_MS - 1); });
    expect(dispatchSpy).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(dispatchSpy).toHaveBeenCalledTimes(1);
    expect(dispatchSpy).toHaveBeenCalledWith({ type: "deleteBot", botId: "waffle" });
  });

  it("drops a single bot delete entirely when Undo is tapped inside the window", () => {
    clickAria("Delete Waffle");
    clickButton("Delete", document.querySelector('[role="alertdialog"]')!);
    act(() => { undoButton()!.click(); });
    expect(document.body.textContent).not.toContain("Deleting Waffle…");
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(dispatchSpy).not.toHaveBeenCalled();
  });

  it("holds a delete-all for the toast window, then dispatches every bot", () => {
    clickButton("Delete all");
    expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain("Delete all archived bots?");
    clickButton("Delete all", document.querySelector('[role="alertdialog"]')!);
    expect(dispatchSpy).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("Deleting 2 archived bots…");
    act(() => { vi.advanceTimersByTime(UNDO_TOAST_MS); });
    expect(dispatchSpy).toHaveBeenCalledTimes(2);
    expect(dispatchSpy).toHaveBeenCalledWith({ type: "deleteBot", botId: "waffle" });
    expect(dispatchSpy).toHaveBeenCalledWith({ type: "deleteBot", botId: "crumpet" });
  });
});
