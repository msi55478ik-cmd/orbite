// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import { UndoToast } from "./UndoToast";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("UndoToast countdown", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ""; });

  const renderToast = async (locale: string) => {
    setLocale(locale);
    const undo = vi.fn();
    const onDone = vi.fn();
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    await act(async () => {
      root.render(createElement(UndoToast, { toast: { text: "Thread hidden", undo }, onDone }));
    });
    const button = () => document.querySelector("button");
    return { undo, onDone, root, button };
  };

  it("shows the seconds left and ticks down", async () => {
    const { button, root } = await renderToast("en");
    expect(button()?.textContent).toBe("Undo (6s)");
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(button()?.textContent).toBe("Undo (5s)");
    await act(async () => { vi.advanceTimersByTime(4000); });
    expect(button()?.textContent).toBe("Undo (1s)");
    await act(async () => { root.unmount(); });
  });

  it("shows the French countdown", async () => {
    const { button, root } = await renderToast("fr");
    expect(button()?.textContent).toBe("Annuler (6 s)");
    await act(async () => { root.unmount(); });
  });

  it("calls undo then onDone on click", async () => {
    const { undo, onDone, button, root } = await renderToast("en");
    await act(async () => { button()?.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    expect(undo).toHaveBeenCalledOnce();
    expect(onDone).toHaveBeenCalledOnce();
    await act(async () => { root.unmount(); });
  });
});
