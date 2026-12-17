// @vitest-environment happy-dom
// Bulk delete (`BulkSelectBar`): confirming a bulk delete waits out the
// Undo toast before it reaches the server, and Undo drops it entirely.
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UNDO_TOAST_MS } from "./UndoToast";
import { BulkSelectBar, type BulkDeleteResult } from "./BulkSelectBar";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let root: Root;

const rows = [
  { threadId: "a", title: "Old chat" },
  { threadId: "b", title: "Other chat" },
];

beforeEach(() => {
  vi.useFakeTimers();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => { root.unmount(); });
  host.remove();
  document.body.innerHTML = "";
  vi.useRealTimers();
});

function renderBar(onDelete: (ids: string[]) => Promise<BulkDeleteResult>, onChange = vi.fn()) {
  act(() => {
    root.render(createElement(BulkSelectBar, {
      rows, selected: new Set(["a", "b"]), freshConversation: false, onChange, onDelete,
    }));
  });
  return onChange;
}

function barButton(label: string): HTMLButtonElement {
  const found = [...host.querySelectorAll("button")].find((el) => el.textContent?.trim() === label);
  if (!found) throw new Error(`no bar button ${label}`);
  return found as HTMLButtonElement;
}

function dialogConfirm(label: string): HTMLButtonElement {
  const dialog = document.querySelector('[role="alertdialog"]');
  if (!dialog) throw new Error("no confirm dialog");
  const found = [...dialog.querySelectorAll("button")].find((el) => el.textContent?.trim() === label);
  if (!found) throw new Error(`no dialog button ${label}`);
  return found as HTMLButtonElement;
}

function undoButton(): HTMLButtonElement | undefined {
  return [...document.body.querySelectorAll("button")].find((el) => /Undo/.test(el.textContent ?? "")) as HTMLButtonElement | undefined;
}

function confirmDelete() {
  act(() => { barButton("Delete 2").click(); });
  expect(document.querySelector('[role="alertdialog"]')?.textContent).toContain("Delete selected threads (2)?");
  act(() => { dialogConfirm("Delete 2").click(); });
}

describe("BulkSelectBar undo", () => {
  it("holds the bulk delete for the toast window, then sends it and clears the selection", async () => {
    const onDelete = vi.fn(async (ids: string[]): Promise<BulkDeleteResult> => ({ responses: [{ deleted: ids, refused: [] }] }));
    const onChange = renderBar(onDelete);
    confirmDelete();
    expect(onDelete).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("Deleting 2 conversations…");
    expect(undoButton()).toBeDefined();
    expect(barButton("Deleting…").disabled).toBe(true);
    act(() => { vi.advanceTimersByTime(UNDO_TOAST_MS - 1); });
    expect(onDelete).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    await act(async () => {});
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(["a", "b"]);
    expect(onChange).toHaveBeenCalledWith(expect.any(Function));
    const next = (onChange.mock.calls.at(-1)?.[0] as (previous: Set<string>) => Set<string>)(new Set(["a", "b"]));
    expect([...next]).toEqual([]);
    expect(document.body.textContent).toContain("Deleted: 2.");
    expect(barButton("Delete 2").disabled).toBe(false);
  });

  it("drops the bulk delete entirely when Undo is tapped inside the window", async () => {
    const onDelete = vi.fn(async (ids: string[]): Promise<BulkDeleteResult> => ({ responses: [{ deleted: ids, refused: [] }] }));
    const onChange = renderBar(onDelete);
    confirmDelete();
    act(() => { undoButton()!.click(); });
    expect(document.body.textContent).not.toContain("Deleting 2 conversations…");
    act(() => { vi.advanceTimersByTime(10_000); });
    await act(async () => {});
    expect(onDelete).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(barButton("Delete 2").disabled).toBe(false);
  });
});
