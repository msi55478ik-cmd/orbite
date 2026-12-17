import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { CalendarClock, ChevronDown, ChevronRight, Coins, GripVertical, MessageCircleQuestion, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t, activeLocale } from "@/lib/i18n";
import { isPlaceId } from "@/lib/place-chat";
import { setPointedContext } from "@/lib/pointed-ask";
import { estimateRoutineCost, routineCostLabel } from "@/lib/routine-cost";
import { routineDateTime, routineNextLabel } from "@/lib/routine-display";
import {
  agentIdOfCard,
  CONTEXTE_CARD_ID,
  defaultCardOrder,
  dragTargetIndex,
  isAgentCardId,
  loadSidebarCardsState,
  moveCard,
  nextRoutine,
  reconcileCardOrder,
  saveSidebarCardsState,
  toggleCollapsed,
  upcomingRoutines,
  type SidebarCardId,
} from "@/lib/sidebar-cards";
import { chainHandoffs, collectHandoffs } from "@/lib/team-handoffs";
import type { AppState, Bot } from "@/state/store";
import type { Routine } from "@/lib/routines";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { BotAvatar } from "./Avatar";
import { MascotAnime, mascotForBot } from "./mascot-anime";
import { sidebarBotStatus } from "./SidebarBotActivity";
import { SidebarWorkingStep } from "./SidebarWorkingStep";
import { collectTeamApprovals } from "./TeamApprovals";
import { ApprovalGroupsSheet, MemorySheet, ModelSheet } from "./team/TeamSheets";
import { openBotSettings } from "./bot-panel/panel-link";
import { SubagentLaunchSheet } from "./team/SubagentLaunch";
import { useShowThreads } from "@/lib/thread-preferences";

// Cartes vivantes de la sidebar Orbite — pattern « sidebar cards » de Buzz
// (block/buzz-app, Apache-2.0 : registre de cartes à en-tête, réarrangeables
// parmi les sections natives, tap = détail) adapté au mobile : glisser au
// doigt par appui long ou poignée, repli persisté, détail en feuille bord à
// bord. Les cartes vivent entre la vue orbitale et les conversations ; la
// seule action colorée de la sidebar reste « Nouvelle conversation ».

const CARD_GAP = 8;
const NO_ROUTINES: Routine[] = [];

interface DragState {
  id: SidebarCardId;
  fromIndex: number;
  targetIndex: number;
  dy: number;
  height: number;
  midpoints: number[];
  startY: number;
}

