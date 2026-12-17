import { SquarePen } from "lucide-react";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import { useStoreDispatch } from "@/state/store-select";
import { useAdvancedMode } from "@/lib/interface-mode";
import { useBotHasThreads, useThreadTabsShown } from "./HeaderThreadTabs";

export function NewThreadHeaderButton({ botId }: { botId: string }) {
  const dispatch = useStoreDispatch();
  const tabs = useThreadTabsShown();
  const simplePill = !useAdvancedMode() && window.ogb?.remoteClient?.active !== true;
  const pillHasIt = useBotHasThreads(botId) && simplePill;
  if (pillHasIt) return null;
  return (
    <button
      type="button"
      data-new-thread
      onClick={() => dispatch({ type: "newTask", botId })}
      aria-label={t("task.newShort")}
      aria-keyshortcuts="Meta+T Control+T"
      title={t("task.newShort")}
      // A 360 px phone header cannot fit back + hero pill + stop + new-thread + Plus and still read the bot's
      // name: the shortcut hides here, where three labelled ways already start a thread (drawer "Nouveau",
      // Plus menu "Nouvelle conversation", hero pill thread tabs). Desktop keeps it.
      className={cn(tabs && "md:hidden", "flex size-11 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors duration-[120ms] hover:bg-ink/[0.06] hover:text-ink active:bg-ink/[0.08] motion-reduce:transition-none", "max-md:hidden")}
    >
      <SquarePen size={16} aria-hidden="true" />
    </button>
  );
}
