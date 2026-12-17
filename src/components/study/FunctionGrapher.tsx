// Graphe de fonction interactif — portage du FunctionGrapher de Study Agent
// (src/components/artefacts/FunctionGrapher.tsx, code de Sam Abou), restylé
// avec les tokens MausBot (couleurs, typographie, espacements).
//
// L'élève manipule les coefficients a, b, c de f(x) = ax² + bx + c avec des
// curseurs et voit la courbe se mettre à jour en direct, avec le sommet et
// les racines. Un curseur déplaçable sur la courbe lit f(x) point par point.
// Règle socratique : l'artefact montre, il ne donne jamais la solution.
import { useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { t } from "@/lib/i18n";
import { tapHaptic } from "@/lib/haptics";
import { MathTex } from "./MathTex";

export interface QuadraticFeatures {
  discriminant: number;
  vertex: { x: number; y: number } | null;
  roots: number[];
}

/** Sommet, discriminant et racines de ax² + bx + c (fonction pure, testable). */
export function quadraticFeatures(a: number, b: number, c: number): QuadraticFeatures {
  const zero = (value: number): number => (value === 0 ? 0 : value);
  const discriminant = zero(b * b - 4 * a * c);
  const vx = -b / (2 * a);
  const vertex = a !== 0 ? { x: zero(vx), y: zero(a * vx * vx + b * vx + c) } : null;
  let roots: number[] = [];
  if (a !== 0 && discriminant >= 0) {
    if (discriminant === 0) roots = [zero(vx)];
    else {
      const r = Math.sqrt(discriminant);
      roots = [zero((-b - r) / (2 * a)), zero((-b + r) / (2 * a))];
    }
  }
  return { discriminant, vertex, roots };
}

/** Formate un nombre en enlevant les zéros superflus (« 2,50 » → « 2,5 »). */
export function fmt(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return "—";
  const text = value.toFixed(decimals);
  return text.replace(/\.?0+$/, "") || "0";
}

/** f(x) = ax² + bx + c en LaTeX, signes gérés, termes nuls omis. */
export function quadraticLatex(a: number, b: number, c: number): string {
  const terms: string[] = [];
  const push = (coef: number, power: string, first: boolean) => {
    if (coef === 0) return;
    const abs = Math.abs(coef);
    const body = abs === 1 && power !== "" ? `x${power}` : `${fmt(abs)}x${power}`;
    if (first) terms.push(coef < 0 ? `-${body}` : body);
    else terms.push(coef < 0 ? ` - ${body}` : ` + ${body}`);
  };
  push(a, "^{2}", true);
  push(b, "", terms.length === 0);
  if (c !== 0) {
    const abs = fmt(Math.abs(c));
    terms.push(terms.length === 0 ? (c < 0 ? `-${abs}` : abs) : c < 0 ? ` - ${abs}` : ` + ${abs}`);
  }
  if (terms.length === 0) terms.push("0");
  return `f(x) = ${terms.join("")}`;
}

function ParamSlider({ label, value, min, max, step = 0.1, onChange }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void;
}) {
  const tickRef = useRef(Math.round(value));
  return (
    <label className="flex w-full flex-col gap-2">
      <span className="flex items-center justify-between gap-2 text-[14px] text-ink">
        <span>{label}</span>
        <span className="font-semibold whitespace-nowrap text-ink tabular-nums">{fmt(value, 1)}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label}
        onChange={(event) => {
          const next = Number(event.target.value);
          const tick = Math.round(next);
          if (tick !== tickRef.current) { tickRef.current = tick; tapHaptic(6); }
          onChange(next);
        }}
        className="w-full accent-[var(--color-accent)]" />
    </label>
  );
}

/** Step between axis labels so two neighbours stay readable (Tracer mode draws them on canvas; the parabola draws
 * them here in the SVG, same rule). */
export function axisStep(range: number, unitPx: number, minGapPx: number): number {
  const raw = minGapPx / unitPx;
  for (const step of [1, 2, 5, 10, 20, 50]) {
    if (step >= raw) return step;
  }
  return 50;
}

function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } {
  const rect = svg.getBoundingClientRect();
  const pt = new DOMPoint(clientX - rect.left, clientY - rect.top);
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const p = pt.matrixTransform(matrix.inverse());
  return { x: p.x, y: p.y };
}

const W = 600;
const H = 360;

export interface FunctionGrapherProps {
  initialA?: number;
  initialB?: number;
  initialC?: number;
  initialXRange?: number;
  initialYRange?: number;
  onCoefficientsChange?: (a: number, b: number, c: number) => void;
}

