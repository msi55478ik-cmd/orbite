import { Crown, MoreHorizontal } from "lucide-react";
import { t } from "@/lib/i18n";
import { formatTime } from "@/lib/clock-time";
import { lastNonReceipt } from "@/lib/receipts";
import { stateForBot } from "@/lib/mascot";
import { outlawAgentNamed } from "@/lib/outlaw-agents";
import type { Bot } from "@/state/store";
import { BotAvatar } from "./Avatar";
import { openBotContextMenu, useVisibleMessages, type MenuState } from "./Sidebar";

/** The phone's home leads with the chief of staff: one compact row — avatar, name and role. The name
 * carries user content, so it wraps to two lines instead of truncating. */
export function PhoneHero({ bot, selected, onOpen, onMenu }: { bot: Bot; selected: boolean; onOpen: () => void; onMenu: (menu: MenuState) => void }) {
  const visible = useVisibleMessages(bot);
  // The chief's row carries the same time as every other row: the last message, or its main
  // thread's creation when it has none yet, so the time column never has a hole at the top.
  const lastAt = lastNonReceipt(visible)?.at ?? bot.tasks?.find((task) => task.threadId === (bot.mainThreadId ?? bot.threadId))?.createdAt ?? null;
  return (
    <div className="relative mb-2 flex pb-2 pt-1">
      <button
        type="button"
        data-sidebar-hero={bot.id}
        data-sidebar-bot-row={bot.id}
        aria-current={selected ? "page" : undefined}
        onClick={onOpen}
        onContextMenu={(event) => openBotContextMenu(onMenu, bot.id, event)}
        className="flex w-full min-w-0 items-center gap-2.5 rounded-xl py-1 pe-14 ps-2 text-start outline-none focus-visible:ring-1 focus-visible:ring-accent/60"
      >
        <span className="relative flex shrink-0">
          <BotAvatar bot={bot} state={stateForBot({ ...bot, messages: visible })} size={40} motion="none" motionKey={0} animated={Boolean(bot.busy)} />
          <span className="absolute -bottom-0.5 -right-0.5 flex rounded-full border-2 border-app bg-raised p-0.5">
            <Crown size={10} strokeWidth={2.25} className="text-accent" aria-hidden="true" />
          </span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="min-w-0 flex-1 break-words text-[16px] font-semibold leading-5 text-ink line-clamp-2">{bot.name}</span>
            {lastAt && <span className="shrink-0 text-[12px] tabular-nums text-ink-secondary">{formatTime(lastAt)}</span>}
          </span>
          <span className="truncate text-[13px] leading-4 text-ink-secondary">{outlawAgentNamed(bot.name)?.role ?? t("sidebar.bot.chiefOfStaff")}</span>
        </span>
      </button>
      <button type="button" data-bot-actions={bot.id} aria-label={t("sidebar.bot.actions", { name: bot.name })} title={t("sidebar.bot.actions", { name: bot.name })} aria-haspopup="menu"
        onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); onMenu({ botId: bot.id, x: rect.left, y: rect.bottom }); }}
        className="absolute right-1 top-1 flex size-12 items-center justify-center rounded-full text-ink-secondary hover:bg-raised hover:text-ink"><MoreHorizontal size={18} /></button>
    </div>
  );
}
