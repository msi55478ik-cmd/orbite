// Écriture mathématique naturelle — rendu comme sur papier (KaTeX) et
// clavier mathématique. Le texte des exercices reste en clair (u_0, x^3,
// f(x) = ...) : c'est ce module qui le convertit en LaTeX à l'affichage,
// jamais les chaînes elles-mêmes.
const SUPERSCRIPT_DIGITS: Record<string, string> = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
};

const SUBSCRIPT_DIGITS: Record<string, string> = {
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
};

function convertSuperscripts(text: string): string {
  return text.replace(/([A-Za-z0-9)\]])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, (_, base: string, sup: string) => {
    const digits = [...sup].map((ch) => SUPERSCRIPT_DIGITS[ch] ?? "").join("");
    return `${base}^{${digits}}`;
  });
}

function convertSubscripts(text: string): string {
  return text
    .replace(/([A-Za-z])_\{?(\d+)\}?/g, "$1_{$2}")
    .replace(/([A-Za-z])([₀₁₂₃₄₅₆₇₈₉]+)/g, (_, base: string, sub: string) => {
      const digits = [...sub].map((ch) => SUBSCRIPT_DIGITS[ch] ?? "").join("");
      return `${base}_{${digits}}`;
    });
}

function convertRoots(text: string): string {
  let out = text;
  for (;;) {
    const next = out.replace(/√\s*\(([^()]*)\)/, (_, inner: string) => `\\sqrt{${convertFragment(inner)}}`);
    if (next === out) break;
    out = next;
  }
  return out.replace(/√([A-Za-z0-9]+)/g, (_, inner: string) => `\\sqrt{${convertFragment(inner)}}`);
}

function convertFractions(text: string): string {
  // Un atome : identifiant ou nombre, exposant simple éventuel (x, x², x^n, 2).
  const atom = "[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹^_{}]+";
  const fraction = (a: string, b: string) => `\\frac{${convertFragment(a)}}{${convertFragment(b)}}`;
  // Exposant entre parenthèses au numérateur : x^(n+1) / (n+1) n'est pas un
  // atome (la parenthèse casse l'atome), donc sans ces deux motifs la
  // fraction ne prenait que (n+1) / (n+1) et laissait « x^ » en texte brut.
  const caretFraction = (base: string, exp: string, den: string) =>
    `\\frac{${base}^{${convertFragment(exp)}}}{${convertFragment(den)}}`;
  return text
    .replace(/([A-Za-z])\^\(([^()]*)\)\s*\/\s*\(([^()]*)\)/g, (_, base: string, exp: string, den: string) => caretFraction(base, exp, den))
    .replace(/([A-Za-z])\^\{([^}]*)\}\s*\/\s*\(([^()]*)\)/g, (_, base: string, exp: string, den: string) => caretFraction(base, exp, den))
    .replace(/\(([^()]*)\)\s*\/\s*\(([^()]*)\)/g, (_, a: string, b: string) => fraction(a, b))
    .replace(new RegExp(`\\[([^\\[\\]]*)\\]\\s*\\/\\s*(${atom})(?!\\()`, "g"), (_, a: string, b: string) => fraction(a, b))
    .replace(new RegExp(`\\(([^()]*)\\)\\s*\\/\\s*(${atom})(?!\\()`, "g"), (_, a: string, b: string) => fraction(a, b))
    .replace(new RegExp(`(${atom})\\s*\\/\\s*\\(([^()]*)\\)`, "g"), (_, a: string, b: string) => fraction(a, b))
    .replace(/(\d+)\s*\/\s*(\d+)/g, "\\frac{$1}{$2}");
}

