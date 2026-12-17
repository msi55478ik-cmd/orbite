import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, Brain, ChevronRight, Coins, Cpu, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { setPointedContext } from "@/lib/pointed-ask";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { MessageCircleQuestion } from "lucide-react";
import { t } from "@/lib/i18n";
import { isPlaceId } from "@/lib/place-chat";
import type { AppState, Bot } from "@/state/store";
import { BotAvatar } from "./Avatar";
import { MascotAnime, mascotForBot } from "./mascot-anime";
import { sidebarBotStatus } from "./SidebarBotActivity";
import { SidebarWorkingStep } from "./SidebarWorkingStep";
import { collectTeamApprovals } from "./TeamApprovals";
import { chainHandoffs, collectHandoffs, type TeamHandoff } from "@/lib/team-handoffs";
import { collectAgentNotifications } from "@/lib/agent-notifications";
import { estimateRoutineCost, routineCostLabel } from "@/lib/routine-cost";
import { modelName } from "@/lib/simple-model-menu";
import { useStoreSelector } from "@/state/store-select";
import { ApprovalGroupsSheet, MemorySheet, ModelSheet, NotificationsSheet } from "./team/TeamSheets";

/** Carte « Ton équipe maintenant » du tiroir téléphone (formule sidebar R7) :
 * seuls les agents qui demandent l'œil sont dépliés — au travail avec leur
 * étape en cours, en attente avec l'action Examiner — les agents au repos
 * tiennent en une rangée. Aucun compteur sans libellé, aucun pourcentage. */
