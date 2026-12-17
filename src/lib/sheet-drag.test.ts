// Bottom-sheet drag-to-dismiss (`sheet-drag.ts`): past the 64 px
// threshold the sheet closes, below it snaps back.
// @vitest-environment happy-dom
import { act, createElement, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SHEET_DISMISS_DRAG_PX, useSheetDrag } from "./sheet-drag";

function Harness({ onClose }: { onClose: () => void }) {
  const drag = useSheetDrag(onClose);
  const [closed, setClosed] = useState(false);
  return createElement(
    "div",
    { "data-testid": "sheet", className: drag.sheetClassName, style: drag.sheetStyle },
    createElement("div", { "data-testid": "handle", ...drag.handleProps }, "handle"),
    createElement("button", { type: "button", onClick: () => setClosed(true) }, closed ? "closed" : "open"),
  );
}

function render(onClose: () => void) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  flushSync(() => root.render(createElement(Harness, { onClose })));
  return {
    container,
    done: () => { root.unmount(); container.remove(); },
  };
}

async function pointer(target: Element, type: string, clientY: number) {
  const event = new PointerEvent(type, { bubbles: true, clientY, pointerType: "touch" });
  await act(async () => { target.dispatchEvent(event); });
}

describe("useSheetDrag", () => {
  afterEach(() => { document.body.innerHTML = ""; });

  it("pulses once on a dismissing drag and stays silent on a snap-back", async () => {
    const vibrate = vi.fn();
    vi.stubGlobal("navigator", { vibrate });
    try {
      const onClose = vi.fn();
      const { container, done } = render(onClose);
      try {
        const handle = container.querySelector("[data-testid='handle']")!;
        await pointer(handle, "pointerdown", 100);
        await pointer(handle, "pointermove", 100 + SHEET_DISMISS_DRAG_PX + 10);
        await pointer(handle, "pointerup", 100 + SHEET_DISMISS_DRAG_PX + 10);
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(vibrate).toHaveBeenCalledTimes(1);
        expect(vibrate).toHaveBeenCalledWith(10);
      } finally { done(); }
      const { container: second, done: doneSecond } = render(vi.fn());
      try {
        const handle = second.querySelector("[data-testid='handle']")!;
        await pointer(handle, "pointerdown", 100);
        await pointer(handle, "pointermove", 120);
        await pointer(handle, "pointerup", 120);
        expect(vibrate).toHaveBeenCalledTimes(1);
      } finally { doneSecond(); }
    } finally { vi.unstubAllGlobals(); }
  });

  it("closes past the 64 px threshold and follows the finger before that", async () => {
    const onClose = vi.fn();
    const { container, done } = render(onClose);
    try {
      const handle = container.querySelector("[data-testid='handle']")!;
      const sheet = container.querySelector("[data-testid='sheet']")!;
      await pointer(handle, "pointerdown", 100);
      await pointer(handle, "pointermove", 140);
      expect((sheet as HTMLElement).style.transform).toBe("translateY(40px)");
      await pointer(handle, "pointermove", 100 + SHEET_DISMISS_DRAG_PX + 10);
      await pointer(handle, "pointerup", 100 + SHEET_DISMISS_DRAG_PX + 10);
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally { done(); }
  });

  it("snaps back below the threshold and never starts on a button", async () => {
    const onClose = vi.fn();
    const { container, done } = render(onClose);
    try {
      const handle = container.querySelector("[data-testid='handle']")!;
      const sheet = container.querySelector("[data-testid='sheet']")!;
      const button = container.querySelector("button")!;
      await pointer(button, "pointerdown", 100);
      await pointer(button, "pointermove", 200);
      await pointer(button, "pointerup", 200);
      expect(onClose).not.toHaveBeenCalled();
      expect((sheet as HTMLElement).style.transform).toBe("");
      await pointer(handle, "pointerdown", 100);
      await pointer(handle, "pointermove", 130);
      expect((sheet as HTMLElement).style.transform).toBe("translateY(30px)");
      await pointer(handle, "pointerup", 130);
      expect(onClose).not.toHaveBeenCalled();
      expect((sheet as HTMLElement).style.transform).toBe("");
    } finally { done(); }
  });
});