/** Un fragment de maths en clair → LaTeX. */
export function convertFragment(text: string): string {
  let out = text;
  out = out.replace(/∫\s*([₀-₉]+)?\s*([⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/g, (_, lo: string | undefined, hi: string | undefined) => {
    const low = lo ? `_{${[...lo].map((ch) => SUBSCRIPT_DIGITS[ch] ?? "").join("")}}` : "";
    const high = hi ? `^{${[...hi].map((ch) => SUPERSCRIPT_DIGITS[ch] ?? "").join("")}}` : "";
    return `\\int${low}${high}`;
  });
  out = out.replace(/lim\s*\(([^)]*)\)/g, (_, inner: string) => {
    const body = inner.replace(/→/g, " \\to ").replace(/\+∞/g, "+\\infty").replace(/-∞/g, "-\\infty");
    return `\\lim_{${body}}`;
  });
  out = convertRoots(out);
  out = convertFractions(out);
  out = out.replace(/([A-Za-z])\^\(([^()]*)\)/g, (_, base: string, exp: string) => `${base}^{${convertFragment(exp)}}`);
  out = out.replace(/([A-Za-z])\^\{?(\d+)\}?/g, "$1^{$2}");
  out = convertSuperscripts(out);
  out = convertSubscripts(out);
  out = out.replace(/½/g, "\\frac{1}{2}").replace(/¼/g, "\\frac{1}{4}").replace(/¾/g, "\\frac{3}{4}");
  out = out.replace(/×/g, " \\times ").replace(/·/g, " \\cdot ").replace(/∪/g, " \\cup ").replace(/∩/g, " \\cap ");
  out = out.replace(/→/g, " \\to ").replace(/∞/g, "\\infty").replace(/π/g, "\\pi").replace(/Σ/g, "\\sum ");
  out = out.replace(/≤/g, " \\le ").replace(/≥/g, " \\ge ").replace(/≠/g, " \\ne ").replace(/±/g, " \\pm ");
  out = out.replace(/−/g, "-");
  out = out.replace(/(?<!\\)\b(sin|cos|tan|ln|log|exp|sqrt)\b/g, "\\$1");
  out = out.replace(/ +/g, " ").trim();
  return out;
}

const MATH_SPAN = new RegExp([
  "∫[₀-₉]*[⁰-⁹]*",
  "lim\\([^)]*\\)",
  "[A-Za-z]_\\{?\\d+\\}?",
  "[A-Za-z]\\^\\{?\\d+\\}?",
  "[A-Za-z0-9][⁰¹²³⁴⁵⁶⁷⁸⁹]+",
  "[A-Za-z]\\([^)]*\\)\\s*=\\s*[^\\s,;?.]+(?:\\.[0-9]+)?(?:\\s*[-+×·−]\\s*[^\\s,;?.]+(?:\\.[0-9]+)?)*",
  "[A-Za-z]+\\s*=\\s*[^\\s,;?.]+(?:\\.[0-9]+)?(?:\\s*[-+×·−]\\s*[^\\s,;?.]+(?:\\.[0-9]+)?)*",
  "√\\([^)]*\\)",
  "√[A-Za-z0-9]+",
  "f'?\\([^)]*\\)",
  "\\([^()]*\\)\\s*/\\s*\\([^()]*\\)",
  "[A-Za-z]\\^\\([^()]*\\)\\s*/\\s*\\([^()]*\\)",
  "[A-Za-z]\\^\\{[^}]*\\}\\s*/\\s*\\([^()]*\\)",
  "[A-Za-z]\\^\\([^()]*\\)",
  "\\[[^\\[\\]]*\\]\\s*/\\s*[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹^_{}]+(?!\\()",
  "\\([^()]*\\)\\s*/\\s*[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹^_{}]+(?!\\()",
  "[A-Za-z0-9²³⁴⁵⁶⁷⁸⁹^_{}]+\\s*/\\s*\\([^()]*\\)",
  "\\d+\\s*/\\s*\\d+",
  "Σ[A-Za-z]",
  "P\\([^\\)]*\\)\\s*=\\s*[^\\s,;?]+",
].join("|"), "g");

export type MathSegment = { type: "text"; value: string } | { type: "math"; value: string; latex: string };

/** Découpe un texte mêlé en prose et fragments de maths (avec leur LaTeX). */
export function mathSegments(text: string): MathSegment[] {
  const segments: MathSegment[] = [];
  let last = 0;
  for (const match of text.matchAll(MATH_SPAN)) {
    const index = match.index ?? 0;
    if (index > last) segments.push({ type: "text", value: text.slice(last, index) });
    const value = match[0];
    segments.push({ type: "math", value, latex: convertFragment(value) });
    last = index + value.length;
  }
  if (last < text.length) segments.push({ type: "text", value: text.slice(last) });
  return segments.filter((segment) => segment.value.length > 0);
}

/** Vrai si le texte contient au moins un fragment de maths. */
export function hasMath(text: string): boolean {
  MATH_SPAN.lastIndex = 0;
  return MATH_SPAN.test(text);
}

export interface InsertAtCursor {
  value: string;
  selectionStart: number;
}

/**
 * Insère du texte à la position du curseur (fonction pure, testable) :
 * retourne la nouvelle valeur et la position du curseur après insertion.
 * `cursorBack` recule le curseur (ex. insérer "√()" et placer le curseur
 * entre les parenthèses).
 */
export function insertAtCursor(current: InsertAtCursor, insert: string, cursorBack = 0): InsertAtCursor {
  const value = current.value.slice(0, current.selectionStart) + insert + current.value.slice(current.selectionStart);
  return { value, selectionStart: current.selectionStart + insert.length - cursorBack };
}

/** Supprime le caractère avant le curseur (ou la sélection). */
export function backspaceAtCursor(current: InsertAtCursor, selectionEnd = current.selectionStart): InsertAtCursor {
  if (selectionEnd > current.selectionStart) {
    return {
      value: current.value.slice(0, current.selectionStart) + current.value.slice(selectionEnd),
      selectionStart: current.selectionStart,
    };
  }
  if (current.selectionStart === 0) return current;
  return {
    value: current.value.slice(0, current.selectionStart - 1) + current.value.slice(current.selectionStart),
    selectionStart: current.selectionStart - 1,
  };
}