export function SidebarLiveTeam({ bots, pendingQueued, onOpenBot }: {
  bots: Bot[];
  pendingQueued: AppState["pendingQueued"];
  onOpenBot: (bot: Bot) => void;
}) {
  const [restingOpen, setRestingOpen] = useState(false);
  const [sheet, setSheet] = useState<{ kind: "model" | "memory"; bot: Bot } | { kind: "approvals" } | null>(null);
  const instances = useStoreSelector((s) => s.instances);
  const handoffs = useMemo(() => collectHandoffs(bots, 3), [bots]);
  const pendingTotal = useMemo(() => collectTeamApprovals(bots).pending.length, [bots]);
  const [teamListRef] = useAutoAnimate<HTMLDivElement>({ duration: 220 });
  const cardRef = useRef<HTMLElement | null>(null);
  // Entrée en ressort Motion (mini) : la carte monte depuis son ancre, jamais de rien.
  useEffect(() => {
    const el = cardRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let stop = () => {};
    // Motion (mini) en import paresseux : le ressort ne charge qu'avec le tiroir.
    void import("motion/mini").then(({ animate }) => {
      const controls = animate(el, { opacity: [0, 1], transform: ["translateY(10px) scale(0.985)", "translateY(0px) scale(1)"] }, { type: "spring", stiffness: 420, damping: 32 });
      stop = () => controls.stop();
    }).catch(() => {});
    return () => stop();
  }, []);
  const { working, waiting, resting, approvalsByBot } = useMemo(() => {
    const visible = bots.filter((bot) => !bot.hidden && !isPlaceId(bot.id));
    const working: Bot[] = [];
    const waiting: Bot[] = [];
    const resting: Bot[] = [];
    for (const bot of visible) {
      const status = sidebarBotStatus(bot, pendingQueued, bot.messages);
      if (status.waiting) waiting.push(bot);
      else if (status.working) working.push(bot);
      else resting.push(bot);
    }
    const approvalsByBot = new Map<string, number>();
    for (const item of collectTeamApprovals(visible).pending) {
      approvalsByBot.set(item.bot.id, (approvalsByBot.get(item.bot.id) ?? 0) + 1);
    }
    return { working, waiting, resting, approvalsByBot };
  }, [bots, pendingQueued]);

  if (!working.length && !waiting.length) return null;

  const face = (bot: Bot, state: "think" | "idle" | "alert") => {
    const mascot = !bot.avatarUrl ? mascotForBot(bot) : null;
    return mascot
      ? <MascotAnime mascot={mascot} state={state} size={38} />
      : <BotAvatar bot={bot} size={38} />;
  };

  const modelOf = (bot: Bot) => modelName(
    instances.find((instance) => instance.instanceId === bot.modelSelection.instanceId),
    bot.modelSelection.model, bot.modelSelection.variant,
  );
  const soulSummary = (bot: Bot) => {
    const text = (bot.soul ?? "").replace(/\s+/g, " ").trim();
    if (text.length <= 90) return text;
    const cut = text.slice(0, 90);
    const word = cut.lastIndexOf(" ");
    return `${word > 40 ? cut.slice(0, word) : cut}…`;
  };

  const agentMeta = (bot: Bot) => (
    <div className="flex flex-col gap-1.5 pb-1.5 pl-[50px] pr-1">
      <div className="flex items-center gap-1.5">
        <button type="button" data-team-model={bot.id} aria-label={t("team.agent.modelAria", { name: bot.name, model: modelOf(bot) })}
          onClick={() => { tapHaptic(6); setSheet({ kind: "model", bot }); }}
          className="flex h-12 min-w-[128px] flex-1 items-center gap-1.5 rounded-full bg-ink/[0.05] px-3 text-[12px] font-bold text-ink-secondary outline-none hover:bg-ink/[0.09] focus-visible:ring-2 focus-visible:ring-accent/60">
          <Cpu size={13} aria-hidden="true" className="shrink-0" />
          <span className="truncate tabular-nums">{modelOf(bot)}</span>
        </button>
        <button type="button" data-team-memory={bot.id} aria-label={t("team.memory.title", { name: bot.name })}
          onClick={() => { tapHaptic(6); setSheet({ kind: "memory", bot }); }}
          className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-accent/60">
          <Brain size={17} aria-hidden="true" />
        </button>
      </div>
      {(routineCostLabel(estimateRoutineCost(bot)) || soulSummary(bot)) && (
        <div className="flex items-center gap-1.5">
          {routineCostLabel(estimateRoutineCost(bot)) && (
            <span data-team-cost={bot.id} aria-label={t("team.cost.agentAria", { name: bot.name, cost: routineCostLabel(estimateRoutineCost(bot))! })}
              className="flex h-12 shrink-0 items-center gap-1.5 rounded-full bg-ink/[0.05] px-3 text-[12px] font-bold text-ink-secondary">
              <Coins size={13} aria-hidden="true" className="shrink-0" />
              <span className="tabular-nums">{routineCostLabel(estimateRoutineCost(bot))}</span>
            </span>
          )}
          {soulSummary(bot) && (
            <span aria-label={t("team.agent.soulAria", { name: bot.name })} className="min-w-0 flex-1 truncate text-[12px] text-ink-tertiary">
              {soulSummary(bot)}
            </span>
          )}
        </div>
      )}
    </div>
  );

  return (
    <section ref={cardRef} aria-label={t("sidebar.liveTeam.title")} data-sidebar-live-team="" className="px-3 pb-1 pt-1">
      <div className="flex items-center justify-between px-1 pb-1.5">
        <h2 className="text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">{t("sidebar.liveTeam.title")}</h2>
        <span className="flex items-center gap-1.5 text-[12px] font-bold text-success">
          <span aria-hidden="true" className="size-2 rounded-full bg-success" />
          {t("sidebar.liveTeam.live")}
        </span>
      </div>
      <div ref={teamListRef} className="card-sheen rounded-[20px] border border-hairline bg-card p-2 shadow-(--shadow-float)">
        {pendingTotal >= 2 && (
          <button type="button" data-team-approvals-banner=""
            onClick={() => { tapHaptic(6); setSheet({ kind: "approvals" }); }}
            className="mb-1 flex min-h-12 w-full items-center gap-2.5 rounded-2xl bg-warning/12 px-3 py-2 text-left outline-none hover:bg-warning/18 focus-visible:ring-2 focus-visible:ring-accent/60">
            <ShieldCheck size={17} aria-hidden="true" className="shrink-0 text-warning" />
            <span className="min-w-0 flex-1 text-[13px] font-bold text-ink">
              {t(pendingTotal === 1 ? "team.approvals.bannerOne" : "team.approvals.bannerMany", { count: pendingTotal })}
            </span>
            <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-tertiary" />
          </button>
        )}
        {working.map((bot) => (
          <div key={bot.id}>
          <div className="flex items-center">
          <button type="button" data-sidebar-live-working={bot.id}
            onClick={() => { tapHaptic(6); onOpenBot(bot); }}
            className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-1.5 text-left outline-none hover:bg-ink/[0.04] active:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-accent/60">
            <span className="relative shrink-0">{face(bot, "think")}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span dir="auto" className="min-w-0 truncate text-[14.5px] font-bold leading-5 text-ink">{bot.name}</span>
                <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold text-success">
                  <span aria-hidden="true" className="size-[7px] rounded-full bg-success" />
                  {t("sidebar.liveTeam.working")}
                </span>
              </span>
              <span className="block text-[12.5px] leading-[17px] text-ink-secondary line-clamp-3">
                <SidebarWorkingStep bot={bot} last={bot.messages.at(-1)} />
              </span>
            </span>
          </button>
          <button type="button" data-team-ask={bot.id} aria-label={t("team.ask", { name: bot.name })}
            onClick={() => { tapHaptic(6); setPointedContext(bot.threadId, { kind: "team-row", botId: bot.id, status: t("sidebar.liveTeam.working") }); onOpenBot(bot); }}
            className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] active:bg-ink/[0.1] focus-visible:ring-2 focus-visible:ring-accent/60">
            <MessageCircleQuestion size={18} aria-hidden="true" />
          </button>
          </div>
          {agentMeta(bot)}
          </div>
        ))}
        {waiting.map((bot) => {
          const approvals = approvalsByBot.get(bot.id) ?? 0;
          return (
            <div key={bot.id}>
            <div data-sidebar-live-waiting={bot.id} className="flex flex-col gap-2 px-2 py-1.5">
              <div className="flex min-h-12 items-center gap-3">
                <span className="relative shrink-0">{face(bot, "alert")}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span dir="auto" className="min-w-0 truncate text-[14.5px] font-bold leading-5 text-ink">{bot.name}</span>
                    <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold text-warning">
                      <span aria-hidden="true" className="size-[7px] rounded-full bg-warning" />
                      {t("sidebar.liveTeam.waiting")}
                    </span>
                  </span>
                  <span className="block text-[12.5px] leading-[17px] text-ink-secondary">
                    {approvals > 0
                      ? t(approvals === 1 ? "sidebar.liveTeam.approvalOne" : "sidebar.liveTeam.approvals", { count: approvals })
                      : t("sidebar.liveTeam.needsAnswer")}
                  </span>
                </span>
                <button type="button" data-team-ask={bot.id} aria-label={t("team.ask", { name: bot.name })}
                  onClick={() => { tapHaptic(6); setPointedContext(bot.threadId, { kind: "team-row", botId: bot.id, status: t("sidebar.liveTeam.waiting") }); onOpenBot(bot); }}
                  className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] active:bg-ink/[0.1] focus-visible:ring-2 focus-visible:ring-accent/60">
                  <MessageCircleQuestion size={18} aria-hidden="true" />
                </button>
              </div>
              <button type="button" data-tiptour-id="examiner" data-sidebar-live-examine={bot.id}
                onClick={() => { tapHaptic(6); onOpenBot(bot); }}
                className="press-scale flex h-12 w-full items-center justify-center rounded-[14px] border border-[#1473cc]/40 bg-[#1F8BF3] shadow-(--shadow-float) px-4 text-[14px] font-bold text-white outline-none hover:brightness-105 active:brightness-95 focus-visible:ring-2 focus-visible:ring-accent/60">
                {t("sidebar.liveTeam.examine")}
              </button>
            </div>
            {agentMeta(bot)}
            </div>
          );
        })}
        {handoffs.length > 0 && (
          <>
            <div aria-hidden="true" className="mx-2 my-1.5 h-px bg-hairline" />
            <h3 className="px-2 pb-1 text-[11px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">
              {chainHandoffs(handoffs).chains.length > 0 ? t("team.handoff.parcours") : t("team.handoff.title")}
            </h3>
            {chainHandoffs(handoffs).chains.map((chain) => (
              <div key={chain[0].id} data-handoff-parcours={chain[0].id} className="px-2 pb-1">
                {chain.map((edge, index) => {
                  const from = bots.find((b) => b.id === edge.fromBotId);
                  const to = bots.find((b) => b.id === edge.toBotId);
                  if (!from || !to) return null;
                  return (
                    <div key={edge.id}>
                      {index === 0 && <ParcoursNode bot={from} face={face} />}
                      <ParcoursEdge edge={edge} onOpen={() => { tapHaptic(6); onOpenBot(to); }} />
                      <ParcoursNode bot={to} face={face} receive={edge.state === "working" || edge.state === "claimed"} />
                    </div>
                  );
                })}
              </div>
            ))}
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
                      {t(`team.handoff.state.${edge.state}` as Parameters<typeof t>[0])}
                      {edge.excerpt ? ` · ${edge.excerpt}` : ""}
                    </span>
                  </span>
                </button>
              );
            })}
          </>
        )}
        {resting.length > 0 && (
          <>
            <div aria-hidden="true" className="mx-2 my-1.5 h-px bg-hairline" />
            <button type="button" data-sidebar-live-resting="" aria-expanded={restingOpen}
              onClick={() => { tapHaptic(4); setRestingOpen((open) => !open); }}
              className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-2 py-1 text-left outline-none hover:bg-ink/[0.04] active:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-accent/60">
              <span className="flex shrink-0 -space-x-2">
                {resting.slice(0, 5).map((bot) => (
                  <span key={bot.id} className="rounded-full ring-2 ring-card">
                    {!bot.avatarUrl && mascotForBot(bot)
                      ? <MascotAnime mascot={mascotForBot(bot)!} state="sleep" size={28} />
                      : <BotAvatar bot={bot} size={28} />}
                  </span>
                ))}
              </span>
              <span className="min-w-0 flex-1 text-[12.5px] font-medium leading-[17px] text-ink-secondary line-clamp-3">
                {t("sidebar.liveTeam.restingCount", { count: resting.length })}
                {" · "}
                {resting.map((bot) => bot.name).join(", ")}
              </span>
              <ChevronRight size={16} aria-hidden="true" className={cn("shrink-0 text-ink-tertiary transition-transform motion-reduce:transition-none", restingOpen && "rotate-90")} />
            </button>
            {restingOpen && resting.map((bot) => (
              <button key={bot.id} type="button" data-sidebar-live-resting-bot={bot.id}
                onClick={() => { tapHaptic(6); onOpenBot(bot); }}
                className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-2 py-1 text-left outline-none hover:bg-ink/[0.04] active:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-accent/60">
                <span className="shrink-0">{face(bot, "idle")}</span>
                <span dir="auto" className="min-w-0 flex-1 truncate text-[14px] font-semibold leading-5 text-ink">{bot.name}</span>
                <span className="shrink-0 text-[12px] font-medium text-ink-tertiary">{t("sidebar.liveTeam.resting")}</span>
              </button>
            ))}
          </>
        )}
        <div className="flex items-center gap-1.5 px-2 pb-1 pt-2 text-[11.5px] font-medium text-ink-tertiary">
          <ShieldCheck size={13} aria-hidden="true" className="shrink-0 text-success" />
          {t("team.local.badge")} · {t("team.local.note")}
        </div>
      </div>
      {sheet?.kind === "model" && <ModelSheet bot={sheet.bot} onClose={() => setSheet(null)} />}
      {sheet?.kind === "memory" && <MemorySheet bot={sheet.bot} onClose={() => setSheet(null)} />}
      {sheet?.kind === "approvals" && <ApprovalGroupsSheet bots={bots} onClose={() => setSheet(null)} onOpenBot={onOpenBot} />}
    </section>
  );
}

