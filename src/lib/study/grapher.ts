export type Expr =
  | { kind: "num"; value: number }
  | { kind: "x" }
  | { kind: "neg"; arg: Expr }
  | { kind: "bin"; op: "+" | "-" | "*" | "/" | "^"; left: Expr; right: Expr }
  | { kind: "fn"; name: "sin" | "cos" | "tan" | "exp" | "ln" | "log" | "sqrt" | "abs"; arg: Expr };

const FUNCTIONS = new Set(["sin", "cos", "tan", "exp", "ln", "log", "sqrt", "abs"]);

const SUPERSCRIPTS: Record<string, string> = {
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-",
};

/**
 * Écriture naturelle → notation lisible par le parseur : x² devient x^2,
 * × et · deviennent *, − devient -, ÷ devient /, π devient pi, ½ devient
 * (1/2), √x devient sqrt(x). La notation code (x^2, *, sin(x)) passe
 * telle quelle : les deux écritures sont acceptées.
 */
export function normalizeNatural(input: string): string {
  let text = input.replace(/[\u00A0\u2009]/g, " ");
  text = text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]/g, (ch) => `^${SUPERSCRIPTS[ch]!}`);
  text = text.replace(/[×·⋅✕]/g, "*").replace(/[−–—]/g, "-").replace(/÷/g, "/");
  text = text.replace(/π/g, "pi");
  text = text.replace(/½/g, "(1/2)").replace(/¼/g, "(1/4)").replace(/¾/g, "(3/4)");
  text = text.replace(/√\s*\(/g, "sqrt(").replace(/√([a-z0-9.]+)/gi, "sqrt($1)");
  return text;
}

export function parseExpression(input: string): Expr {
  const text = normalizeNatural(input).replace(/\s+/g, "").toLowerCase();
  if (!text) throw new Error("empty");
  let pos = 0;
  const peek = () => text[pos];
  const take = () => text[pos++]!;
  const parseSum = (): Expr => {
    let left = parseProduct();
    while (peek() === "+" || peek() === "-") {
      const op = take() as "+" | "-";
      left = { kind: "bin", op, left, right: parseProduct() };
    }
    return left;
  };
  const parseProduct = (): Expr => {
    let left = parseUnary();
    for (;;) {
      const next = peek();
      if (next === "*" || next === "/") {
        const op = take() as "*" | "/";
        left = { kind: "bin", op, left, right: parseUnary() };
      } else if (next === "(" || (next !== undefined && /[a-z]/.test(next))) {
        // Multiplication implicite : 2x, x(x+1), 2sin(x).
        left = { kind: "bin", op: "*", left, right: parseUnary() };
      } else {
        return left;
      }
    }
  };
  const parseUnary = (): Expr => {
    if (peek() === "-") {
      take();
      return { kind: "neg", arg: parseUnary() };
    }
    if (peek() === "+") {
      take();
      return parseUnary();
    }
    return parsePower();
  };
  const parsePower = (): Expr => {
    const base = parseAtom();
    if (peek() === "^") {
      take();
      return { kind: "bin", op: "^", left: base, right: parseUnary() };
    }
    return base;
  };
  const parseAtom = (): Expr => {
    const ch = peek();
    if (ch === "(") {
      take();
      const inner = parseSum();
      if (take() !== ")") throw new Error("missing )");
      return inner;
    }
    if (ch !== undefined && /[0-9.]/.test(ch)) {
      let num = "";
      while (peek() !== undefined && /[0-9.]/.test(peek()!)) num += take();
      const value = Number(num);
      if (!Number.isFinite(value)) throw new Error("bad number");
      return { kind: "num", value };
    }
    if (ch !== undefined && /[a-z]/.test(ch)) {
      let name = "";
      while (peek() !== undefined && /[a-z]/.test(peek()!)) name += take();
      if (name === "x") return { kind: "x" };
      if (name === "pi") return { kind: "num", value: Math.PI };
      if (name === "e") return { kind: "num", value: Math.E };
      if (name.startsWith("pi")) { pos -= name.length - 2; return { kind: "num", value: Math.PI }; }
      if (name.startsWith("e")) { pos -= name.length - 1; return { kind: "num", value: Math.E }; }
      if (FUNCTIONS.has(name)) {
        if (take() !== "(") throw new Error(`missing ( after ${name}`);
        const arg = parseSum();
        if (take() !== ")") throw new Error(`missing )`);
        return { kind: "fn", name: name as "sin" | "cos" | "tan" | "exp" | "ln" | "log" | "sqrt" | "abs", arg };
      }
      throw new Error(`unknown ${name}`);
    }
    throw new Error(`unexpected ${ch ?? "end"}`);
  };
  const expr = parseSum();
  if (pos !== text.length) throw new Error("trailing input");
  return expr;
}

