import type { ScreenElement, ScreenModel, TipTourAction } from "./screen-model";
import type { TipTourProvider } from "./loop";

const MAX_ELEMENTS = 120;
const MAX_LABEL = 120;

function roleOf(el: Element): string {
  const role = el.getAttribute("role");
  if (role) return role;
  const tag = el.tagName.toLowerCase();
  if (tag === "button") return "button";
  if (tag === "a") return "link";
  if (tag === "input" || tag === "textarea") return "textbox";
  if (tag === "select") return "combobox";
  return tag;
}

function labelOf(el: Element): string {
  const aria = el.getAttribute("aria-label")?.trim();
  if (aria) return aria.slice(0, MAX_LABEL);
  const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
  return text.slice(0, MAX_LABEL);
}

function isVisible(el: Element): boolean {
  if (el.closest("[data-tiptour-session]")) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  return rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight && rect.left < window.innerWidth;
}

export function snapshotDom(root: ParentNode = document): ScreenModel {
  const tagged = [...root.querySelectorAll("[data-tiptour-id]")];
  const interactive = [
    ...root.querySelectorAll("button, a[href], input, textarea, select, [role='button'], [role='tab'], [role='switch']"),
  ].filter((el) => !el.hasAttribute("data-tiptour-id"));
  const all = [...tagged, ...interactive].filter(isVisible).slice(0, MAX_ELEMENTS);
  const elements: ScreenElement[] = all.map((el, i) => {
    const rect = el.getBoundingClientRect();
    const input = el as HTMLInputElement;
    const password = el.tagName === "INPUT" && input.type === "password";
    const id = el.getAttribute("data-tiptour-id") ?? `dom-${roleOf(el)}-${i}`;
    return {
      id,
      role: roleOf(el),
      label: password ? "" : labelOf(el),
      bounds: { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) },
      clickable: el.tagName === "BUTTON" || el.tagName === "A" || el.getAttribute("role") === "button" || el.getAttribute("role") === "tab",
      editable: el.tagName === "INPUT" || el.tagName === "TEXTAREA" || (el as HTMLElement).isContentEditable === true,
      password,
      enabled: !(el as HTMLButtonElement).disabled && el.getAttribute("aria-disabled") !== "true",
    };
  });
  return { id: "outlaw-webview", packageName: "app.outlaw.mobile", title: document.title || "Orbite", elements };
}

export function findDomElement(id: string, root: ParentNode = document): Element | null {
  const tagged = root.querySelector(`[data-tiptour-id="${CSS.escape(id)}"]`);
  if (tagged) return tagged;
  const snap = snapshotDom(root);
  const idx = snap.elements.findIndex((el) => el.id === id);
  if (idx < 0) return null;
  const target = snap.elements[idx]!;
  const cx = target.bounds.x + target.bounds.w / 2;
  const cy = target.bounds.y + target.bounds.h / 2;
  return document.elementFromPoint(cx, cy);
}

export function createDomProvider(onHighlight: (el: ScreenElement | null) => void): TipTourProvider {
  return {
    snapshot: () => snapshotDom(),
    highlight: onHighlight,
    execute: async (action: TipTourAction, element: ScreenElement) => {
      const domEl = findDomElement(element.id);
      if (domEl && action === "click") {
        (domEl as HTMLElement).click();
      } else if (domEl && action === "scroll") {
        domEl.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      await new Promise((resolve) => setTimeout(resolve, 350));
      return { screen: snapshotDom() };
    },
  };
}
