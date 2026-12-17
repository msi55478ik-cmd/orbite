// @vitest-environment happy-dom
// `useHeldUndo`: a destructive action waits out the Undo toast before it
// runs, and Undo drops it entirely.
import { act, createElement, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UNDO_TOAST_MS, UndoToast, useHeldUndo } from "./UndoToast";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let root: Root;

function Harness({ onExecute }: { onExecute: () => void }) {
  const held = useHeldUndo();
  const [status, setStatus] = useState("");
  return createElement("div", null,
    createElement("button", { onClick: () => { held.hold("Deleting 2 conversations…", onExecute); } }, "delete"),
    createElement("button", { onClick: () => setStatus(held.hold("Deleting 2 conversations…", onExecute) ? "held" : "rejected") }, "delete-again"),
    createElement("span", { "data-testid": "status" }, status),
    createElement(UndoToast, { toast: held.toast, onDone: held.dismiss }));
}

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

function renderHarness(execute: () => void) {
  act(() => { root.render(createElement(Harness, { onExecute: execute })); });
}

function button(label: string): HTMLButtonElement {
  const found = [...host.querySelectorAll("button")].find((el) => el.textContent?.trim() === label)
    ?? [...document.body.querySelectorAll("button")].find((el) => el.textContent?.trim() === label);
  if (!found) throw new Error(`no ${label} button`);
  return found as HTMLButtonElement;
}

function undoButton(): HTMLButtonElement | undefined {
  return [...document.body.querySelectorAll("button")].find((el) => /Undo/.test(el.textContent ?? "")) as HTMLButtonElement | undefined;
}

describe("useHeldUndo", () => {
  it("runs the held action when the window lapses, and not before", () => {
    const execute = vi.fn();
    renderHarness(execute);
    act(() => { button("delete").click(); });
    expect(execute).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain("Deleting 2 conversations…");
    expect(undoButton()).toBeDefined();
    act(() => { vi.advanceTimersByTime(UNDO_TOAST_MS - 1); });
    expect(execute).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("drops the held action entirely when Undo is tapped inside the window", () => {
    const execute = vi.fn();
    renderHarness(execute);
    act(() => { button("delete").click(); });
    act(() => { undoButton()!.click(); });
    expect(document.body.textContent).not.toContain("Deleting 2 conversations…");
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(execute).not.toHaveBeenCalled();
  });

  it("refuses a second hold while one is pending, and still runs the first", () => {
    const execute = vi.fn();
    renderHarness(execute);
    act(() => { button("delete").click(); });
    act(() => { button("delete-again").click(); });
    expect(host.querySelector("[data-testid='status']")?.textContent).toBe("rejected");
    act(() => { vi.advanceTimersByTime(UNDO_TOAST_MS); });
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("cancels a pending delete when the component unmounts", async () => {
    const execute = vi.fn();
    renderHarness(execute);
    act(() => { button("delete").click(); });
    await act(async () => { root.unmount(); });
    act(() => { vi.advanceTimersByTime(10_000); });
    expect(execute).not.toHaveBeenCalled();
  });
});
