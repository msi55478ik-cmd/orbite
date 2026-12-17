import { useMemo, useState } from "react";
import { useStoreSelector } from "@/state/store-select";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { hiddenFromSidebar } from "@/lib/default-bot";
import { t } from "@/lib/i18n";
import { isPlaceId } from "@/lib/place-chat";
import { threadRowCloser } from "@/lib/room-thread-close";
import { localizedTaskTitle } from "@/lib/task-title";
import { formatRecency } from "@/lib/clock-time";
import { MascotAnime, MASCOTS, mascotForBot } from "./mascot-anime";
import { MAIN_THREAD_TITLE } from "../../shared/wire";
import type { AppState, Bot, Group } from "@/state/store";
import type { ThreadTarget } from "@/state/thread-navigation";
import { readAheadIntent } from "@/state/use-thread-prefetch";
import { attentionRowStatus, roomThreadActivity } from "./SidebarBotActivity";
import { rowSelectedSurface } from "./SidebarRowMarkers";
import { threadStatus } from "./inbox/thread-filter";
import { isArchived, threadRecency } from "./SidebarThreadRow";

const ROW_CLASS = "flex min-h-8 w-full items-center gap-1.5 rounded-md px-2 text-start leading-[18px] hover:bg-ink/[0.06] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus max-md:min-h-12";

