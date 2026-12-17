// Gestes natifs du téléphone : glisser une feuille vers le bas pour la
// fermer, appui long pour les menus (jamais le clic droit seul), glisser
// une rangée pour révéler ses actions. Tous respectent le mouvement réduit
// pour les animations d'accompagnement ; le geste lui-même reste piloté
// par le doigt.

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { tapHaptic } from "@/lib/haptics";

/** À étaler sur le panneau d'une feuille : le glissement part du haut du panneau. */
export function useSwipeDownClose(onClose: () => void, externalRef?: (node: HTMLElement | null) => void) {
  const panelRef = useRef<HTMLElement | null>(null);
  const ref = (node: HTMLElement | null) => {
    panelRef.current = node;
    externalRef?.(node);
  };
  const drag = useRef<{ startY: number; dy: number; active: boolean } | null>(null);
  const onPointerDown = (event: ReactPointerEvent) => {
    const panel = panelRef.current;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    if (event.clientY - rect.top > 64) return;
    drag.current = { startY: event.clientY, dy: 0, active: true };
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    const state = drag.current;
    const panel = panelRef.current;
    if (!state?.active || !panel) return;
    state.dy = Math.max(0, event.clientY - state.startY);
    panel.style.transform = `translateY(${state.dy}px)`;
  };
  const end = () => {
    const state = drag.current;
    const panel = panelRef.current;
    drag.current = null;
    if (panel) panel.style.transform = "";
    if (state && state.dy > 90) onClose();
  };
  return { ref, onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end };
}

/** Appui long (500 ms) : ouvre le même menu que le clic droit, au doigt. */
export function useLongPress(onLongPress: (x: number, y: number) => void) {
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  const cancel = () => {
    window.clearTimeout(timer.current);
    start.current = null;
  };
  const onPointerDown = (event: ReactPointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    start.current = { x: event.clientX, y: event.clientY };
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (!start.current) return;
      tapHaptic(12);
      onLongPress(start.current.x, start.current.y);
      start.current = null;
    }, 500);
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    if (!start.current) return;
    if (Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > 10) cancel();
  };
  return { onPointerDown, onPointerMove, onPointerUp: cancel, onPointerCancel: cancel, onPointerLeave: cancel };
}

/** Branche l'appui long sur un gestionnaire de menu contextuel existant. */
export function useLongPressMenu(handler: (event: { clientX: number; clientY: number; preventDefault: () => void; stopPropagation: () => void }) => void) {
  return useLongPress((x, y) => handler({ clientX: x, clientY: y, preventDefault: () => {}, stopPropagation: () => {} }));
}

/** Même appui long sans hook, pour les composants rendus hors renderer. */
export function longPressMenuProps(handler: (event: { clientX: number; clientY: number; preventDefault: () => void; stopPropagation: () => void }) => void) {
  let timer: number | undefined;
  let start: { x: number; y: number } | null = null;
  const cancel = () => {
    window.clearTimeout(timer);
    start = null;
  };
  return {
    onPointerDown: (event: ReactPointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      start = { x: event.clientX, y: event.clientY };
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!start) return;
        tapHaptic(12);
        handler({ clientX: start.x, clientY: start.y, preventDefault: () => {}, stopPropagation: () => {} });
        start = null;
      }, 500);
    },
    onPointerMove: (event: ReactPointerEvent) => {
      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
  };
}

/** Tirer pour rafraîchir : depuis le haut de la liste, un tirage de 70 px relance. */
export function usePullToRefresh(onRefresh: () => void) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const start = useRef<number | null>(null);
  const pullRef = useRef(0);
  const onTouchStart = (event: React.TouchEvent) => {
    const el = event.currentTarget as HTMLElement;
    start.current = el.scrollTop <= 0 ? event.touches[0]!.clientY : null;
  };
  const onTouchMove = (event: React.TouchEvent) => {
    if (start.current === null) return;
    const dy = event.touches[0]!.clientY - start.current;
    pullRef.current = dy > 0 ? Math.min(dy, 110) : 0;
    setPull(pullRef.current);
  };
  const onTouchEnd = () => {
    if (pullRef.current >= 70 && !refreshing) {
      tapHaptic(12);
      setRefreshing(true);
      onRefresh();
      window.setTimeout(() => setRefreshing(false), 900);
    }
    start.current = null;
    pullRef.current = 0;
    setPull(0);
  };
  return { pull, refreshing, props: { onTouchStart, onTouchMove, onTouchEnd } };
}

/** Glisser horizontal d'une rangée : révèle les actions sous le pouce. */
export function useSwipeReveal(maxReveal = 144) {
  const rowRef = useRef<HTMLElement | null>(null);
  const drag = useRef<{ startX: number; dx: number; base: number; active: boolean } | null>(null);
  const openRef = useRef(false);
  const settle = (open: boolean) => {
    openRef.current = open;
    const row = rowRef.current;
    if (row) {
      row.style.transition = "transform 200ms cubic-bezier(0.16, 1, 0.3, 1)";
      row.style.transform = open ? `translateX(${-maxReveal}px)` : "";
    }
  };
  const onPointerDown = (event: ReactPointerEvent) => {
    drag.current = { startX: event.clientX, dx: 0, base: openRef.current ? -maxReveal : 0, active: true };
    if (rowRef.current) rowRef.current.style.transition = "none";
  };
  const onPointerMove = (event: ReactPointerEvent) => {
    const state = drag.current;
    if (!state?.active || !rowRef.current) return;
    state.dx = event.clientX - state.startX;
    const x = Math.min(0, Math.max(-maxReveal, state.base + state.dx));
    rowRef.current.style.transform = `translateX(${x}px)`;
  };
  const end = () => {
    const state = drag.current;
    drag.current = null;
    if (!state) return;
    settle(state.base + state.dx < -90);
  };
  const ref = (node: HTMLDivElement | null) => { rowRef.current = node; };
  return { props: { ref, onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end }, close: () => settle(false), isOpen: () => openRef.current };
}
