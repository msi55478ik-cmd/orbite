import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import type { A2UIComponent, A2UISurface } from "@/lib/study/a2ui";
import { MathKeyboard, MathKeyboardToggle } from "./MathKeyboard";
import { MathText } from "./MathTex";

interface A2UISurfaceProps {
  surface: A2UISurface;
  dataModel: Record<string, string>;
  onDataModel: (path: string, value: string) => void;
  onAction: (action: string) => void;
  /** Actions to hide (e.g. "close" when the host already shows its own X). */
  hideActions?: readonly string[];
}

function SurfaceText({ component, dataModel }: { component: Extract<A2UIComponent, { type: "Text" }>; dataModel: Record<string, string> }) {
  const text = component.bind !== undefined ? (dataModel[component.bind] ?? "") : component.text;
  if (!text) return null;
  return (
    <p dir="auto" className={cn("break-words",
      component.role === "title" ? "text-[15px] font-semibold leading-5 text-ink"
        : component.role === "hint" ? "text-[13px] leading-[18px] text-ink-secondary"
          : "text-[14px] leading-5 text-ink")}>
      <MathText text={text} />
    </p>
  );
}

function SurfaceTextField({ component, dataModel, onDataModel }: {
  component: Extract<A2UIComponent, { type: "TextField" }>;
  dataModel: Record<string, string>;
  onDataModel: (path: string, value: string) => void;
}) {
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const value = dataModel[component.path] ?? "";
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <input ref={inputRef} value={value} onChange={(event) => onDataModel(component.path, event.target.value)}
          inputMode={component.inputMode === "decimal" ? "decimal" : "text"}
          placeholder={component.label} aria-label={component.label}
          className="min-h-12 min-w-0 flex-1 rounded-full border border-hairline bg-composer px-3.5 text-[14px] text-ink placeholder:text-ink-tertiary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60" />
        <MathKeyboardToggle open={keyboardOpen} onToggle={() => setKeyboardOpen((open) => !open)} />
      </div>
      {keyboardOpen && <div data-math-keyboard=""><MathKeyboard inputRef={inputRef} value={value} onChange={(next) => onDataModel(component.path, next)} /></div>}
    </div>
  );
}

/** Renderer A2UI local : une surface JSON devient des composants MausBot.
 * Type inconnu → notice de repli, jamais de crash, jamais d'exécution. */
export function A2UISurface({ surface, dataModel, onDataModel, onAction, hideActions }: A2UISurfaceProps) {
  const byId = new Map(surface.components.map((component) => [component.id, component]));
  const render = (id: string): React.ReactNode => {
    const component = byId.get(id);
    if (!component) return null;
    if (component.type === "Button" && hideActions?.includes(component.action)) return null;
    switch (component.type) {
      case "Text":
        return <SurfaceText key={id} component={component} dataModel={dataModel} />;
      case "TextField":
        return <SurfaceTextField key={id} component={component} dataModel={dataModel} onDataModel={onDataModel} />;
      case "ChoicePicker":
        return (
          <div key={id} className="flex flex-col gap-2" role="group">
            {component.options.map((option) => (
              <button key={option.value} type="button" aria-pressed={dataModel[component.path] === option.value}
                onClick={() => onDataModel(component.path, option.value)}
                className={cn("flex min-h-12 items-center rounded-xl border px-3.5 text-left text-[14px] focus-visible:outline-2 focus-visible:outline-focus",
                  dataModel[component.path] === option.value ? "border-accent/60 bg-accent/10 text-ink" : "border-hairline bg-card text-ink hover:bg-ink/[0.04]")}>
                <span dir="auto" className="break-words"><MathText text={option.label} /></span>
              </button>
            ))}
          </div>
        );
      case "Button":
        return (
          <button key={id} type="button" onClick={() => onAction(component.action)}
            className={cn("flex min-h-12 flex-1 items-center justify-center rounded-full px-4 text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-focus",
              component.variant === "primary" ? "bg-ink text-app" : "border border-hairline text-ink hover:bg-ink/[0.06]")}>
            {component.label}
          </button>
        );
      case "Divider":
        return <div key={id} aria-hidden="true" className="h-px bg-hairline" />;
      case "Card":
        return <div key={id} className="flex flex-col gap-2 rounded-xl border border-hairline bg-card p-3">{component.children.map(render)}</div>;
      case "Row":
        return <div key={id} className="flex items-center gap-2">{component.children.map(render)}</div>;
      case "Column":
        return <div key={id} className="flex flex-col gap-3">{component.children.map(render)}</div>;
      default:
        return (
          <p key={id} className="text-[13px] leading-[18px] text-ink-tertiary">
            {t("study.a2ui.unsupported")} : {(component as { type: string }).type}
          </p>
        );
    }
  };
  const root = surface.components.find((component) => component.type === "Column" && component.id === "root");
  return (
    <div data-a2ui-surface={surface.surfaceId} className="flex flex-col gap-2 rounded-xl border border-hairline bg-card px-3.5 py-3">
      {root ? render(root.id) : surface.components.map((component) => render(component.id))}
    </div>
  );
}
