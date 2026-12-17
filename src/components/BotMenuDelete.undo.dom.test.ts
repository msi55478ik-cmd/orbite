// @vitest-environment happy-dom
// Delete-all-threads (`useDeleteAllThreads`): confirming waits out the
// Undo toast before it reaches the server, and Undo drops it entirely.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { api, initialState, type AppState, type Bot } from "@/state/store";
import { UNDO_TOAST_MS } from "./UndoToast";
import { useDeleteAllThreads } from "./BotMenuDelete";

const dispatchSpy = vi.fn();
const cannedState = vi.hoisted(() => ({ state: null as unknown as AppState }));

vi.mock("@/state/store-select", () => ({
  useStoreDispatch: () => dispatchSpy,
  useStoreSelector: (select: (state: unknown) => unknown) => select(cannedState.state),
  sameFields: (a: unknown, b: unknown) => a === b,
}));
vi.mock("@/state/store", async (original) => ({ ...await original<typeof import("@/state/store")>(), api: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let root: Root;

const bot: Bot = {
  id: "maus", threadId: "open", name: "Maus", title: "", description: "", notifications: true,
  color: "green", unread: false, messages: [], modelSelection: { instanceId: "fake", model: "test" },
  tasks: [
    { threadId: "open", title: "Open chat", createdAt: 3 },
    { threadId: "pinned", title: "Pinned chat", createdAt: 2, pinned: true },
    { threadId: "run", title: "Morning brief run", createdAt: 1, routineRunId: "run-1" },
  ],
};

function Harness() {
  const d = useDeleteAllThreads();
  return createElement("div", null,
    createElement("button", { onClick: () => d.ask("maus") }, "ask"),
    d.dialog);
}

beforeEach(() => {
  vi.useFakeTimers();
  dispatchSpy.mockClear();
  vi.mocked(api).mockClear();
  cannedState.state = { ...initialState, bots: [bot], forkPanel: null, groups: [] };
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => { root.render(createElement(Harness)); });
});

afterEach(async () => {
  await act(async () => { root.unmount(); });
  host.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function clickButton(label: string, scope: ParentNode = document.body) {
  const found = [...scope.querySelectorAll("button")].find((el) => el.textContent?.trim() === label);
  if (!found) throw new Error(`no ${label} button`);
  act(() => { found.click(); });
}

function undoButton(): HTMLButtonElement | undefined {
  return [...document.body.querySelectorAll("button")].find((el) => /Undo/.test(el.textContent ?? "")) as HTMLButtonElement | undefined;
}

function askAndConfirm() {
  clickButton("ask", host);
  expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain("Delete all threads (2)?");
  clickButton("Delete 2", document.querySelector('[role="alertdialog"]')!);
}

describe("useDeleteAllThreads undo", () => {
  it("holds the delete-all for the toast window, then sends it", async () => {
    const post = vi.mocked(api);
    post.mockResolvedValueOnce({ deleted: ["open", "pinned"], refused: [] });
    askAndConfirm();
    expect(post).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("Deleting 2 conversations…");
    expect(undoButton()).toBeDefined();
    act(() => { vi.advanceTimersByTime(UNDO_TOAST_MS - 1); });
    expect(post).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    await act(async () => {});
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith("/api/bots/maus/tasks/delete", { method: "POST", body: JSON.stringify({ threadIds: ["open", "pinned"] }) });
    expect(dispatchSpy).toHaveBeenCalledWith({ type: "notice", notice: { kind: "note", botName: null, text: "Deleted: 2." } });
  });

  it("drops the delete-all entirely when Undo is tapped inside the window", async () => {
    const post = vi.mocked(api);
    askAndConfirm();
    act(() => { undoButton()!.click(); });
    expect(document.body.textContent).not.toContain("Deleting 2 conversations…");
    act(() => { vi.advanceTimersByTime(10_000); });
    await act(async () => {});
    expect(post).not.toHaveBeenCalled();
    expect(dispatchSpy).not.toHaveBeenCalled();
  });
});
