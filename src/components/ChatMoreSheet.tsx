import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { useModalDialog } from "@/hooks/use-modal-dialog";
import { MENU_HEADING, MENU_ITEM_SEPARATOR } from "./menu-recipe";
import type { SidebarMenuItem } from "./SidebarPopoverMenu";

const SHEET_DISMISS_DRAG_PX = 64;

function SheetRows({ items, onSelect }: { items: SidebarMenuItem[]; onSelect: (item: SidebarMenuItem) => void }) {
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  const select = (item: SidebarMenuItem) => {
    if (item.submenu) {
      setOpenSubmenu((open) => (open === item.key ? null : item.key));
      return;
    }
    onSelect(item);
  };
  return (
    <>
      {items.map((item) => (
        <div key={item.key} className="menu-stagger flex flex-col gap-1">
          {item.separatorBefore && <div role="separator" className={MENU_ITEM_SEPARATOR} />}
          {item.heading && <div className={MENU_HEADING}>{item.heading}</div>}
          <button
            type="button"
            role="menuitem"
            data-menu-key={item.key}
            title={item.title}
            disabled={item.disabled}
            aria-haspopup={item.submenu ? "menu" : undefined}
            aria-expanded={item.submenu ? openSubmenu === item.key : undefined}
            onClick={() => select(item)}
            className={cn(
              "flex min-h-12 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-[15px] leading-5 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-focus",
              item.active ? "bg-menu-active text-ink" : "text-ink hover:bg-menu-hover",
            )}
          >
            {item.icon && (
              <span className="flex size-4 shrink-0 items-center justify-center text-ink-secondary [&>svg]:size-4">
                {item.icon}
              </span>
            )}
            <span className="min-w-0 flex-1 break-words">{item.label}</span>
            {item.value && <span className="shrink-0 text-[13px] font-normal leading-[18px] tabular-nums text-ink-secondary">{item.value}</span>}
            {item.trailing}
            {item.submenu && <ChevronRight size={16} aria-hidden className={cn("-me-0.5 shrink-0 text-ink-secondary transition-transform", openSubmenu === item.key && "rotate-90")} />}
          </button>
          {item.submenu && openSubmenu === item.key && (
            <div role="menu" aria-label={item.label} className="flex flex-col gap-1 ps-7">
              {item.submenu.map((sub) => (
                <button
                  key={sub.key}
                  type="button"
                  role="menuitem"
                  data-menu-key={sub.key}
                  title={sub.title}
                  disabled={sub.disabled}
                  onClick={() => onSelect(sub)}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-[14px] leading-5 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-focus",
                    sub.active ? "bg-menu-active text-ink" : "text-ink hover:bg-menu-hover",
                  )}
                >
                  <span className="min-w-0 flex-1 break-words">{sub.label}</span>
                  {sub.value && <span className="shrink-0 text-[13px] font-normal leading-[18px] tabular-nums text-ink-secondary">{sub.value}</span>}
                  {sub.trailing}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </>
  );
}

function ChatMoreSheetPanel({ items, onClose }: { items: SidebarMenuItem[]; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartY = useRef<number | null>(null);
  useModalDialog(dialog, onClose);

  const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest("button")) return;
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
    if (delta >= SHEET_DISMISS_DRAG_PX) onClose();
    else setDragOffset(0);
  };
  const cancelDrag = () => {
    dragStartY.current = null;
    setDragOffset(0);
  };

  const select = (item: SidebarMenuItem) => {
    item.onSelect();
    if (!item.keepOpen) onClose();
  };

  return createPortal(
    <div
      className="ui-scrim ui-scrim-strong fixed inset-0 z-50 flex items-end justify-center"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        ref={dialog}
        role="menu"
        tabIndex={-1}
        aria-modal="true"
        aria-label={t("chat.more")}
        data-chat-more-sheet=""
        className={cn(
          "ui-modal animate-sheet-in motion-reduce:animate-none flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl rounded-b-none border-b-0 pb-[env(safe-area-inset-bottom)]",
          dragStartY.current === null && "transition-transform duration-150 ease-out motion-reduce:transition-none",
        )}
        style={{ outline: "none", ...(dragOffset > 0 ? { transform: `translateY(${dragOffset}px)` } : {}) }}
      >
        <div
          data-chat-more-sheet-handle=""
          className="touch-none select-none"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={cancelDrag}
        >
          <div aria-hidden="true" className="flex justify-center pb-1 pt-2.5">
            <span className="h-1 w-9 rounded-full bg-ink/20" />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
          <SheetRows items={items} onSelect={select} />
        </div>
        <div className="shrink-0 px-4 pb-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-12 w-full items-center justify-center rounded-full px-4 text-[15px] font-medium text-ink-secondary hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            {t("common.cancel")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** The chat's ⋯ menu as a bottom action sheet, on the phone only. The
 * desktop keeps the anchored popover (SidebarPopoverMenu). Mounted fresh
 * on every opening, so the dialog's Escape and focus handling attach. */
export function ChatMoreSheet({ items, open, onClose }: { items: SidebarMenuItem[]; open: boolean; onClose: () => void }) {
  if (!open) return null;
  return <ChatMoreSheetPanel items={items} onClose={onClose} />;
}