function ParcoursNode({ bot, face, receive = false }: { bot: Bot; face: (bot: Bot, state: "think" | "idle" | "alert") => React.ReactNode; receive?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 py-0.5">
      <span className={cn("shrink-0", receive && "mascot-receive")}>{face(bot, "idle")}</span>
      <span dir="auto" className="min-w-0 truncate text-[13.5px] font-bold text-ink">{bot.name}</span>
      {bot.title?.trim() && <span className="shrink-0 truncate text-[11.5px] font-medium text-ink-tertiary">{bot.title.trim()}</span>}
    </div>
  );
}

function ParcoursEdge({ edge, onOpen }: { edge: TeamHandoff; onOpen: () => void }) {
  return (
    <button type="button" data-handoff={edge.id} onClick={onOpen}
      className="ml-[18px] flex min-h-12 items-stretch gap-3 rounded-xl px-2 py-1 text-left outline-none hover:bg-ink/[0.04] focus-visible:ring-2 focus-visible:ring-accent/60">
      <span aria-hidden="true" className="relative w-[2px] shrink-0 rounded bg-ink/15">
        <span className={cn("relay-dot-vertical", edge.state === "done" && "relay-dot-done")} />
      </span>
      <span className="min-w-0 flex-1 py-1">
        <span className="block truncate text-[12px] font-bold text-ink-secondary">
          {t(`team.handoff.state.${edge.state}` as Parameters<typeof t>[0])}
          {edge.waitingOn ? ` · ${t("team.handoff.waitingOn", { name: edge.waitingOn })}` : ""}
        </span>
        {edge.excerpt && <span className="block truncate text-[11.5px] text-ink-tertiary">{edge.excerpt}</span>}
      </span>
    </button>
  );
}

