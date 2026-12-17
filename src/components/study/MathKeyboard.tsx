import type { RefObject } from "react";
import { Delete, Sigma } from "lucide-react";
import { cn } from "@/lib/cn";
import { backspaceAtCursor, insertAtCursor, type InsertAtCursor } from "@/lib/study/math-tex";
import { t } from "@/lib/i18n";

interface MathKey {
  label: string;
  insert: string;
  cursorBack?: number;
  aria: string;
}

const KEYS: readonly MathKey[] = [
  { label: "x", insert: "x", aria: "x" },
  { label: "x²", insert: "x²", aria: "x²" },
  { label: "x³", insert: "x³", aria: "x³" },
  { label: "√", insert: "√()", cursorBack: 1, aria: "√" },
  { label: "π", insert: "π", aria: "π" },
  { label: "÷", insert: "÷", aria: "÷" },
  { label: "×", insert: "×", aria: "×" },
  { label: "(", insert: "(", aria: "(" },
  { label: ")", insert: ")", aria: ")" },
  { label: "^", insert: "^", aria: "^" },
  { label: "uₙ", insert: "uₙ", aria: "uₙ" },
  { label: "/", insert: "/", aria: "/" },
  { label: ".", insert: ".", aria: "." },
  { label: "−", insert: "−", aria: "−" },
  { label: "+", insert: "+", aria: "+" },
];

/**
 * Clavier mathématique natif téléphone : insère l'écriture naturelle
 * (x², √, π, ÷, ×, uₙ) à la position du curseur du champ ciblé.
 */
/** Les fonctions d'exemple du grapheur vivent dans le clavier, pas dans la vue. */
const EXAMPLE_FUNCTIONS = ["x²", "sin(x)", "1/x", "x³ − 3x"];

export function MathKeyboard({ inputRef, value, onChange, onLoad }: {
  inputRef: RefObject<HTMLInputElement | null>;
  value: string;
  onChange: (next: string) => void;
  onLoad?: (example: string) => void;
}) {
  const apply = (next: InsertAtCursor) => {
    onChange(next.value);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(next.selectionStart, next.selectionStart);
      }
    });
  };
  const insert = (key: MathKey) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    apply(insertAtCursor({ value, selectionStart: start }, key.insert, key.cursorBack ?? 0));
  };
  const backspace = () => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? start;
    apply(backspaceAtCursor({ value, selectionStart: start }, end));
  };
  return (
    <div className="flex shrink-0 flex-col gap-2">
      <div role="group" aria-label={t("study.math.keyboard")} className="grid shrink-0 grid-cols-8 gap-2">
        {KEYS.map((key) => (
          <button key={key.label} type="button" aria-label={key.aria} onClick={() => insert(key)}
            className="flex min-h-12 items-center justify-center rounded-lg bg-ink/[0.06] text-[15px] font-medium text-ink hover:bg-ink/[0.09] focus-visible:outline-2 focus-visible:outline-focus">
            {key.label}
          </button>
        ))}
        <button type="button" aria-label={t("study.math.backspace")} onClick={backspace}
          className="flex min-h-12 items-center justify-center rounded-lg bg-ink/[0.06] text-ink hover:bg-ink/[0.09] focus-visible:outline-2 focus-visible:outline-focus">
          <Delete size={16} aria-hidden="true" />
        </button>
      </div>
      {onLoad && (
        <div className="grid grid-cols-4 gap-2">
          {EXAMPLE_FUNCTIONS.map((example) => (
            <button key={example} type="button" onClick={() => onLoad(example)}
              className="flex min-h-12 items-center justify-center rounded-lg bg-ink/[0.06] text-[14px] text-ink hover:bg-ink/[0.09] focus-visible:outline-2 focus-visible:outline-focus">
              {example}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Le bouton du clavier : icône Σ + libellé visible, jamais l'icône seule. */
export function MathKeyboardToggle({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button type="button" data-math-keyboard-toggle="" aria-pressed={open} aria-label={t("study.math.keyboard")}
      onClick={onToggle}
      className={cn("flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-focus",
        open ? "border-accent/40 bg-accent/10 text-accent" : "border-hairline text-ink hover:bg-ink/[0.06]")}>
      <Sigma size={16} aria-hidden="true" />
      {t("study.math.short")}
    </button>
  );
}
