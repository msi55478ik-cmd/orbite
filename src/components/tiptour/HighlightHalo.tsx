import type { ScreenElement } from "@/lib/tiptour/screen-model";

export function HighlightHalo({ target, label }: { target: ScreenElement | null; label: string }) {
  if (!target) return null;
  const { x, y, w, h } = target.bounds;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const sheetX = window.innerWidth / 2;
  const sheetY = window.innerHeight;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70]">
      {/* Fil lumineux : la feuille guide l'œil jusqu'à la cible. */}
      <svg data-tiptour-thread="" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path
          d={`M ${sheetX} ${sheetY} C ${sheetX} ${sheetY - 120}, ${cx} ${cy + 120}, ${cx} ${cy}`}
          fill="none"
          stroke="var(--color-focus)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="6 7"
          className="animate-tiptour-thread motion-reduce:animate-none"
          opacity="0.85"
        />
        <circle cx={cx} cy={cy} r="4" fill="var(--color-focus)" />
      </svg>
      <div
        data-tiptour-halo=""
        className="animate-tiptour-halo absolute rounded-[14px] border-2 border-ink motion-reduce:animate-none"
        style={{ left: x - 4, top: y - 4, width: w + 8, height: h + 8 }}
      >
        <span className="absolute -right-1.5 -top-1.5 size-3 rounded-full bg-focus ring-2 ring-app" />
      </div>
      <div
        className="absolute max-w-[280px] rounded-full bg-ink px-3 py-1.5 text-[12px] font-medium leading-4 text-app shadow-(--shadow-float)"
        style={{ left: Math.max(8, Math.min(x, window.innerWidth - 288)), top: Math.max(8, y - 40) }}
      >
        {label}
      </div>
    </div>
  );
}