export function evalExpression(expr: Expr, x: number): number {
  switch (expr.kind) {
    case "num": return expr.value;
    case "x": return x;
    case "neg": return -evalExpression(expr.arg, x);
    case "bin": {
      const left = evalExpression(expr.left, x);
      const right = evalExpression(expr.right, x);
      if (expr.op === "+") return left + right;
      if (expr.op === "-") return left - right;
      if (expr.op === "*") return left * right;
      if (expr.op === "/") return left / right;
      return left ** right;
    }
    case "fn": {
      const arg = evalExpression(expr.arg, x);
      switch (expr.name) {
        case "sin": return Math.sin(arg);
        case "cos": return Math.cos(arg);
        case "tan": return Math.tan(arg);
        case "exp": return Math.exp(arg);
        case "ln": return Math.log(arg);
        case "log": return Math.log10(arg);
        case "sqrt": return Math.sqrt(arg);
        case "abs": return Math.abs(arg);
      }
    }
  }
}

export function evalAt(input: string, x: number): number {
  return evalExpression(parseExpression(input), x);
}

const FN_LATEX: Record<string, string> = {
  sin: "\\sin", cos: "\\cos", tan: "\\tan", exp: "\\exp", ln: "\\ln", log: "\\log",
};

function formatNumber(value: number): string {
  if (value === Math.PI) return "\\pi";
  if (value === Math.E) return "e";
  const text = String(Math.round(value * 1e12) / 1e12);
  return text;
}

function needsParens(expr: Expr): boolean {
  return expr.kind === "bin" && (expr.op === "+" || expr.op === "-");
}

/** Expression → LaTeX, pour l'affichage comme sur papier (KaTeX). */
export function exprToLatex(expr: Expr): string {
  switch (expr.kind) {
    case "num": return formatNumber(expr.value);
    case "x": return "x";
    case "neg": {
      const inner = exprToLatex(expr.arg);
      return needsParens(expr.arg) ? `-\\left(${inner}\\right)` : `-${inner}`;
    }
    case "bin": {
      const left = exprToLatex(expr.left);
      const right = exprToLatex(expr.right);
      if (expr.op === "+") return `${left} + ${right}`;
      if (expr.op === "-") return `${left} - ${right}`;
      if (expr.op === "^") {
        const base = needsParens(expr.left) || expr.left.kind === "neg" ? `\\left(${left}\\right)` : left;
        return `${base}^{${right}}`;
      }
      if (expr.op === "/") return `\\frac{${left}}{${right}}`;
      const rightIsXPower = expr.right.kind === "x"
        || (expr.right.kind === "bin" && expr.right.op === "^" && expr.right.left.kind === "x");
      if (expr.left.kind === "num" && rightIsXPower) return left === "\\pi" ? `${left} ${right}` : `${left}${right}`;
      const l = needsParens(expr.left) ? `\\left(${left}\\right)` : left;
      const r = needsParens(expr.right) ? `\\left(${right}\\right)` : right;
      return `${l} \\cdot ${r}`;
    }
    case "fn": {
      const arg = exprToLatex(expr.arg);
      if (expr.name === "sqrt") return `\\sqrt{${arg}}`;
      if (expr.name === "abs") return `\\left|${arg}\\right|`;
      return `${FN_LATEX[expr.name]}\\left(${arg}\\right)`;
    }
  }
}
