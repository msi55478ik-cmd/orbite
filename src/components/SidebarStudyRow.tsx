import { ChevronRight, GraduationCap } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { closeStudy, openStudy, useStudyPanel } from "@/state/study";

// Accès Études sobre : une ligne, pas une carte de progression. La
// gamification (séries, révisions dues, célébrations) vit dans la section
// Études elle-même, jamais dans la barre latérale de la partie normale.
export function SidebarStudyRow({ icons, large, onOpened }: {
  icons: boolean;
  large: boolean;
  onOpened?: () => void;
}) {
  const { open } = useStudyPanel();
  const toggle = () => {
    tapHaptic(6);
    if (open) closeStudy();
    else { openStudy(); onOpened?.(); }
  };
  const label = t("study.title");
  if (icons) {
    return (
      <button data-tiptour-id="etudes" type="button" data-sidebar-study="" aria-label={label} title={label} aria-pressed={open} onClick={toggle}
        className={cn("relative mx-auto mb-1 flex size-12 shrink-0 items-center justify-center rounded-xl text-ink-secondary hover:bg-raised hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus", open && "bg-raised text-ink")}>
        <GraduationCap size={20} aria-hidden="true" />
      </button>
    );
  }
  return (
    <div className="px-3 pb-1">
      <button data-tiptour-id="etudes" type="button" data-sidebar-study="" aria-label={label} title={label} aria-pressed={open} onClick={toggle}
        className={cn("flex min-h-12 w-full min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left outline-none hover:bg-raised/60 active:bg-raised focus-visible:ring-2 focus-visible:ring-accent/60", open && "bg-raised/60")}>
        <span className={cn("relative grid shrink-0 place-items-center rounded-full", open ? "bg-ink/[0.16] text-ink" : "bg-raised text-ink-secondary", large ? "size-9" : "size-8")}>
          <GraduationCap size={16} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium leading-5 text-ink">{label}</span>
        <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-tertiary rtl:-scale-x-100" />
      </button>
    </div>
  );
}
