import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Coins, Orbit, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { estimateRoutineCost, routineCostLabel } from "@/lib/routine-cost";
import { toastSucces } from "@/lib/toast";
import { useModalDialog } from "@/hooks/use-modal-dialog";
import type { Bot } from "@/state/store";
import { useStoreDispatch } from "@/state/store-select";
import { BotAvatar } from "../Avatar";
import { MascotAnime, mascotForBot } from "../mascot-anime";
import { launchSubagent } from "./subagent-launch";

// Lancement d'un sous-agent-lune (pattern Hermes Agent, MIT
// NousResearch/hermes-agent — repris comme pattern, code original) :
// mission courte, agent parent, modèle et budget estimé avant lancement.

export function SubagentLaunchSheet({ bots, onClose, restore, initialParentId }: {
  bots: readonly Bot[];
  onClose: () => void;
  restore: { bot: Bot; threadId: string; threadsShown: boolean } | null;
  initialParentId?: string;
}) {
  const dispatch = useStoreDispatch();
  const dialog = useRef<HTMLDivElement>(null);
  useModalDialog(dialog, onClose);
  const [parentId, setParentId] = useState(initialParentId ?? bots[0]?.id ?? "");
  const [mission, setMission] = useState("");
  const parent = bots.find((bot) => bot.id === parentId) ?? bots[0];
  const budget = parent ? routineCostLabel(estimateRoutineCost(parent)) : null;
  const modelLabel = parent?.modelSelection?.model ?? "";

  const launch = () => {
    if (!parent || !mission.trim()) return;
    tapHaptic(10);
    launchSubagent(dispatch, parent, mission, restore, modelLabel, budget);
    toastSucces(t("subagent.launched", { name: parent.name }));
    onClose();
  };

  return createPortal(
    <div className="ui-scrim ui-scrim-strong fixed inset-0 z-[60] flex items-end justify-center" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialog} role="dialog" tabIndex={-1} aria-modal="true" aria-label={t("subagent.launch")} data-subagent-sheet=""
        className="ui-modal animate-sheet-in motion-reduce:animate-none flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl rounded-b-none border-b-0 pb-[env(safe-area-inset-bottom)]"
        style={{ outline: "none" }}>
        <div aria-hidden="true" className="flex justify-center pb-0.5 pt-2"><span className="h-1 w-9 rounded-full bg-ink/20" /></div>
        <header className="flex items-center justify-between px-4 pb-1 pt-0.5">
          <h2 className="flex items-center gap-2 text-[16px] font-bold text-ink"><Orbit size={17} aria-hidden="true" /> {t("subagent.launch")}</h2>
          <button type="button" onClick={onClose} aria-label={t("common.close")}
            className="press-scale flex size-12 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-accent/60">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="overflow-y-auto px-4 pb-4">
          <p className="pt-1 text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">{t("subagent.parent")}</p>
          <div role="radiogroup" aria-label={t("subagent.parent")} className="flex flex-wrap gap-1.5 pt-2">
            {bots.map((bot) => {
              const mascot = mascotForBot(bot);
              const selected = bot.id === parent?.id;
              return (
                <button key={bot.id} type="button" role="radio" aria-checked={selected} data-subagent-parent={bot.id}
                  onClick={() => { tapHaptic(6); setParentId(bot.id); }}
                  className={cn("press-scale flex min-h-12 items-center gap-1.5 rounded-full border px-2.5 py-1 outline-none focus-visible:ring-2 focus-visible:ring-accent/60", selected ? "border-accent bg-accent/12" : "border-hairline/60 bg-card")}>
                  {mascot ? <MascotAnime mascot={mascot} state="idle" size={24} /> : <BotAvatar bot={bot} size={24} state="idle" motion="none" motionKey={0} />}
                  <span dir="auto" className="text-[12.5px] font-bold text-ink">{bot.name}</span>
                </button>
              );
            })}
          </div>
          <label className="block pt-4 text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary" htmlFor="subagent-mission">{t("subagent.mission")}</label>
          <textarea id="subagent-mission" data-subagent-mission="" value={mission} onChange={(event) => setMission(event.target.value)}
            placeholder={t("subagent.missionHint")} rows={3}
            className="mt-2 min-h-12 w-full resize-none rounded-2xl border border-hairline bg-card px-3 py-2.5 text-[14px] leading-5 text-ink outline-none placeholder:text-ink-tertiary focus-visible:ring-2 focus-visible:ring-accent/60" />
          <div className="flex flex-wrap gap-1.5 pt-3">
            {modelLabel && (
              <span className="flex min-h-12 items-center rounded-full bg-ink/[0.05] px-3 text-[12px] font-bold text-ink-secondary">
                {t("subagent.model")} · <span dir="auto">{modelLabel}</span>
              </span>
            )}
            <span className="flex min-h-12 items-center gap-1.5 rounded-full bg-ink/[0.05] px-3 text-[12px] font-bold text-ink-secondary">
              <Coins size={13} aria-hidden="true" /> {t("subagent.budget")} · {budget ?? t("subagent.budgetNone")}
            </span>
          </div>
          <button type="button" data-subagent-start="" disabled={!mission.trim()} onClick={launch}
            className="press-scale mt-4 flex h-14 w-full items-center justify-center rounded-full bg-ink px-6 text-[15px] font-semibold text-app shadow-(--shadow-float) outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-default disabled:opacity-40">
            {t("subagent.start")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
