import { isPlaceId } from "@/lib/place-chat";
import { lastNonReceipt } from "@/lib/receipts";
import { formatRecency } from "@/lib/clock-time";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronDown, Plus, Users, X } from "lucide-react";
import { openBot, visibleMessages, type Bot } from "@/state/store";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { rankByName } from "@/lib/palette-rank";
import { imeComposing } from "@/lib/send-key";
import { useShowThreads } from "@/lib/thread-preferences";
import { usePopoverDismiss } from "@/hooks/use-popover-dismiss";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { useSheetDrag } from "@/lib/sheet-drag";
import { BotAvatar, MausAvatar } from "./Avatar";
import { sidebarBotStatus } from "./SidebarBotActivity";

const MIN_BESIDE_WIDTH = 320;
const PANEL_WIDTH = 360;

const GAP = 8;
export const FLOATING_TOP = 56;
const MAX_HEIGHT = 480;

export function newChatPanelPlacement(
  sidebar: { left: number; right: number } | null,
  viewportWidth: number,
  rtl = false,
): { left: number; width: number; floating: boolean } {
  const sheet = { left: 0, width: viewportWidth, floating: false };
  if (!sidebar) return sheet;
  const room = rtl ? sidebar.left : viewportWidth - sidebar.right;
  if (room < MIN_BESIDE_WIDTH) return sheet;
  const width = Math.min(PANEL_WIDTH, room - 2 * GAP);
  return { left: rtl ? sidebar.left - GAP - width : sidebar.right + GAP, width, floating: true };
}

export function newChatPanelMaxHeight(viewportHeight: number): number {
  return Math.max(160, Math.min(MAX_HEIGHT, viewportHeight - FLOATING_TOP - 2 * GAP));
}

export function newChatSubtext(bot: Pick<Bot, "title" | "description">): string {
  return bot.title?.trim() || bot.description?.trim().split("\n")[0]?.trim() || "";
}

