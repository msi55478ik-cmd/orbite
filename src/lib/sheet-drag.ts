// Bottom-sheet drag-to-dismiss, ported from TeamStatus's handle
// (`TeamStatus.tsx`, SHEET_DISMISS_DRAG_PX = 64, snap-back 150 ms
// ease-out). Dragging the sheet's header down past 64 px closes it;
// releasing above snaps it back. A drag never starts on an
// interactive element inside the handle, so buttons and fields keep
// working. The transform lives on the sheet, the handlers on its
// header (the grabber is a CSS ::before, it cannot hold handlers).
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { tapHaptic } from "./haptics";

/** Drag distance that dismisses the sheet (TeamStatus's constant). */
export const SHEET_DISMISS_DRAG_PX = 64;

export function useSheetDrag(onClose: () => void) {
  const dragStartY = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button, input, textarea, select, a, [role='button']")) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (dragStartY.current === null) return;
    setDragOffset(Math.max(0, event.clientY - dragStartY.current));
  };
  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (dragStartY.current === null) return;
    const delta = Math.max(0, event.clientY - dragStartY.current);
    dragStartY.current = null;
    if (delta >= SHEET_DISMISS_DRAG_PX) { tapHaptic(10); onClose(); }
    else setDragOffset(0);
  };
  const cancelDrag = () => {
    dragStartY.current = null;
    setDragOffset(0);
  };

  return {
    dragOffset,
    sheetClassName:
      dragStartY.current === null ? "transition-transform duration-150 ease-out motion-reduce:transition-none" : "",
    sheetStyle: dragOffset > 0 ? { transform: `translateY(${dragOffset}px)` } : undefined,
    handleProps: {
      onPointerDown: startDrag,
      onPointerMove: moveDrag,
      onPointerUp: endDrag,
      onPointerCancel: cancelDrag,
    },
  };
}
