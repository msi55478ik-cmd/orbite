import { useLayoutEffect, useState, type RefObject } from "react";

/** Must equal Tailwind `gap-3` on the transcript stack. */
export const TRANSCRIPT_GAP = "0.75rem";

/** Extra end clearance so quick replies and the skill pill never slide under the composer. */
export const TRANSCRIPT_END_EXTRA = "1rem";

const FALLBACK_COMPOSER_PX = 64;

export function transcriptEndPad(composerHeightPx: number): string {
  const height = Number.isFinite(composerHeightPx)
    ? Math.max(0, Math.ceil(composerHeightPx))
    : FALLBACK_COMPOSER_PX;
  return `calc(${height}px + ${TRANSCRIPT_GAP} + ${TRANSCRIPT_END_EXTRA})`;
}

export function messageBoxHeight(dock: Pick<DOMRect, "bottom">, box: Pick<DOMRect, "top"> | undefined): number {
  return box ? Math.max(0, dock.bottom - box.top) : 0;
}

/** How far the jump-to-latest button sticks out above the dock. */
export function jumpButtonOverhangPx(dockTop: number, buttonTop: number | undefined): number {
  return buttonTop === undefined ? 0 : Math.max(0, dockTop - buttonTop);
}

export function useComposerDockPad(ref: RefObject<HTMLElement | null>) {
  const [height, setHeight] = useState(0);
  const [box, setBox] = useState(0);
  const [fabOverhang, setFabOverhang] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const apply = () => {
      const dock = el.getBoundingClientRect();
      const button = el.querySelector("[data-jump-to-latest]") ?? el.parentElement?.querySelector(":scope > [data-jump-to-latest]");
      setFabOverhang(jumpButtonOverhangPx(dock.top, button?.getBoundingClientRect().top));
      setHeight(dock.height);
      setBox(messageBoxHeight(dock, el.querySelector("[data-look=composer]")?.getBoundingClientRect()));
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(el);
    const mounts = new MutationObserver(apply);
    mounts.observe(el, { childList: true });
    const parent = el.parentElement;
    if (parent) mounts.observe(parent, { childList: true });
    return () => {
      observer.disconnect();
      mounts.disconnect();
    };
  }, [ref]);
  const measured = height > 0 ? height : FALLBACK_COMPOSER_PX;
  return { pad: transcriptEndPad(measured + fabOverhang), height: measured, box: box > 0 ? box : measured };
}