export function FunctionGrapher(props: FunctionGrapherProps) {
  const [a, setA] = useState(props.initialA ?? 1);
  const [b, setB] = useState(props.initialB ?? 0);
  const [c, setC] = useState(props.initialC ?? 0);
  const [xRange, setXRange] = useState(props.initialXRange ?? 10);
  const [yRange, setYRange] = useState(props.initialYRange ?? 10);
  /** Abscisse du curseur déplaçable sur la courbe (null = masqué). */
  const [cursorX, setCursorX] = useState<number | null>(0);
  const draggingRef = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const f = (x: number) => a * x * x + b * x + c;
  const { discriminant, vertex, roots } = useMemo(() => quadraticFeatures(a, b, c), [a, b, c]);

  const toPx = (x: number, y: number): [number, number] => [
    W / 2 + (x / xRange) * (W / 2),
    H / 2 - (y / yRange) * (H / 2),
  ];
  const toModelX = (px: number) => ((px - W / 2) / (W / 2)) * xRange;

  const curvePath = useMemo(() => {
    let d = "";
    const step = (2 * xRange) / 400;
    for (let i = 0; i <= 400; i++) {
      const x = -xRange + i * step;
      const [px, py] = toPx(x, f(x));
      d += `${i === 0 ? "M" : "L"}${px.toFixed(1)},${py.toFixed(1)} `;
    }
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [a, b, c, xRange, yRange]);

  const setCoeff = (which: "a" | "b" | "c", value: number) => {
    const next = { a, b, c, [which]: value };
    if (which === "a") setA(value);
    if (which === "b") setB(value);
    if (which === "c") setC(value);
    props.onCoefficientsChange?.(next.a, next.b, next.c);
  };

  const zoom = (factor: number) => {
    setXRange((v) => Math.min(20, Math.max(2, v * factor)));
    setYRange((v) => Math.min(20, Math.max(2, v * factor)));
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg || cursorX === null) return;
    const p = svgPoint(svg, e.clientX, e.clientY);
    const [cx, cy] = toPx(cursorX, f(cursorX));
    if (Math.hypot(p.x - cx, p.y - cy) < 28) {
      draggingRef.current = true;
      svg.setPointerCapture(e.pointerId);
    }
  };
  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!draggingRef.current || !svgRef.current) return;
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    const x = Math.min(xRange, Math.max(-xRange, toModelX(p.x)));
    const next = Math.round(x * 10) / 10;
    if (cursorX !== null && Math.round(next) !== Math.round(cursorX)) tapHaptic(6);
    setCursorX(next);
  };
  const endDrag = () => {
    draggingRef.current = false;
  };

  const gridLines: ReactNode[] = [];
  for (let i = -Math.floor(xRange); i <= Math.floor(xRange); i++) {
    const [px] = toPx(i, 0);
    gridLines.push(
      <line key={`gx${i}`} x1={px} y1={0} x2={px} y2={H} stroke="var(--color-ink)" strokeOpacity={0.08} strokeWidth={1} />,
    );
  }
  for (let j = -Math.floor(yRange); j <= Math.floor(yRange); j++) {
    const [, py] = toPx(0, j);
    gridLines.push(
      <line key={`gy${j}`} x1={0} y1={py} x2={W} y2={py} stroke="var(--color-ink)" strokeOpacity={0.08} strokeWidth={1} />,
    );
  }
  // Graduations and numbers on both axes, like Tracer mode: a tick every
  // axisStep units, labels kept off the edges and off the other axis.
  const xStep = axisStep(xRange, W / (2 * xRange), 48);
  const yStep = axisStep(yRange, H / (2 * yRange), 36);
  const axisMarks: ReactNode[] = [];
  for (let i = -Math.floor(xRange); i <= Math.floor(xRange); i += xStep) {
    if (i === 0) continue;
    const [px] = toPx(i, 0);
    if (px < 24 || px > W - 24) continue;
    axisMarks.push(
      <line key={`tx${i}`} x1={px} y1={H / 2 - 5} x2={px} y2={H / 2 + 5} stroke="var(--color-ink)" strokeOpacity={0.4} strokeWidth={1.5} />,
      <text key={`lx${i}`} x={px} y={H / 2 + 22} textAnchor="middle" fontSize={15} fill="var(--color-ink)" opacity={0.55} aria-hidden="true">{fmt(i)}</text>,
    );
  }
  for (let j = -Math.floor(yRange); j <= Math.floor(yRange); j += yStep) {
    if (j === 0) continue;
    const [, py] = toPx(0, j);
    if (py < 14 || py > H - 14 || Math.abs(py - H / 2) < 16) continue;
    axisMarks.push(
      <line key={`ty${j}`} x1={W / 2 - 5} y1={py} x2={W / 2 + 5} y2={py} stroke="var(--color-ink)" strokeOpacity={0.4} strokeWidth={1.5} />,
      <text key={`ly${j}`} x={10} y={py + 5} textAnchor="start" fontSize={15} fill="var(--color-ink)" opacity={0.55} aria-hidden="true">{fmt(j)}</text>,
    );
  }
  // The origin, in the same left column as the other y labels.
  axisMarks.push(
    <text key="ly0" x={10} y={H / 2 + 5} textAnchor="start" fontSize={15} fill="var(--color-ink)" opacity={0.55} aria-hidden="true">0</text>,
  );

  return (
    <div className="flex flex-col gap-3">
      <p className="text-[17px] font-semibold leading-6 text-ink">
        <MathTex tex={quadraticLatex(a, b, c)} />
      </p>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label={t("study.graph.parabola.aria", { a: fmt(a), b: fmt(b), c: fmt(c) })}
        className="touch-none select-none rounded-xl border border-hairline bg-card"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {gridLines}
        {axisMarks}
        <line x1={0} y1={H / 2} x2={W} y2={H / 2} stroke="var(--color-ink)" strokeOpacity={0.4} strokeWidth={2} />
        <line x1={W / 2} y1={0} x2={W / 2} y2={H} stroke="var(--color-ink)" strokeOpacity={0.4} strokeWidth={2} />
        <path d={curvePath} fill="none" stroke="var(--color-accent)" strokeWidth={3} strokeLinejoin="round" />
        {vertex !== null && (
          <circle cx={toPx(vertex.x, vertex.y)[0]} cy={toPx(vertex.x, vertex.y)[1]} r={7} fill="var(--color-focus)" stroke="var(--color-app)" strokeWidth={2}>
            <title>{t("study.graph.parabola.vertexTitle")}</title>
          </circle>
        )}
        {roots.map((r) => (
          <circle key={r} cx={toPx(r, 0)[0]} cy={toPx(r, 0)[1]} r={6} fill="var(--color-success)" stroke="var(--color-app)" strokeWidth={2}>
            <title>{t("study.graph.parabola.rootTitle", { x: fmt(r) })}</title>
          </circle>
        ))}
        <circle cx={toPx(0, c)[0]} cy={toPx(0, c)[1]} r={6} fill="var(--color-danger)" stroke="var(--color-app)" strokeWidth={2}>
          <title>{t("study.graph.parabola.interceptTitle", { c: fmt(c) })}</title>
        </circle>
        {cursorX !== null && (
          <g>
            <line
              x1={toPx(cursorX, 0)[0]} y1={0} x2={toPx(cursorX, 0)[0]} y2={H}
              stroke="var(--color-accent)" strokeWidth={1} strokeDasharray="4 4" opacity={0.5}
            />
            <circle
              cx={toPx(cursorX, f(cursorX))[0]} cy={toPx(cursorX, f(cursorX))[1]} r={10}
              fill="var(--color-accent)" stroke="var(--color-app)" strokeWidth={3}
              style={{ cursor: "grab" }}
            />
          </g>
        )}
      </svg>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { tapHaptic(6); zoom(0.6); }}
          className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
          {t("study.graph.parabola.zoomIn")}
        </button>
        <button type="button" onClick={() => { tapHaptic(6); zoom(1.6); }}
          className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
          {t("study.graph.parabola.zoomOut")}
        </button>
        <button type="button" onClick={() => { tapHaptic(6); setCursorX(cursorX === null ? 0 : null); }}
          className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
          {cursorX === null ? t("study.graph.parabola.cursorShow") : t("study.graph.parabola.cursorHide")}
        </button>
      </div>

      <ParamSlider label={t("study.graph.parabola.coeffA")} value={a} min={-3} max={3} step={0.1} onChange={(v) => setCoeff("a", v)} />
      <ParamSlider label={t("study.graph.parabola.coeffB")} value={b} min={-5} max={5} step={0.1} onChange={(v) => setCoeff("b", v)} />
      <ParamSlider label={t("study.graph.parabola.coeffC")} value={c} min={-5} max={5} step={0.1} onChange={(v) => setCoeff("c", v)} />

      <div className="flex flex-col text-[15px] leading-6 text-ink">
        {cursorX !== null && (
          <p className="font-semibold text-ink tabular-nums">
            {t("study.graph.parabola.cursor", { x: fmt(cursorX, 1), y: fmt(f(cursorX)) })}
          </p>
        )}
        {vertex !== null && (
          <p>{t("study.graph.parabola.vertex", { x: fmt(vertex.x), y: fmt(vertex.y) })}</p>
        )}
        <p>Δ = b² − 4ac = {fmt(discriminant)}</p>
        <p>
          {a === 0
            ? t("study.graph.parabola.notParabola")
            : roots.length === 0
              ? t("study.graph.parabola.noRoots")
              : roots.length === 1
                ? t("study.graph.parabola.doubleRoot", { x: fmt(roots[0]) })
                : t("study.graph.parabola.roots", { x1: fmt(roots[0]), x2: fmt(roots[1]) })}
        </p>
        <p>
          <span style={{ color: "var(--color-focus)" }}>● {t("study.graph.parabola.vertexTitle")}</span>{" "}
          <span style={{ color: "var(--color-success)" }}>● {t("study.graph.parabola.legendRoots")}</span>{" "}
          <span style={{ color: "var(--color-danger)" }}>● f(0) = c</span>
        </p>
      </div>
    </div>
  );
}