export function SidebarCards({ bots, pendingQueued, onOpenBot }: {
  bots: Bot[];
  pendingQueued: AppState["pendingQueued"];
  onOpenBot: (bot: Bot) => void;
}) {
  const dispatch = useStoreDispatch();
  const routines = useStoreSelector((s) => s.routines) ?? NO_ROUTINES;
  const selectedId = useStoreSelector((s) => s.selectedId);
  const [saved, setSaved] = useState(loadSidebarCardsState);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [detail, setDetail] = useState<SidebarCardId | null>(null);
  const [subagentFor, setSubagentFor] = useState<Bot | null>(null);
  const showThreads = useShowThreads();
  // L'élément touché devient l'écran suivant : la feuille de détail naît
  // de la géométrie de la carte (origine + échelle), puis grandit.
  const [detailFrom, setDetailFrom] = useState<{ top: number; height: number } | null>(null);
  const [detailIn, setDetailIn] = useState(false);
  const openDetail = (id: SidebarCardId) => {
    const rect = cardRefs.current.get(id)?.getBoundingClientRect();
    setDetailFrom(rect ? { top: rect.top, height: rect.height } : null);
    setDetailIn(false);
    setDetail(id);
    requestAnimationFrame(() => requestAnimationFrame(() => setDetailIn(true)));
  };
  const [sheet, setSheet] = useState<{ kind: "model" | "memory"; bot: Bot } | { kind: "approvals" } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const cardRefs = useRef(new Map<SidebarCardId, HTMLElement>());
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Lune ↔ carte, deux états du même objet : l'appui long sur une lune du
  // système orbital amène sa carte vivante à l'œil et la fait pulser.
  useEffect(() => {
    const onFocusCard = (event: Event) => {
      const botId = (event as CustomEvent<{ botId: string }>).detail?.botId;
      if (!botId) return;
      const el = cardRefs.current.get(`agent:${botId}`);
      if (!el) return;
      el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });
      el.classList.remove("orbite-card-pulse");
      void el.offsetWidth;
      el.classList.add("orbite-card-pulse");
      tapHaptic(8);
    };
    window.addEventListener("orbite-moon-focus-card", onFocusCard);
    return () => window.removeEventListener("orbite-moon-focus-card", onFocusCard);
  }, [reducedMotion]);

  const { waiting, working, resting, approvalsByBot, pendingTotal } = useMemo(() => {
    const visible = bots.filter((bot) => !bot.hidden && !isPlaceId(bot.id));
    const waiting: Bot[] = [];
    const working: Bot[] = [];
    const resting: Bot[] = [];
    for (const bot of visible) {
      const status = sidebarBotStatus(bot, pendingQueued, bot.messages);
      if (status.waiting) waiting.push(bot);
      else if (status.working) working.push(bot);
      else resting.push(bot);
    }
    const approvals = collectTeamApprovals(visible).pending;
    const approvalsByBot = new Map<string, number>();
    for (const item of approvals) approvalsByBot.set(item.bot.id, (approvalsByBot.get(item.bot.id) ?? 0) + 1);
    return { waiting, working, resting, approvalsByBot, pendingTotal: approvals.length };
  }, [bots, pendingQueued]);

  const agentBots = useMemo(() => [...waiting, ...working], [waiting, working]);
  const available = useMemo(() => defaultCardOrder(agentBots.map((bot) => bot.id)), [agentBots]);
  const order = useMemo(() => reconcileCardOrder(saved.order, available), [saved.order, available]);
  const handoffs = useMemo(() => collectHandoffs(bots, 3), [bots]);

  const persist = (next: typeof saved) => {
    setSaved(next);
    saveSidebarCardsState(next);
  };

  const face = (bot: Bot, state: "think" | "idle" | "alert", size = 38) => {
    const mascot = !bot.avatarUrl ? mascotForBot(bot) : null;
    return mascot ? <MascotAnime mascot={mascot} state={state} size={size} /> : <BotAvatar bot={bot} size={size} />;
  };

  const askAgent = (bot: Bot) => {
    tapHaptic(6);
    const status = waiting.includes(bot) ? t("sidebar.liveTeam.waiting") : t("sidebar.liveTeam.working");
    setPointedContext(bot.threadId, { kind: "team-row", botId: bot.id, status });
    onOpenBot(bot);
  };

  // --- Glisser au doigt ---------------------------------------------------
  const beginDrag = (id: SidebarCardId, clientY: number) => {
    const fromIndex = order.indexOf(id);
    const el = cardRefs.current.get(id);
    if (fromIndex === -1 || !el) return;
    const midpoints = order.map((candidate) => {
      const node = cardRefs.current.get(candidate);
      if (!node) return 0;
      const rect = node.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    tapHaptic(10);
    setDrag({ id, fromIndex, targetIndex: fromIndex, dy: 0, height: el.getBoundingClientRect().height, midpoints, startY: clientY });
  };

  useEffect(() => {
    if (!drag) return;
    const onMove = (event: PointerEvent) => {
      event.preventDefault();
      setDrag((current) => current && {
        ...current,
        dy: event.clientY - current.startY,
        targetIndex: dragTargetIndex(event.clientY, current.midpoints),
      });
    };
    const onUp = () => {
      setDrag((current) => {
        if (current && current.targetIndex !== current.fromIndex) {
          persist({ ...saved, order: moveCard(order, current.id, current.targetIndex) });
          tapHaptic(8);
        }
        return null;
      });
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drag?.id]);

  const gripProps = (id: SidebarCardId, title: string) => ({
    "aria-label": t("cards.drag", { title }),
    onPointerDown: (event: ReactPointerEvent) => {
      event.preventDefault();
      beginDrag(id, event.clientY);
    },
    onKeyDown: (event: React.KeyboardEvent) => {
      const index = order.indexOf(id);
      if (event.key === "ArrowUp" && index > 0) {
        event.preventDefault();
        persist({ ...saved, order: moveCard(order, id, index - 1) });
      } else if (event.key === "ArrowDown" && index < order.length - 1) {
        event.preventDefault();
        persist({ ...saved, order: moveCard(order, id, index + 1) });
      }
    },
  });

  const longPress = (id: SidebarCardId) => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    return {
      onPointerDown: (event: ReactPointerEvent) => {
        const y = event.clientY;
        timer = setTimeout(() => beginDrag(id, y), 450);
      },
      onPointerUp: () => { if (timer) clearTimeout(timer); },
      onPointerLeave: () => { if (timer) clearTimeout(timer); },
      onPointerMove: () => { if (timer) clearTimeout(timer); },
    };
  };

  const cardTransform = (id: SidebarCardId, index: number): string | undefined => {
    if (!drag) return undefined;
    if (id === drag.id) return `translateY(${drag.dy}px)${reducedMotion ? "" : " scale(1.02)"}`;
    const shift = drag.height + CARD_GAP;
    if (drag.fromIndex < drag.targetIndex && index > drag.fromIndex && index <= drag.targetIndex) return `translateY(${-shift}px)`;
    if (drag.fromIndex > drag.targetIndex && index < drag.fromIndex && index >= drag.targetIndex) return `translateY(${shift}px)`;
    return undefined;
  };

  // --- Contenus -----------------------------------------------------------
  const miniSummary = (bot: Bot): string => {
    const last = [...bot.messages].reverse().find((message) => message.role === "bot" && message.text?.trim());
    const text = (last?.text ?? bot.soul ?? "").replace(/\s+/g, " ").trim();
    if (text.length <= 110) return text;
    const cut = text.slice(0, 110);
    const word = cut.lastIndexOf(" ");
    return `${word > 50 ? cut.slice(0, word) : cut}…`;
  };

  const agentCard = (bot: Bot): { title: string; body: ReactNode; detail: ReactNode } => {
    const isWaiting = waiting.includes(bot);
    const approvals = approvalsByBot.get(bot.id) ?? 0;
    const cost = routineCostLabel(estimateRoutineCost(bot));
    const statusLine = isWaiting
      ? approvals > 0
        ? t(approvals === 1 ? "sidebar.liveTeam.approvalOne" : "sidebar.liveTeam.approvals", { count: approvals })
        : t("sidebar.liveTeam.needsAnswer")
      : null;
    const actions = (
      <div className="flex items-center gap-2 pt-1">
        <button type="button" data-card-ask={bot.id} aria-label={t("team.ask", { name: bot.name })}
          onClick={() => askAgent(bot)}
          className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink/[0.05] px-3 text-[13px] font-bold text-ink outline-none hover:bg-ink/[0.09] active:bg-ink/[0.12] focus-visible:ring-2 focus-visible:ring-accent/60">
          <MessageCircleQuestion size={15} aria-hidden="true" />
          {t("cards.agent.askAgent")}
        </button>
        {approvals > 0 && (
          <button type="button" data-card-examine={bot.id}
            onClick={() => { tapHaptic(6); onOpenBot(bot); }}
            className="press-scale flex h-12 flex-1 items-center justify-center rounded-full border border-[#1473cc]/40 bg-[#1F8BF3] px-3 text-[13px] font-bold text-white shadow-(--shadow-float) outline-none hover:brightness-105 active:brightness-95 focus-visible:ring-2 focus-visible:ring-accent/60">
            {t("sidebar.liveTeam.examine")}
          </button>
        )}
      </div>
    );
    return {
      title: bot.name,
      body: (
        <>
          <div className="flex items-center gap-3">
            <span className="relative shrink-0">{face(bot, isWaiting ? "alert" : "think")}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span dir="auto" className="min-w-0 truncate text-[14.5px] font-bold leading-5 text-ink">{bot.name}</span>
                <span className={cn("flex shrink-0 items-center gap-1 text-[11px] font-bold", isWaiting ? "text-warning" : "text-success")}>
                  <span aria-hidden="true" className={cn("size-[7px] rounded-full", isWaiting ? "bg-warning" : "bg-success")} />
                  {isWaiting ? t("sidebar.liveTeam.waiting") : t("sidebar.liveTeam.working")}
                </span>
              </span>
              <span className="block text-[12.5px] leading-[17px] text-ink-secondary line-clamp-2">
                {isWaiting ? statusLine : <SidebarWorkingStep bot={bot} last={bot.messages.at(-1)} />}
              </span>
            </span>
          </div>
          {miniSummary(bot) && (
            <p dir="auto" className="pt-1.5 text-[12.5px] leading-[17px] text-ink-tertiary line-clamp-2">{miniSummary(bot)}</p>
          )}
          {actions}
        </>
      ),
      detail: (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            {face(bot, isWaiting ? "alert" : "think", 56)}
            <div className="min-w-0">
              <p dir="auto" className="truncate text-[17px] font-bold text-ink">{bot.name}</p>
              <p className="text-[13px] text-ink-secondary">{isWaiting ? statusLine : <SidebarWorkingStep bot={bot} last={bot.messages.at(-1)} />}</p>
            </div>
          </div>
          {miniSummary(bot) && <p dir="auto" className="text-[13.5px] leading-5 text-ink-secondary">{miniSummary(bot)}</p>}
          {cost && (
            <span className="flex h-12 w-fit items-center gap-1.5 rounded-full bg-ink/[0.05] px-3 text-[12.5px] font-bold text-ink-secondary">
              <Coins size={14} aria-hidden="true" /> {t("cards.contexte.cost", { cost })}
            </span>
          )}
          {actions}
          <div className="flex gap-2">
            <button type="button" onClick={() => setSheet({ kind: "model", bot })}
              className="flex h-12 flex-1 items-center justify-center rounded-full bg-ink/[0.05] px-3 text-[13px] font-bold text-ink outline-none hover:bg-ink/[0.09] focus-visible:ring-2 focus-visible:ring-accent/60">
              {t("team.agent.modelAria", { name: bot.name, model: "" }).replace(/,\s*$/, "")}
            </button>
            <button type="button" onClick={() => setSheet({ kind: "memory", bot })}
              className="flex h-12 flex-1 items-center justify-center rounded-full bg-ink/[0.05] px-3 text-[13px] font-bold text-ink outline-none hover:bg-ink/[0.09] focus-visible:ring-2 focus-visible:ring-accent/60">
              {t("team.memory.title", { name: bot.name })}
            </button>
          </div>
          <div className="flex gap-2">
            <button type="button" data-card-skills={bot.id} onClick={() => { tapHaptic(6); openBotSettings(dispatch, "skills", { botId: bot.id }); }}
              className="flex h-12 flex-1 items-center justify-center rounded-full bg-ink/[0.05] px-3 text-[13px] font-bold text-ink outline-none hover:bg-ink/[0.09] focus-visible:ring-2 focus-visible:ring-accent/60">
              {t("botSettings.simple.skills")}
            </button>
            <button type="button" data-card-connections={bot.id} onClick={() => { tapHaptic(6); openBotSettings(dispatch, "overview", { botId: bot.id, page: "mcp" }); }}
              className="flex h-12 flex-1 items-center justify-center rounded-full bg-ink/[0.05] px-3 text-[13px] font-bold text-ink outline-none hover:bg-ink/[0.09] focus-visible:ring-2 focus-visible:ring-accent/60">
              {t("connectors.tab.mcp")}
            </button>
          </div>
          <button type="button" data-card-subagent={bot.id} onClick={() => { tapHaptic(6); setSubagentFor(bot); }}
            className="press-scale flex h-12 w-full items-center justify-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 text-[13px] font-bold text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
            {t("subagent.launch")}
          </button>
        </div>
      ),
    };
  };

  const contexteCard = (): { title: string; body: ReactNode; detail: ReactNode } => {
    const time = new Date(now).toLocaleTimeString(activeLocale(), { hour: "2-digit", minute: "2-digit" });
    const next = nextRoutine(routines, now);
    const nextBot = next ? bots.find((bot) => bot.id === next.routine.botId) : undefined;
    const cost = nextBot ? routineCostLabel(estimateRoutineCost(nextBot)) : null;
    const upcoming = upcomingRoutines(routines, now, 3);
    const nextLine = next ? (
      <p className="text-[12.5px] leading-[17px] text-ink-secondary">
        <span className="font-bold text-ink">{t("cards.contexte.nextTask")}</span> · <span dir="auto">{next.routine.name}</span>
        {nextBot && <> · <span dir="auto">{nextBot.name}</span></>} · {routineNextLabel(next.routine)}
      </p>
    ) : (
      <p className="text-[12.5px] text-ink-secondary">{t("cards.contexte.none")}</p>
    );
    return {
      title: t("cards.contexte.title"),
      body: (
        <>
          <p className="flex items-center gap-2 text-[20px] font-bold tabular-nums text-ink">
            <CalendarClock size={18} aria-hidden="true" className="text-ink-tertiary" /> {time}
          </p>
          {nextLine}
          {cost && (
            <span className="mt-1.5 flex h-12 w-fit items-center gap-1.5 rounded-full bg-ink/[0.05] px-3 text-[12.5px] font-bold text-ink-secondary">
              <Coins size={14} aria-hidden="true" /> {t("cards.contexte.cost", { cost })}
            </span>
          )}
        </>
      ),
      detail: (
        <div className="flex flex-col gap-3">
          <p className="text-[17px] font-bold text-ink">{t("cards.contexte.title")} · {time}</p>
          {upcoming.length === 0 && <p className="text-[13.5px] text-ink-secondary">{t("cards.contexte.none")}</p>}
          {upcoming.map((pick) => {
            const bot = bots.find((candidate) => candidate.id === pick.routine.botId);
            const pickCost = bot ? routineCostLabel(estimateRoutineCost(bot)) : null;
            return (
              <div key={pick.routine.id} className="rounded-2xl bg-ink/[0.04] px-3 py-2.5">
                <p dir="auto" className="text-[13.5px] font-bold text-ink">{pick.routine.name}</p>
                <p className="text-[12.5px] text-ink-secondary">
                  {bot && <><span dir="auto">{bot.name}</span> · </>}{routineDateTime(pick.at)}{pickCost && <> · {t("cards.contexte.cost", { cost: pickCost })}</>}
                </p>
              </div>
            );
          })}
          <button type="button" data-card-contexte-routines=""
            onClick={() => { tapHaptic(6); dispatch({ type: "showRoutines", section: "schedule" }); }}
            className="flex h-12 w-full items-center justify-center rounded-full bg-ink/[0.05] px-3 text-[13.5px] font-bold text-ink outline-none hover:bg-ink/[0.09] focus-visible:ring-2 focus-visible:ring-accent/60">
            {t("cards.contexte.openRoutines")}
          </button>
        </div>
      ),
    };
  };

  const cardContent = (id: SidebarCardId) => {
    if (isAgentCardId(id)) {
      const bot = agentBots.find((candidate) => candidate.id === agentIdOfCard(id));
      return bot ? agentCard(bot) : null;
    }
    if (id === CONTEXTE_CARD_ID) return contexteCard();
    return null;
  };

  const detailContent = detail ? cardContent(detail) : null;

  return (
    <section aria-label={t("cards.title")} data-sidebar-cards="" className="px-3 pb-1 pt-1">
      <div className="flex items-center justify-between px-1 pb-1.5">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">{t("cards.title")}</h2>
        <span className="flex items-center gap-1.5 text-[12px] font-bold text-success">
          <span aria-hidden="true" className="size-2 rounded-full bg-success" />
          {t("sidebar.liveTeam.live")}
        </span>
      </div>

      {waiting.length > 0 && (
        <p data-needs-you="" className="flex items-center gap-1.5 px-1 pb-1.5 text-[12px] font-bold text-warning">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-warning" />
          <span className="min-w-0 break-words">{t("sidebar.needsYou")} · {waiting.map((bot) => bot.name).join(", ")}</span>
        </p>
      )}

      {pendingTotal >= 2 && (
        <button type="button" data-team-approvals-banner=""
          onClick={() => { tapHaptic(6); setSheet({ kind: "approvals" }); }}
          className="mb-2 flex min-h-12 w-full items-center gap-2.5 rounded-2xl bg-warning/12 px-3 py-2 text-left outline-none hover:bg-warning/18 focus-visible:ring-2 focus-visible:ring-accent/60">
          <ShieldCheck size={17} aria-hidden="true" className="shrink-0 text-warning" />
          <span className="min-w-0 flex-1 text-[13px] font-bold text-ink">{t("team.approvals.bannerMany", { count: pendingTotal })}</span>
          <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-tertiary" />
        </button>
      )}

      <div role="list" className="flex flex-col" style={{ gap: CARD_GAP }}>
        {order.map((id, index) => {
          const content = cardContent(id);
          if (!content) return null;
          const collapsed = saved.collapsed.includes(id);
          const dragging = drag?.id === id;
          return (
            <article key={id} role="listitem" data-sidebar-card={id} data-card-dragging={dragging || undefined}
              ref={(node) => { if (node) cardRefs.current.set(id, node); else cardRefs.current.delete(id); }}
              style={{ transform: cardTransform(id, index), zIndex: dragging ? 20 : undefined, touchAction: dragging ? "none" : undefined }}
              className={cn(
                "card-sheen relative rounded-[20px] border border-hairline bg-card shadow-(--shadow-float)",
                !reducedMotion && "transition-transform duration-200 ease-[cubic-bezier(0.22,1.2,0.36,1)] motion-reduce:transition-none",
                dragging && "shadow-[0_18px_36px_rgb(0_0_0/0.22)]",
              )}>
              <div className="flex items-center" {...longPress(id)}>
                <button type="button" data-card-grip={id} {...gripProps(id, content.title)}
                  className="flex size-12 shrink-0 cursor-grab items-center justify-center rounded-full text-ink-tertiary outline-none hover:bg-ink/[0.05] active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-accent/60">
                  <GripVertical size={17} aria-hidden="true" />
                </button>
                <button type="button" data-card-open={id} aria-label={t("cards.openDetail", { title: content.title })}
                  onClick={() => { tapHaptic(6); openDetail(id); }}
                  className="flex min-h-12 min-w-0 flex-1 items-center text-left outline-none focus-visible:ring-2 focus-visible:ring-accent/60 rounded-full">
                  <span dir="auto" className="min-w-0 truncate text-[13px] font-bold uppercase tracking-[0.04em] text-ink-secondary">{content.title}</span>
                </button>
                <button type="button" data-card-collapse={id} aria-expanded={!collapsed}
                  aria-label={t(collapsed ? "cards.expand" : "cards.collapse", { title: content.title })}
                  onClick={() => { tapHaptic(6); persist({ ...saved, collapsed: toggleCollapsed(saved.collapsed, id) }); }}
                  className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-tertiary outline-none hover:bg-ink/[0.05] focus-visible:ring-2 focus-visible:ring-accent/60">
                  <ChevronDown size={17} aria-hidden="true" className={cn("transition-transform duration-200 motion-reduce:transition-none", collapsed && "-rotate-90")} />
                </button>
              </div>
              {!collapsed && <div className="px-3 pb-3">{content.body}</div>}
            </article>
          );
        })}
      </div>

      {handoffs.length > 0 && (
        <div className="pt-2">
          <h3 className="px-1 pb-1 text-[11px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">
            {chainHandoffs(handoffs).chains.length > 0 ? t("team.handoff.parcours") : t("team.handoff.title")}
          </h3>
          {chainHandoffs(handoffs).singles.map((edge) => {
            const from = bots.find((b) => b.id === edge.fromBotId);
            const to = bots.find((b) => b.id === edge.toBotId);
            if (!from || !to) return null;
            return (
              <button key={edge.id} type="button" data-handoff={edge.id}
                aria-label={t("team.handoff.line", { from: from.name, to: to.name })}
                onClick={() => { tapHaptic(6); onOpenBot(to); }}
                className="flex min-h-12 w-full items-center gap-2 rounded-2xl px-2 py-1 text-left outline-none hover:bg-ink/[0.04] focus-visible:ring-2 focus-visible:ring-accent/60">
                <span className="shrink-0">{face(from, "idle")}</span>
                <span aria-hidden="true" className="relative h-[2px] min-w-6 flex-1 rounded bg-ink/15">
                  <span className={cn("relay-dot", edge.state === "done" && "relay-dot-done")} />
                </span>
                <span className={cn("shrink-0", (edge.state === "working" || edge.state === "claimed") && "mascot-receive")}>{face(to, "idle")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-bold text-ink">{t("team.handoff.line", { from: from.name, to: to.name })}</span>
                  <span className="block truncate text-[11.5px] text-ink-tertiary">
                    {t(`team.handoff.state.${edge.state}` as Parameters<typeof t>[0])}{edge.excerpt ? ` · ${edge.excerpt}` : ""}
                  </span>
                </span>
              </button>
            );
          })}
          {chainHandoffs(handoffs).chains.map((chain) => (
            <div key={chain[0].id} data-handoff-parcours={chain[0].id} className="px-1 pb-1">
              {chain.map((edge, index) => {
                const from = bots.find((b) => b.id === edge.fromBotId);
                const to = bots.find((b) => b.id === edge.toBotId);
                if (!from || !to) return null;
                return (
                  <button key={edge.id} type="button" data-handoff={edge.id}
                    aria-label={t("team.handoff.line", { from: from.name, to: to.name })}
                    onClick={() => { tapHaptic(6); onOpenBot(to); }}
                    className="flex min-h-12 w-full items-center gap-2 rounded-2xl px-2 py-1 text-left outline-none hover:bg-ink/[0.04] focus-visible:ring-2 focus-visible:ring-accent/60">
                    {index === 0 && <span className="shrink-0">{face(from, "idle")}</span>}
                    <span aria-hidden="true" className="relative h-[2px] min-w-6 flex-1 rounded bg-ink/15">
                      <span className={cn("relay-dot", edge.state === "done" && "relay-dot-done")} />
                    </span>
                    <span className={cn("shrink-0", (edge.state === "working" || edge.state === "claimed") && "mascot-receive")}>{face(to, "idle")}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-bold text-ink">{t("team.handoff.line", { from: from.name, to: to.name })}</span>
                      <span className="block truncate text-[11.5px] text-ink-tertiary">{t(`team.handoff.state.${edge.state}` as Parameters<typeof t>[0])}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {resting.length > 0 && (
        <div className="flex items-center gap-2 px-1 pt-2">
          <span className="shrink-0 whitespace-nowrap text-[11.5px] font-bold text-ink-tertiary">{t("sidebar.liveTeam.restingCount", { count: resting.length })}</span>
          <span className="flex min-w-0 flex-1 gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {resting.slice(0, 6).map((bot) => (
              <button key={bot.id} type="button" data-card-resting={bot.id} aria-label={bot.name}
                onClick={() => { tapHaptic(6); onOpenBot(bot); }}
                className="flex size-12 shrink-0 items-center justify-center rounded-full outline-none hover:bg-ink/[0.05] focus-visible:ring-2 focus-visible:ring-accent/60">
                {face(bot, "idle", 26)}
              </button>
            ))}
          </span>
        </div>
      )}

      {detail && detailContent && (
        <div className="fixed inset-0 z-40 flex items-end" role="dialog" aria-modal="true" aria-label={detailContent.title}>
          <button type="button" aria-label={t("cards.collapse", { title: detailContent.title })} className="absolute inset-0 bg-black/40" onClick={() => setDetail(null)} />
          <div data-card-detail={detail}
            style={detailFrom && !reducedMotion ? {
              transformOrigin: "50% 0%",
              transform: detailIn ? "translateY(0) scale(1)" : `translateY(${Math.max(0, detailFrom.top - window.innerHeight * 0.2)}px) scale(${Math.min(1, Math.max(0.55, detailFrom.height / (window.innerHeight * 0.8)))})`,
              opacity: detailIn ? 1 : 0.6,
              transition: "transform 340ms cubic-bezier(0.22,1.15,0.36,1), opacity 220ms ease-out",
            } : undefined}
            className="ui-modal animate-sheet-in motion-reduce:animate-none relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl rounded-b-none border-b-0 pb-[env(safe-area-inset-bottom)]">
            <div aria-hidden="true" className="flex justify-center pb-1 pt-2.5"><span className="h-1 w-10 rounded-full bg-ink/20" /></div>
            <div className="flex items-center justify-between px-4 pb-1">
              <h3 dir="auto" className="min-w-0 truncate text-[15px] font-bold text-ink">{detailContent.title}</h3>
              <button type="button" data-card-detail-close="" aria-label={t("cards.collapse", { title: detailContent.title })}
                onClick={() => setDetail(null)}
                className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-accent/60">
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-1">{detailContent.detail}</div>
          </div>
        </div>
      )}

      {sheet?.kind === "model" && <ModelSheet bot={sheet.bot} onClose={() => setSheet(null)} />}
      {sheet?.kind === "memory" && <MemorySheet bot={sheet.bot} onClose={() => setSheet(null)} />}
      {sheet?.kind === "approvals" && <ApprovalGroupsSheet bots={bots} onClose={() => setSheet(null)} onOpenBot={(bot) => { setSheet(null); onOpenBot(bot); }} />}
      {subagentFor && (
        <SubagentLaunchSheet bots={bots} initialParentId={subagentFor.id} onClose={() => setSubagentFor(null)}
          restore={(() => { const current = bots.find((bot) => bot.id === selectedId) ?? bots[0]; return current ? { bot: current, threadId: current.threadId, threadsShown: showThreads } : null; })()} />
      )}
    </section>
  );
}