export function SidebarRecentConversations({ bots, groups, routineRuns, viewerEmail, welcoming, selectedId, onOpen }: {
  bots: Bot[];
  groups: Group[];
  routineRuns: AppState["routineRuns"];
  viewerEmail: string | null | undefined;
  welcoming: string | null;
  selectedId: string | null;
  onOpen: (target: ThreadTarget) => void;
}) {
  const openRoomThread = useStoreSelector((state) => state.forkPanel?.kind === "group" && state.forkPanel.ownerId === selectedId ? state.forkPanel.threadId : null);
  const queued = useStoreSelector((state) => state.pendingQueued);
  const [expanded, setExpanded] = useState(true);
  const entries = useMemo(() => {
    const runThreads = new Set(routineRuns?.map((run) => run.threadId));
    const botEntries = bots.filter((bot) => !bot.hidden && !isPlaceId(bot.id) && bot.id !== welcoming && !hiddenFromSidebar(bot, viewerEmail))
      .flatMap((owner) => (owner.tasks ?? [{ threadId: owner.threadId, title: owner.title, createdAt: 0, updatedAt: owner.messages.at(-1)?.at,
        busy: owner.busy, activity: owner.activity, waitingForTeammates: owner.waitingForTeammates }])
        .filter((task) => !task.routineRunId).map((task) => ({ owner, task })));
    const roomEntries = groups.flatMap((owner) => (owner.tasks ?? [{ threadId: owner.threadId, title: owner.name, createdAt: owner.createdAt, updatedAt: owner.messages.at(-1)?.at }])
      .map((task) => ({ owner, task: { ...task, ...roomThreadActivity(owner, task, bots), closedBy: threadRowCloser(task) } })));
    return [...botEntries, ...roomEntries]
      .filter(({ task }) => !isArchived(task) && !runThreads.has(task.threadId))
      .map((entry) => ({ ...entry, at: entry.task.lastThreadOrderAt ?? threadRecency(entry.task) }))
      .sort((a, b) => b.at - a.at)
      .slice(0, 6);
  }, [bots, groups, routineRuns, viewerEmail, welcoming]);
  const label = t("sidebar.section.recentConversations");
  if (!entries.length) {
    return <section aria-label={label} data-sidebar-recent="" className="mb-1 px-2 py-3">
      <div className="flex items-center gap-3">
        <MascotAnime mascot="jules" size={40} state="idle" />
        <p className="min-w-0 flex-1 text-[13px] leading-[18px] text-ink-secondary">{t("task.empty")}</p>
      </div>
    </section>;
  }
  const toTreatCount = entries.filter(({ task }) => threadStatus({ ...task, queued: Boolean(queued[task.threadId]?.length) }) !== "finished" || Boolean((task as { unread?: boolean }).unread)).length;
  return <section aria-label={label} data-sidebar-recent="" className="mb-1">
    <button type="button" aria-expanded={expanded} onClick={() => setExpanded((open) => !open)}
      className={cn(ROW_CLASS, "text-[13px] text-ink-secondary hover:text-ink")}>
      <ChevronRight size={12} aria-hidden="true" className={cn("shrink-0 transition-transform motion-reduce:transition-none", expanded && "rotate-90")} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {toTreatCount > 0 && <span key={toTreatCount} className="animate-badge-pop shrink-0 rounded-full bg-ink px-2 text-[11px] font-medium leading-5 text-app tabular-nums motion-reduce:animate-none">{t(toTreatCount === 1 ? "sidebar.recent.toTreatOne" : "sidebar.recent.toTreat", { count: toTreatCount })}</span>}
    </button>
    {expanded && entries.map(({ owner, task, at }, entryIndex) => {
      const current = selectedId === owner.id && task.threadId === (openRoomThread ?? owner.threadId);
      const title = task.title ? localizedTaskTitle(task.title) : t("task.untitledChat");
      const isMain = task.title === MAIN_THREAD_TITLE;
      // Les titres stockés sont tronqués avec « … », parfois en plein mot : on coupe au
      // dernier mot entier, le fondu de la 3e ligne dit la suite (R9).
      const wasCut = /\s*(…|\.\.\.)$/.test(title);
      const cleanTitle = wasCut ? title.replace(/\s*(…|\.\.\.)$/, "").replace(/\s+\S{1,3}$/, "").replace(/\s*:\s*$/, "") : title;
      const displayTitle = isMain ? `${cleanTitle} — ${owner.name}` : cleanTitle;
      const live = { ...task, queued: Boolean(queued[task.threadId]?.length) };
      const status = threadStatus(live);
      const { Icon, colorClass, label } = status === "finished"
        ? { Icon: CheckCircle2, colorClass: "text-ink-tertiary", label: t("inbox.filter.finished") }
        : attentionRowStatus(live);
      const unread = Boolean((task as { unread?: boolean }).unread);
      const needs = status !== "finished" || unread;
      const ownerMascot = "name" in owner ? mascotForBot(owner) : null;
      return <button key={`${owner.id}:${task.threadId}`} type="button" data-sidebar-recent-thread={task.threadId} data-sidebar-recent-status={status}
        style={{ animationDelay: `${Math.min(entryIndex, 8) * 40}ms` }}
        aria-current={current ? "page" : undefined} title={`${displayTitle} · ${label}`}
        onClick={() => onOpen({ botId: owner.id, threadId: task.threadId })} {...readAheadIntent(owner.id, task.threadId)}
        className={cn(ROW_CLASS, "relative flex-col items-stretch gap-0.5 ps-6 py-2 text-[13px] text-ink", current && rowSelectedSurface)}>
        {current && ownerMascot && <span aria-hidden="true" className="absolute bottom-2.5 start-0 top-2.5 w-[3.5px] rounded-full" style={{ background: MASCOTS[ownerMascot].color }} />}
        <span className="flex min-w-0 items-center gap-1.5">
          <Icon size={12} aria-hidden="true" className={cn("shrink-0", colorClass)} />
          <span dir="auto" className={cn("min-w-0 flex-1 line-clamp-3", needs && "font-semibold text-ink")}>{displayTitle}</span>
          {unread && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-ink" />}
        </span>
        <span className="flex min-w-0 items-baseline gap-1.5 text-[12px] leading-4 text-ink-secondary">
          <span dir="auto" className="min-w-0 truncate">{owner.name}</span>
          <span aria-hidden="true">·</span>
          <span className="min-w-0 truncate">{label}</span>
        </span>
        <span className="text-[12px] leading-4 text-ink-tertiary tabular-nums">{formatRecency(at)}</span>
      </button>;
    })}
  </section>;
}
