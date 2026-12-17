import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { t } from "@/lib/i18n";

export type Toast = { text: string; undo: () => void };

/** The Undo window: an approval decision waits this long before it is sent. */
export const UNDO_TOAST_MS = 6000;

const SHOWN_MS = UNDO_TOAST_MS;

/** A toast with Undo, kept for a few seconds; a newer one replaces it. */
export function useUndoToast(): [toast: Toast | null, show: (toast: Toast | null) => void] {
  const [toast, setToast] = useState<Toast | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);
  return [toast, setToast];
}

/** A destructive action held behind the Undo toast: Undo drops it, the window runs it. */
export function useHeldUndo(): { toast: Toast | null; dismiss: () => void; held: boolean; hold: (text: string, execute: () => void, onUndo?: () => void) => boolean } {
  const [toast, show] = useUndoToast();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [held, setHeld] = useState(false);
  const dismiss = useCallback(() => show(null), [show]);
  const hold = useCallback((text: string, execute: () => void, onUndo?: () => void): boolean => {
    if (timer.current !== null) return false;
    setHeld(true);
    show({
      text,
      undo: () => {
        if (timer.current !== null) { window.clearTimeout(timer.current); timer.current = null; }
        setHeld(false);
        onUndo?.();
      },
    });
    timer.current = window.setTimeout(() => { timer.current = null; setHeld(false); execute(); }, UNDO_TOAST_MS);
    return true;
  }, [show]);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  return { toast, dismiss, held, hold };
}

export function UndoToast({ toast, onDone }: { toast: Toast | null; onDone: () => void }) {
  const [secondsLeft, setSecondsLeft] = useState(Math.ceil(SHOWN_MS / 1000));
  useEffect(() => {
    if (!toast) return;
    setSecondsLeft(Math.ceil(SHOWN_MS / 1000));
    const timer = window.setInterval(() => setSecondsLeft((left) => Math.max(0, left - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [toast]);
  if (!toast) return null;
  return createPortal(
    <div role="status" className="fixed bottom-4 start-[calc(var(--rail-beside,0px)_+_1rem)] z-[60] flex max-w-[340px] items-center gap-3 rounded-xl border border-hairline/50 bg-card px-3.5 py-2.5 text-[13px] text-ink shadow-xl animate-fade-in motion-reduce:animate-none">
      <span className="min-w-0 line-clamp-2">{toast.text}</span>
      <button type="button" onClick={() => { toast.undo(); onDone(); }} className="shrink-0 rounded-md px-1.5 py-0.5 font-medium text-accent-text hover:bg-ink/[0.06]">{secondsLeft > 0 ? t("common.undoSeconds", { seconds: secondsLeft }) : t("common.undo")}</button>
    </div>,
    document.body,
  );
}
