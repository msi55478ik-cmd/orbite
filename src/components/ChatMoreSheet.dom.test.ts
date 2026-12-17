// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SidebarMenuItem } from "./SidebarPopoverMenu";

const { ChatMoreSheet } = await import("./ChatMoreSheet");

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

const item = (key: string, label: string, extra: Partial<SidebarMenuItem> = {}): SidebarMenuItem => ({
  key, label, onSelect: vi.fn(), ...extra,
});

function renderSheet(items: SidebarMenuItem[], onClose = vi.fn()) {
  act(() => {
    root!.render(createElement(ChatMoreSheet, { items, open: true, onClose }));
  });
  const panel = document.querySelector("[data-chat-more-sheet]")!;
  return { panel, onClose };
}

describe("ChatMoreSheet, the phone ⋯ as a bottom action sheet", () => {
  it("is bottom-anchored with a grabber and a Cancel button, never a dropdown", () => {
    const { panel } = renderSheet([item("find", "Find in conversation"), item("copy", "Copy as Markdown")]);
    const scrim = panel.parentElement!;
    expect(scrim.className).toContain("items-end");
    expect(panel.className).toContain("rounded-t-2xl");
    expect(panel.className).toContain("rounded-b-none");
    expect(panel.getAttribute("role")).toBe("menu");
    expect(document.querySelector("[data-chat-more-sheet-handle]")).not.toBeNull();
    const cancel = [...panel.querySelectorAll("button")].find((b) => b.textContent === "Cancel");
    expect(cancel).toBeDefined();
    expect(panel.textContent).toContain("Find in conversation");
  });

  it("runs the item and closes, except keep-open items", () => {
    const copy = item("copy", "Copy as Markdown", { keepOpen: true });
    const find = item("find", "Find in conversation");
    const { panel, onClose } = renderSheet([find, copy]);
    act(() => { (panel.querySelector('[data-menu-key="find"]') as HTMLElement).click(); });
    expect(find.onSelect).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => { (panel.querySelector('[data-menu-key="copy"]') as HTMLElement).click(); });
    expect(copy.onSelect).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("expands a submenu inline and runs its rows", () => {
    const first = item("thread:main", "Our chat");
    const threads = item("threads", "All threads", { submenu: [first, item("thread:side", "Trip plan")] });
    const { panel, onClose } = renderSheet([threads]);
    expect(panel.querySelector('[data-menu-key="thread:main"]')).toBeNull();
    act(() => { (panel.querySelector('[data-menu-key="threads"]') as HTMLElement).click(); });
    expect(panel.querySelector('[data-menu-key="thread:main"]')).not.toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    act(() => { (panel.querySelector('[data-menu-key="thread:main"]') as HTMLElement).click(); });
    expect(first.onSelect).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on Cancel and on Escape", () => {
    const { panel, onClose } = renderSheet([item("find", "Find in conversation")]);
    act(() => {
      [...panel.querySelectorAll("button")].find((b) => b.textContent === "Cancel")!.click();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    act(() => {
      window.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("renders nothing when closed", () => {
    act(() => {
      root!.render(createElement(ChatMoreSheet, { items: [item("find", "Find")], open: false, onClose: vi.fn() }));
    });
    expect(document.querySelector("[data-chat-more-sheet]")).toBeNull();
  });
});