export function SidebarNewChatPanel({
  anchor,
  onClose,
  onNewBot,
  onNewGroup,
  style,
}: {
  anchor: HTMLElement | null;
  onClose: () => void;
  /** Absent for someone who can't make a bot here. */
  onNewBot?: () => void;
  onNewGroup: () => void;
  style?: CSSProperties;
}) {
  const storeBots = useStoreSelector((state) => state.bots);
  const dispatch = useStoreDispatch();
  const showThreads = useShowThreads();
  const [query, setQuery] = useState("");
  // No pre-selection: the panel opens with nothing highlighted; the user chooses first.
  const [cursor, setCursor] = useState(-1);
  const [place, setPlace] = useState(() => newChatPanelPlacement(null, typeof window === "undefined" ? 0 : window.innerWidth));
  const [maxHeight, setMaxHeight] = useState(() => newChatPanelMaxHeight(typeof window === "undefined" ? 0 : window.innerHeight));
  const rootRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [moreBelow, setMoreBelow] = useState(0);

  usePopoverDismiss(true, rootRef, onClose);
  const sheetDrag = useSheetDrag(onClose);

  useLayoutEffect(() => {
    const measure = () => setPlace(newChatPanelPlacement(
      anchor ? anchor.getBoundingClientRect() : null,
      window.innerWidth,
      anchor ? getComputedStyle(anchor).direction === "rtl" : false,
    ));
    const measureAll = () => { measure(); setMaxHeight(newChatPanelMaxHeight(window.innerHeight)); };
    measureAll();
    window.addEventListener("resize", measureAll);
    const observer = anchor && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (anchor) observer?.observe(anchor);
    return () => {
      window.removeEventListener("resize", measureAll);
      observer?.disconnect();
    };
  }, [anchor]);

  useLayoutEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  const ranked = rankByName(storeBots.filter((bot) => !bot.hidden && !isPlaceId(bot.id)), query);
  // No search: the most recent conversation first; a bot with no message falls back to its main
  // thread's creation, so the time column has no hole in the middle or at the end. A search keeps
  // its name ranking.
  const lastAtOf = (bot: Bot) => lastNonReceipt(visibleMessages(bot))?.at ?? bot.tasks?.find((task) => task.threadId === (bot.mainThreadId ?? bot.threadId))?.createdAt ?? null;
  const statusOf = (bot: Bot) => {
    const status = sidebarBotStatus(bot, {}, bot.messages);
    return status.waiting ? "needs" as const : status.working ? "working" as const : status.teammateWait ? "teammate" as const : "idle" as const;
  };
  const statusRank = { needs: 0, working: 1, teammate: 2, idle: 3 } as const;
  const pinRank = (bot: Bot) => bot.defaultBot ? 0 : bot.chiefOfStaff ? 1 : 2;
  const bots = query.trim() ? ranked : [...ranked].sort((a, b) => pinRank(a) - pinRank(b) || statusRank[statusOf(a)] - statusRank[statusOf(b)] || (lastAtOf(b) ?? -1) - (lastAtOf(a) ?? -1) || a.name.localeCompare(b.name));
  const actions = [
    ...(onNewBot ? [{ key: "bot", icon: <Plus size={20} />, label: t("sidebar.newChat.createBot"), run: onNewBot }] : []),
    { key: "group", icon: <Users size={20} />, label: t("sidebar.newChat.createGroup"), run: onNewGroup },
  ];
  const count = bots.length + actions.length;
  // A search with no matching bot selects nothing: Enter must not fall through to a create action.
  const selected = cursor < 0 || (query.trim() !== "" && bots.length === 0) ? -1 : Math.min(cursor, count - 1);
  const rowLabel = showThreads ? t("sidebar.newChat.start") : t("sidebar.newChat.open");

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const measure = () => {
      const bottom = el.getBoundingClientRect().bottom;
      // Only rows that start below the fold count: a half-visible row is visible, not hidden.
      const hidden = [...el.querySelectorAll('[role="listitem"]')]
        .filter((item) => item.getBoundingClientRect().top >= bottom - 4).length;
      setMoreBelow(hidden);
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => { el.removeEventListener("scroll", measure); window.removeEventListener("resize", measure); };
  }, [query, maxHeight, count]);

  const start = (bot: Bot) => {
    tapHaptic(6);
    if (showThreads) dispatch({ type: "newTask", botId: bot.id });
    else openBot(dispatch, bot, false);
    onClose();
  };
  const activate = (index: number) => {
    if (index < bots.length) {
      const bot = bots[index];
      if (bot) start(bot);
    } else {
      actions[index - bots.length]?.run();
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    // Enter and Escape that pick or cancel an input-method candidate belong to the IME, not to this list or the panel.
    if (imeComposing(event.nativeEvent)) { event.stopPropagation(); return; }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setCursor(selected < 0 ? 0 : (selected + 1) % count);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setCursor(selected < 0 ? count - 1 : (selected - 1 + count) % count);
    } else if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
      if (selected >= 0) activate(selected);
    }
  };

  const rowClass = (index: number) => cn(
    "flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 text-start text-[14px] text-ink outline-none transition-colors focus-visible:bg-raised-hover active:bg-raised-hover",
    index === selected && "bg-raised-hover",
  );

  const panelBody = (
    <>
      <div
        {...(!place.floating && sheetDrag.handleProps)}
        className={cn(
          "flex h-12 shrink-0 items-center gap-2 px-4",
          place.floating && "rounded-b-2xl bg-app",
        )}>
        <label className="flex h-12 min-w-0 flex-1 cursor-text items-center gap-2 rounded-full border border-hairline bg-composer ps-4 pe-1">
          <span className="shrink-0 text-[14px] text-ink">{t("sidebar.newChat.to")}</span>
          <input
            id="new-chat-to"
            autoFocus
            dir="auto"
            value={query}
            onChange={(event) => { setQuery(event.target.value); setCursor(0); }}
            placeholder={t("sidebar.newChat.placeholder")}
            aria-label={t("sidebar.newChat.placeholder")}
            aria-controls="new-chat-bots"
            autoComplete="off"
            spellCheck={false}
            className="h-12 min-w-0 flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-secondary focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label={t("apps.search.clear")}
              onClick={(event) => { event.preventDefault(); tapHaptic(6); setQuery(""); setCursor(-1); }}
              className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-raised hover:text-ink active:bg-ink/[0.08]"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </label>
        <button
          type="button"
          onClick={() => { tapHaptic(10); onClose(); }}
          aria-label={t("common.close")}
          title={t("common.close")}
          className="press-scale -me-2 flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-raised hover:text-ink focus-visible:bg-raised active:bg-ink/[0.08]"
        >
          <X size={18} />
        </button>
      </div>
      <div className={place.floating ? "mx-3 mt-2 overflow-hidden rounded-2xl border border-hairline/60 bg-composer shadow-xl shadow-black/25" : "flex min-h-0 flex-1 flex-col"}>
        <div
          id="new-chat-bots"
          role="list"
          ref={listRef}
          style={place.floating ? { maxHeight } : undefined}
          className={cn("min-h-0 overflow-y-auto p-2 [scrollbar-width:thin]", !place.floating && "flex-1", moreBelow > 0 && "[mask-image:linear-gradient(to_bottom,black_calc(100%-24px),transparent)]")}
        >
          {bots.length > 0 && (
            <p className="flex items-baseline justify-between gap-2 px-3 pb-2 pt-1 text-[12px] font-medium leading-4 text-ink-tertiary">
              <span>{t("sidebar.section.bots")}</span>
              <span className="tabular-nums">{t(bots.length === 1 ? "sidebar.newChat.agentsCountOne" : "sidebar.newChat.agentsCount", { count: bots.length })}</span>
            </p>
          )}
          {storeBots.every((bot) => bot.hidden) ? (
            <div className="flex flex-col items-center px-3 py-4 text-center">
              <div aria-hidden="true"><MausAvatar color="chrome" size={52} state="idle" animated={false} /></div>
              <div className="mt-2 text-[13px] leading-5 text-ink-secondary">{t("sidebar.newChannel.emptyHint")}</div>
            </div>
          ) : bots.length === 0 ? (
            <div className="flex flex-col items-center px-3 py-4 text-center">
              <div aria-hidden="true"><MausAvatar color="chrome" size={52} state="idle" animated={false} /></div>
              <div className="mt-2 text-[13px] leading-5 text-ink-secondary">{t("sidebar.newChat.noMatch", { query: query.trim() })}</div>
              <button
                type="button"
                onClick={() => { tapHaptic(6); setQuery(""); setCursor(-1); }}
                className="press-scale mt-3 inline-flex min-h-12 items-center rounded-full bg-raised px-4 text-[13px] font-medium leading-5 text-ink hover:bg-raised-hover active:bg-ink/[0.08]"
              >
                {t("apps.search.clear")}
              </button>
            </div>
          ) : bots.map((bot, i) => {
            const index = i;
            const subtext = newChatSubtext(bot);
            const status = statusOf(bot);
            const statusLabel = t(status === "needs" ? "sidebar.newChat.statusNeedsYou" : status === "working" ? "sidebar.newChat.statusWorking" : status === "teammate" ? "sidebar.newChat.statusWaitingTeammate" : "sidebar.newChat.statusIdle");
            const backend = bot.modelSelection?.model;
            const meta = [statusLabel, subtext, backend].filter(Boolean).join(" · ");
            const last = lastNonReceipt(visibleMessages(bot));
            const lastAt = last && Date.now() - last.at < 7 * 86_400_000 ? formatRecency(last.at) : null;
            return (
              <div role="listitem" key={bot.id}>
                <button
                  type="button"
                  ref={index === selected ? selectedRef : undefined}
                  onClick={() => start(bot)}
                  // mousemove, not mouseenter: a list scrolling under a resting pointer must not steal the keyboard
                  // selection.
                  onMouseMove={() => setCursor(index)}
                  aria-label={`${bot.name}, ${meta}${lastAt ? `, ${lastAt}` : ""}. ${rowLabel}`}
                  title={subtext || undefined}
                  className={rowClass(index)}
                >
                  <BotAvatar bot={bot} state="happy" size={36} animated={false} />
                  <span className="min-w-0 flex-1">
                    <span dir="auto" className="block truncate font-medium">{bot.name}</span>
                    <span dir="auto" className="line-clamp-2 text-[12px] leading-4 text-ink-secondary">{meta}</span>
                  </span>
                  {lastAt && <span className="shrink-0 text-[12px] leading-4 text-ink-tertiary tabular-nums">{lastAt}</span>}
                </button>
              </div>
            );
          })}
          <div aria-hidden="true" className="mx-3 my-2 border-t border-hairline/60" />
          {actions.map((action, i) => {
            const index = bots.length + i;
            return (
              <div role="listitem" key={action.key}>
                <button
                  type="button"
                  ref={index === selected ? selectedRef : undefined}
                  onClick={() => { tapHaptic(6); action.run(); }}
                  onMouseMove={() => setCursor(index)}
                  className={rowClass(index)}
                >
                  <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-ink">{action.icon}</span>
                  <span className="truncate">{action.label}</span>
                </button>
              </div>
            );
          })}
        </div>
        {moreBelow > 0 && (
          <button
            type="button"
            onClick={() => { tapHaptic(6); listRef.current?.scrollBy({ top: 192, behavior: "smooth" }); }}
            className="press-scale mx-auto mb-2 mt-1 flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-ink/[0.06] px-4 text-[12px] font-medium leading-4 text-ink-secondary hover:text-ink active:bg-ink/[0.1] focus-visible:outline-2 focus-visible:outline-focus"
          >
            <ChevronDown size={14} aria-hidden="true" />
            {t("sidebar.threads.more", { count: moreBelow })}
          </button>
        )}
      </div>
    </>
  );
  if (!place.floating) {
    return (
      <div
        ref={rootRef}
        className="ui-scrim fixed inset-0 z-40 flex items-end justify-center"
        onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
        onKeyDown={onKeyDown}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("sidebar.newChat.title")}
          data-new-chat-panel=""
          data-native-view-overlay=""
          className={cn(
            "ui-modal animate-sheet-in motion-reduce:animate-none flex w-full flex-col overflow-hidden rounded-t-2xl rounded-b-none border-b-0 pb-[env(safe-area-inset-bottom)]",
            sheetDrag.sheetClassName,
          )}
          style={{ ...sheetDrag.sheetStyle, maxHeight: "85dvh" }}
        >
          <div aria-hidden="true" className="h-2 shrink-0 touch-none" {...sheetDrag.handleProps} />
          {panelBody}
        </div>
      </div>
    );
  }
  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="false"
      aria-label={t("sidebar.newChat.title")}
      data-new-chat-panel=""
      data-native-view-overlay=""
      data-floating=""
      onKeyDown={onKeyDown}
      style={{ ...style, left: place.left, width: place.width }}
      className="fixed top-0 z-40 flex animate-panel-in flex-col"
    >
      {panelBody}
    </div>
  );
}
