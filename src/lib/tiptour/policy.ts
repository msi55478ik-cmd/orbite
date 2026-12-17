import { normalizeLabel, type ScreenElement, type ScreenModel, type TipTourAction } from "./screen-model";

export const LEVEL = { SAFE: "safe", APPROVAL: "approval", FORBIDDEN: "forbidden" } as const;
export type Level = (typeof LEVEL)[keyof typeof LEVEL];

export const FORBIDDEN_PACKAGES = [
  "com.android.settings",
  "com.google.android.packageinstaller",
  "com.android.packageinstaller",
];
const FORBIDDEN_PACKAGE_HINTS = ["bank", "banque", "wallet", "pay", "paiement"];

const FORBIDDEN_LABEL_PATTERNS = [
  /\b(payer|pay|payment|paiement|checkout|acheter|buy now|confirmer l'achat|place order)\b/,
  /\b(envoyer|send|publier|publish|poster|partager maintenant)\b/,
  /\b(supprimer|delete|effacer|erase|desinstaller|uninstall|vider)\b/,
  /\b(mot de passe|password|code pin|otp|code de verification|two.factor|2fa)\b/,
  /\b(autoriser|allow|grant|accorder l'acces)\b.*\b(permission|acces|access)\b/,
  /\b(transferer|transfer|virement|retrait|withdraw)\b/,
];

const SENSITIVE_LABEL_PATTERNS = [
  /\b(ouvrir|open|lancer|launch)\b/,
  /\b(activer|desactiver|enable|disable|toggle)\b/,
  /\b(telecharger|download|installer|install)\b/,
  /\b(appeler|call|composer)\b/,
  /\b(se connecter|sign in|log in|connexion)\b/,
];

export function isForbiddenPackage(packageName: string): boolean {
  const p = String(packageName ?? "").toLowerCase();
  if (FORBIDDEN_PACKAGES.includes(p)) return true;
  return FORBIDDEN_PACKAGE_HINTS.some((hint) => p.includes(hint));
}

export function labelMatches(patterns: RegExp[], label: string): boolean {
  const text = normalizeLabel(label);
  return patterns.some((re) => re.test(text));
}

export function classifyAction(
  screen: ScreenModel,
  action: TipTourAction,
  element: ScreenElement | null,
): { level: Level; reasons: string[] } {
  const reasons: string[] = [];
  if (isForbiddenPackage(screen.packageName)) {
    return { level: LEVEL.FORBIDDEN, reasons: [`application interdite: ${screen.packageName}`] };
  }
  if (element?.password) {
    return { level: LEVEL.FORBIDDEN, reasons: ["champ mot de passe: jamais lu, jamais rempli"] };
  }
  const label = element?.label ?? "";
  if (labelMatches(FORBIDDEN_LABEL_PATTERNS, label)) {
    return { level: LEVEL.FORBIDDEN, reasons: [`libellé interdit: « ${label} »`] };
  }
  if (action === "type" && element && !element.editable) {
    return { level: LEVEL.FORBIDDEN, reasons: ["saisie sur un élément non éditable"] };
  }
  if (action === "click" && element && !element.clickable && element.role !== "button") {
    reasons.push("cible non cliquable selon l'arbre d'accessibilité");
  }
  if (action === "highlight" || action === "read" || action === "done") {
    return { level: LEVEL.SAFE, reasons: ["action en lecture seule"] };
  }
  if (labelMatches(SENSITIVE_LABEL_PATTERNS, label)) {
    reasons.push(`libellé sensible: « ${label} »`);
  }
  if (action === "type") reasons.push("saisie de texte");
  if (action === "click") reasons.push("tout clic exige une approbation en V1");
  if (action === "scroll" || action === "back") reasons.push("navigation: approbation requise hors WebView Orbite");
  return { level: LEVEL.APPROVAL, reasons };
}

export function approvalBinding(screenFp: string, action: string, elementFp: string): string {
  return `${screenFp}#${action}#${elementFp}`;
}

export interface Approval {
  binding: string;
  decision: "allow" | "deny";
  issuedAt: number;
  used?: boolean;
}

export function checkApproval(
  approval: Approval | null,
  binding: string,
  now: number,
  ttlMs = 30_000,
): { ok: boolean; reason?: string } {
  if (!approval) return { ok: false, reason: "aucune approbation" };
  if (approval.binding !== binding) return { ok: false, reason: "approbation liée à un autre écran ou une autre cible" };
  if (approval.used) return { ok: false, reason: "approbation déjà consommée" };
  if (now - approval.issuedAt > ttlMs) return { ok: false, reason: "approbation expirée (30 s)" };
  if (approval.decision !== "allow") return { ok: false, reason: "refusé par l'utilisateur" };
  return { ok: true };
}
