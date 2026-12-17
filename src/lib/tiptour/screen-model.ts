export type TipTourAction = "highlight" | "click" | "type" | "scroll" | "back" | "read" | "done";

export interface ScreenElement {
  id: string;
  role: string;
  label: string;
  bounds: { x: number; y: number; w: number; h: number };
  clickable: boolean;
  editable: boolean;
  password: boolean;
  enabled: boolean;
}

export interface ScreenModel {
  id: string;
  packageName: string;
  title?: string;
  elements: ScreenElement[];
}

export function normalizeLabel(text: unknown): string {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function validateScreen(screen: ScreenModel | null | undefined): string[] {
  if (!screen || typeof screen !== "object") return ["screen: objet attendu"];
  const errors: string[] = [];
  if (!screen.id) errors.push("screen.id manquant");
  if (!screen.packageName) errors.push("screen.packageName manquant");
  if (!Array.isArray(screen.elements)) errors.push("screen.elements: tableau attendu");
  const seen = new Set<string>();
  for (const el of screen.elements ?? []) {
    if (!el.id) errors.push("element sans id");
    else if (seen.has(el.id)) errors.push(`element id dupliqué: ${el.id}`);
    else seen.add(el.id);
    if (!el.bounds || (["x", "y", "w", "h"] as const).some((k) => typeof el.bounds[k] !== "number")) {
      errors.push(`element ${el.id}: bounds {x,y,w,h} numériques requis`);
    }
    if (el.password && el.label) {
      errors.push(`element ${el.id}: un champ mot de passe ne porte jamais de libellé lu`);
    }
  }
  return errors;
}

export function screenFingerprint(screen: ScreenModel): string {
  const parts = (screen.elements ?? [])
    .map((el) => [el.id, el.role ?? "", normalizeLabel(el.label), el.bounds?.x, el.bounds?.y, el.bounds?.w, el.bounds?.h, el.clickable ? 1 : 0, el.editable ? 1 : 0, el.password ? 1 : 0].join("|"))
    .sort();
  return `${screen.packageName}::${parts.join(";")}`;
}

export function elementFingerprint(el: ScreenElement): string {
  return [el.id, el.role ?? "", normalizeLabel(el.label), el.bounds?.x, el.bounds?.y, el.bounds?.w, el.bounds?.h].join("|");
}

export function findElement(screen: ScreenModel, id: string): ScreenElement | null {
  return screen.elements.find((el) => el.id === id) ?? null;
}

export function verifyTarget(before: ScreenElement, fresh: ScreenModel, maxDriftDp = 8): { ok: boolean; reason?: string } {
  const el = findElement(fresh, before.id);
  if (!el) return { ok: false, reason: "cible absente du nouvel instantané" };
  if (normalizeLabel(el.label) !== normalizeLabel(before.label)) {
    return { ok: false, reason: "libellé de la cible modifié" };
  }
  const drift = Math.max(
    Math.abs(el.bounds.x - before.bounds.x),
    Math.abs(el.bounds.y - before.bounds.y),
  );
  if (drift > maxDriftDp) return { ok: false, reason: `cible déplacée de ${Math.round(drift)} dp` };
  return { ok: true };
}
