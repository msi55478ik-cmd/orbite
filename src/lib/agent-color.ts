// Couleurs d'agents en HCT (Material Color Utilities 0.4.0, Apache-2.0) : teintes
// calculées hors-ligne le 17/12/2026 (ton 42 clair / ton 78 sombre, chroma ≥ 48) pour
// garder le graphe de build léger — la table ci-dessous est la sortie exacte de Hct.from.
// Bibliothèque UI étendue 17/12/2026 (fusion/bibliotheques-supplementaires.md).
const HCT_ACCENTS: Record<string, { light: string; dark: string }> = {
  "#1F8BF3": { light: "#0064b6", dark: "#9bc3ff" }, // Jules
  "#EE3F3A": { light: "#c21d20", dark: "#ffaba3" }, // Mariner
  "#0FA14E": { light: "#007335", dark: "#5bd97e" }, // Astra
  "#E58600": { light: "#935400", dark: "#ffb061" }, // Opal
  "#3D63F2": { light: "#2b54e4", dark: "#b1beff" }, // Stitch
  "#0B6637": { light: "#06723d", dark: "#79d494" }, // Whisk
  "#36A95E": { light: "#007337", dark: "#67d786" }, // Todd
  "#EC4899": { light: "#ba1b72", dark: "#ffa7c9" }, // Jojo
};

/** Accent d'agent ajusté au fond : lisible sur clair comme sur sombre, jamais délavé. */
export function agentAccent(hex: string, dark: boolean): string {
  const hit = HCT_ACCENTS[hex.toUpperCase()] ?? HCT_ACCENTS[hex];
  return hit ? (dark ? hit.dark : hit.light) : hex;
}