/** Rangée notifications du tiroir : le centre de notifications des agents, en un geste. */
export function SidebarNotifications({ bots, onOpenBot }: { bots: Bot[]; onOpenBot: (bot: Bot) => void }) {
  const [open, setOpen] = useState(false);
  const [approvalsOpen, setApprovalsOpen] = useState(false);
  const notifications = useMemo(() => collectAgentNotifications(bots), [bots]);
  if (notifications.length === 0) return null;
  return (
    <>
      <div className="px-3 pb-1 pt-1">
        <button type="button" data-sidebar-notifications=""
          aria-label={t("team.notify.bell", { count: notifications.length })}
          onClick={() => { tapHaptic(6); setOpen(true); }}
          className="flex min-h-12 w-full items-center gap-3 rounded-[20px] border border-hairline bg-card px-3 py-2 text-left shadow-(--shadow-float) outline-none hover:bg-ink/[0.03] focus-visible:ring-2 focus-visible:ring-accent/60">
          <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-ink/[0.05] text-ink-secondary">
            <Bell size={17} aria-hidden="true" />
            <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-4 text-white">{notifications.length}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-bold text-ink">{t("team.notify.title")}</span>
            <span className="block truncate text-[12px] text-ink-tertiary">
              {t(notifications.length === 1 ? "team.notify.rowOne" : "team.notify.rowMany", { count: notifications.length })}
            </span>
          </span>
          <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-tertiary" />
        </button>
      </div>
      {open && <NotificationsSheet bots={bots} onClose={() => setOpen(false)} onOpenBot={onOpenBot} onOpenApprovals={() => { setOpen(false); setApprovalsOpen(true); }} />}
      {approvalsOpen && <ApprovalGroupsSheet bots={bots} onClose={() => setApprovalsOpen(false)} onOpenBot={onOpenBot} />}
    </>
  );
}
