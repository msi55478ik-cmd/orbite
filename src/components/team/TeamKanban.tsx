import { useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Coins, GripVertical, Orbit, Square } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { KANBAN_COLUMNS, kanbanCards, resolveKanbanDrop, type KanbanCard, type KanbanColumn } from "@/lib/kanban";
import { estimateRoutineCost, routineCostLabel } from "@/lib/routine-cost";
import { subagentStatus } from "@/lib/subagents";
import { collectHandoffs } from "@/lib/team-handoffs";
import { toastSucces } from "@/lib/toast";
import type { Bot } from "@/state/store";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { useShowThreads } from "@/lib/thread-preferences";
import { BotAvatar } from "../Avatar";
import { MascotAnime, mascotForBot } from "../mascot-anime";
import { handoffTask, stopSubagent, useSubagents } from "./subagent-launch";
import { SubagentLaunchSheet } from "./SubagentLaunch";

// Kanban mobile des tâches des agents (pattern Hermes Agent, MIT
// NousResearch/hermes-agent — repris comme pattern, code original) :
// colonnes À faire / En cours / Terminé empilées pour le téléphone. Une
// carte glissée sur un agent lui passe le relais (handoff Nod : la carte
// change de main quand un agent passe le relais) ; glissée sur une autre
// colonne, elle ouvre la tâche. Les sous-agents-lunes vivent au-dessus du
// tableau : mission, état en direct, journal, arrêt.

const COLUMN_KEYS: Record<KanbanColumn, "kanban.todo" | "kanban.doing" | "kanban.done"> = {
  todo: "kanban.todo",
  doing: "kanban.doing",
  done: "kanban.done",
};

interface DragState {
  card: KanbanCard;
  dx: number;
  dy: number;
  startX: number;
  startY: number;
}

