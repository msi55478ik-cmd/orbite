import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]';

/** Whether a menu or list that this control opened is showing: then Escape is the control's, to close it. */
function opensPopupNow(target: EventTarget | null): boolean {
  const closest = (target as Partial<Element> | null)?.closest;
  return typeof closest === "function" && Boolean(closest.call(target, '[aria-haspopup][aria-expanded="true"], [role="combobox"][aria-expanded="true"]'));
}

/** The dialog element needs `tabIndex={-1}` so it can take focus when it has no field to start in. */
export function useModalDialog(dialogRef: RefObject<HTMLElement | null>, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.contains(document.activeElement)) dialog.focus();
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
      .filter((element) => element.getAttribute("tabindex") !== "-1" && !element.closest("[hidden], [inert]"));
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape") {
        if (opensPopupNow(event.target)) return;
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const controls = focusable();
      if (!controls.length) return event.preventDefault();
      const first = controls[0]!;
      const last = controls[controls.length - 1]!;
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement) || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener("keydown", onKey);
    // Escape also reaches the dialog from outside it: focus can sit behind the dialog (the chat
    // behind a sheet), where the dialog's own listener never fires.
    const onWindowKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.key !== "Escape") return;
      if (dialog.contains(event.target as Node | null)) return;
      if (opensPopupNow(event.target)) return;
      // A dialog stacked over this one owns the Escape: closing the dialog
      // underneath would drop the person out of both.
      const target = event.target as Partial<Element> | null;
      if (typeof target?.closest === "function" && target.closest('[role="dialog"]')) return;
      event.preventDefault();
      event.stopPropagation();
      onCloseRef.current();
    };
    if (typeof window !== "undefined") window.addEventListener("keydown", onWindowKey);
    return () => {
      dialog.removeEventListener("keydown", onKey);
      if (typeof window !== "undefined") window.removeEventListener("keydown", onWindowKey);
      previousFocus?.focus();
    };
  }, [dialogRef]);
}