export function TeamKanban({ bots, onOpenTask }: {
  bots: readonly Bot[];
  onOpenTask: (bot: Bot, threadId: string) => void;
}) {
  const dispatch = useStoreDispatch();
  const showThreads = useShowThreads();
  const selectedId = useStoreSelector((state) => state.selectedId);
  const subagents = useSubagents(bots);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const handoffBots = useMemo(() => {
    const ids = new Set<string>();
    for (const handoff of collectHandoffs(bots, 12)) {
      if (handoff.state === "working" || handoff.state === "claimed") ids.add(handoff.toBotId);
    }
    return ids;
  }, [bots]);
  const columns = useMemo(() => kanbanCards(bots, handoffBots), [bots, handoffBots]);
  const visibleBots = bots.filter((bot) => !bot.hidden);
  const currentBot = bots.find((bot) => bot.id === selectedId);
  const restore = currentBot ? { bot: currentBot, threadId: currentBot.threadId, threadsShown: showThreads } : null;

  const dropAt = (x: number, y: number, card: KanbanCard) => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const agentEl = el?.closest<HTMLElement>("[data-kanban-agent]");
    const columnEl = el?.closest<HTMLElement>("[data-kanban-column]");
    const drop = resolveKanbanDrop(card, {
      botId: agentEl?.dataset.kanbanAgent,
      column: columnEl?.dataset.kanbanColumn as KanbanColumn | undefined,
    });
    if (drop.kind === "reassign") {
      const target = bots.find((bot) => bot.id === drop.botId);
      if (!target) return;
      tapHaptic(10);
      handoffTask(dispatch, target, card.task.title || t("kanban.title"), card.bot.name, restore);
      toastSucces(t("kanban.reassigned", { name: target.name }));
    } else if (drop.kind === "open") {
      tapHaptic(6);
      onOpenTask(card.bot, card.task.threadId);
    }
  };

  const startDrag = (event: ReactPointerEvent<HTMLElement>, card: KanbanCard) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const state: DragState = { card, dx: 0, dy: 0, startX: event.clientX, startY: event.clientY };
    dragRef.current = state;
    setDrag(state);
    tapHaptic(8);
  };
  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const state = dragRef.current;
    if (!state) return;
    const next = { ...state, dx: event.clientX - state.startX, dy: event.clientY - state.startY };
    dragRef.current = next;
    setDrag(next);
  };
  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const state = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!state) return;
    if (Math.abs(state.dx) + Math.abs(state.dy) < 8) return;
    dropAt(event.clientX, event.clientY, state.card);
  };

  const stateChip = (card: KanbanCard) => card.column === "todo"
    ? { label: t("kanban.needsYou"), className: "bg-warning/15 text-warning" }
    : card.column === "doing"
      ? { label: t("kanban.working"), className: "bg-success/15 text-success" }
      : { label: t("kanban.finished"), className: "bg-ink/[0.06] text-ink-secondary" };

  const renderCard = (card: KanbanCard) => {
    const mascot = mascotForBot(card.bot);
    const cost = routineCostLabel(estimateRoutineCost(card.bot));
    const chip = stateChip(card);
    const dragging = drag?.card.task.threadId === card.task.threadId && drag?.card.bot.id === card.bot.id;
    return (
      <article key={`${card.bot.id}:${card.task.threadId}`} data-kanban-card={card.task.threadId}
        className={cn("relative flex items-stretch gap-1 rounded-3xl border border-hairline/60 bg-card p-2 shadow-(--shadow-float)", dragging && "z-10 shadow-lg")}
        style={dragging && drag ? { transform: `translate(${drag.dx}px, ${drag.dy}px) scale(1.02)`, transition: "none" } : { transition: "transform 300ms cubic-bezier(0.22,1.2,0.36,1)" }}>
        <button type="button" data-kanban-grip={card.task.threadId}
          aria-label={t("kanban.drag", { title: card.task.title || card.bot.name })}
          onPointerDown={(event) => startDrag(event, card)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => { dragRef.current = null; setDrag(null); }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            onOpenTask(card.bot, card.task.threadId);
          }}
          className="flex w-12 shrink-0 touch-none items-center justify-center rounded-2xl text-ink-tertiary outline-none hover:bg-ink/[0.04] focus-visible:ring-2 focus-visible:ring-accent/60">
          <GripVertical size={17} aria-hidden="true" />
        </button>
        <button type="button" onClick={() => onOpenTask(card.bot, card.task.threadId)}
          className="press-scale flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-1 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
          <span className="flex size-10 shrink-0 items-center justify-center">
            {mascot ? <MascotAnime mascot={mascot} state={card.column === "doing" ? "think" : "idle"} size={34} /> : <BotAvatar bot={card.bot} size={34} state="idle" motion="none" motionKey={0} />}
          </span>
          <span className="min-w-0 flex-1">
            <span dir="auto" className="line-clamp-2 text-[13.5px] font-semibold leading-[17px] text-ink">{card.task.title || card.bot.name}</span>
            <span className="mt-1 flex flex-wrap items-center gap-1.5">
              <span dir="auto" className="text-[11.5px] font-medium text-ink-secondary">{card.bot.name}</span>
              <span className={cn("rounded-full px-1.5 py-0.5 text-[10px] font-bold", chip.className)}>{chip.label}</span>
              {card.handoffActive && <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold text-accent-text">{t("kanban.handoff")}</span>}
              {cost && <span className="flex items-center gap-1 text-[11px] font-medium text-ink-tertiary"><Coins size={11} aria-hidden="true" />{t("kanban.cost", { cost })}</span>}
            </span>
          </span>
        </button>
      </article>
    );
  };

  const recentSubagents = [...subagents].sort((a, b) => b.startedAt - a.startedAt).slice(0, 5);

  return (
    <div data-kanban="" className="px-2 pb-2">
      <section aria-label={t("subagent.title")} className="rounded-3xl border border-hairline/60 bg-card px-3 py-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap text-[13px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">
            <Orbit size={15} aria-hidden="true" className="shrink-0" /> {t("subagent.title")}
          </h3>
          <button type="button" data-subagent-launch="" aria-label={t("subagent.launch")} onClick={() => { tapHaptic(6); setLaunchOpen(true); }}
            className="press-scale flex min-h-12 shrink-0 items-center whitespace-nowrap rounded-full bg-ink px-4 text-[13px] font-bold text-app shadow-(--shadow-float) outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
            {t("subagent.start")}
          </button>
        </div>
        {recentSubagents.length === 0 && <p className="pt-1 text-[12.5px] text-ink-secondary">{t("subagent.empty")}</p>}
        <ul className="flex flex-col gap-1.5 pt-1">
          {recentSubagents.map((record) => {
            const parent = bots.find((bot) => bot.id === record.parentBotId);
            const status = subagentStatus(record, parent);
            const mascot = parent ? mascotForBot(parent) : null;
            return (
              <li key={record.id} data-subagent={record.id} className="flex min-h-12 items-center gap-2.5 rounded-2xl bg-ink/[0.04] px-2.5 py-1.5">
                <span className="relative flex size-9 shrink-0 items-center justify-center">
                  {mascot && <MascotAnime mascot={mascot} state={status === "working" ? "think" : "idle"} size={26} />}
                  <span aria-hidden="true" className={cn("absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-card", status === "working" || status === "launching" ? "animate-pulse bg-success motion-reduce:animate-none" : "bg-ink/25")} />
                </span>
                <span className="min-w-0 flex-1">
                  <span dir="auto" className="block truncate text-[13px] font-semibold text-ink">{record.mission}</span>
                  <span className="block text-[11.5px] text-ink-secondary">
                    {parent && <><span dir="auto">{parent.name}</span> · </>}
                    {t(status === "working" ? "subagent.working" : status === "launching" ? "subagent.launching" : status === "stopped" ? "subagent.stopped" : "subagent.done")}
                    {record.budgetLabel && <> · {record.budgetLabel}</>}
                  </span>
                </span>
                {record.threadId && parent && (
                  <button type="button" onClick={() => onOpenTask(parent, record.threadId!)}
                    className="press-scale flex min-h-12 shrink-0 items-center rounded-full bg-ink/[0.06] px-3 text-[12px] font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
                    {t("subagent.open")}
                  </button>
                )}
                {(status === "working" || status === "launching") && (
                  <button type="button" aria-label={t("subagent.stop")} onClick={() => { tapHaptic(8); stopSubagent(record, dispatch); }}
                    className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full bg-danger/10 text-danger outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
                    <Square size={15} aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div aria-label={t("kanban.reassignHint")} className="flex gap-1.5 overflow-x-auto px-1 py-2.5">
        {visibleBots.map((bot) => {
          const mascot = mascotForBot(bot);
          return (
            <span key={bot.id} data-kanban-agent={bot.id}
              className={cn("flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border border-hairline/60 bg-card px-2.5 py-1", drag && "ring-2 ring-accent/40")}>
              {mascot ? <MascotAnime mascot={mascot} state="idle" size={24} /> : <BotAvatar bot={bot} size={24} state="idle" motion="none" motionKey={0} />}
              <span dir="auto" className="text-[12px] font-bold text-ink">{bot.name}</span>
            </span>
          );
        })}
      </div>
      <p className="px-1 pb-1 text-[12px] text-ink-tertiary">{t("kanban.reassignHint")}</p>

      {KANBAN_COLUMNS.map((column) => (
        <section key={column} data-kanban-column={column} aria-label={t(COLUMN_KEYS[column])} className="pt-3">
          <h3 className="flex items-center gap-2 px-1 text-[13px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">
            {t(COLUMN_KEYS[column])}
            <span className="rounded-full bg-ink/[0.07] px-1.5 text-[11px] tabular-nums text-ink-secondary">{columns[column].length}</span>
          </h3>
          <div className="flex flex-col gap-2 pt-2">
            {columns[column].length === 0 && <p className="px-1 py-2 text-[12.5px] text-ink-tertiary">{t("kanban.empty")}</p>}
            {columns[column].map(renderCard)}
          </div>
        </section>
      ))}

      {launchOpen && (
        <SubagentLaunchSheet bots={visibleBots} onClose={() => setLaunchOpen(false)} restore={restore} />
      )}
    </div>
  );
}
