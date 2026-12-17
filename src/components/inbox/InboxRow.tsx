import { Check, CornerUpLeft, ExternalLink, Split, X, type LucideIcon } from "lucide-react";
import type { InboxRow } from "../../../shared/inbox";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import type { LocaleKey } from "@/locales";
import { InboxSender } from "../InboxLine";
import { threadUpdatedLabel } from "../SidebarThreadRow";
import { choicesLine, headlineOf } from "./inbox-answer";
import { placeOf, quickActions, reasonOf, senderLabel, textOf, type QuickAction } from "./inbox-view";
import { askContextIntent } from "./use-ask-context";
import { useSwipeReveal } from "@/hooks/use-touch-gestures";

const ACTION_LOOK: Record<QuickAction, { Icon: LucideIcon; label: LocaleKey }> = {
  allow: { Icon: Check, label: "approval.action.allowOnce" },
  deny: { Icon: X, label: "approval.action.deny" },
  reply: { Icon: CornerUpLeft, label: "chat.reply" },
  close: { Icon: Check, label: "common.done" },
  done: { Icon: Check, label: "common.done" },
  open: { Icon: ExternalLink, label: "inbox.action.openInChat" },
};

const ROW_ACTION = "flex size-7 shrink-0 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-ink/[0.07] hover:text-ink active:bg-ink/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus pointer-coarse:size-12";

export function InboxRowItem({ row, now, onOpen, onAction, inCard = false, current = false }: {
  row: InboxRow;
  now: number;
  onOpen(row: InboxRow): void;
  onAction(row: InboxRow, action: QuickAction): void;
  /** On the inbox's card in the chat, which is wider than the panel and draws its own dividers. */
  inCard?: boolean;
  /** The line the person opened last: it keeps its place, marked, until they pick another. */
  current?: boolean;
}) {
  const reason = reasonOf(row);
  const actions = quickActions(row);
  const sender = senderLabel(row);
  const place = placeOf(row);
  const headline = inCard ? "" : headlineOf(row);
  const choices = inCard ? null : choicesLine(row);
  const unreadish = row.unread || row.tab === "needs-you";
  const swipe = useSwipeReveal(actions.length * 48);
  return (
    <div data-inbox-row={row.id} data-tab={row.tab} data-unread={row.unread ? "" : undefined} data-inbox-current={current ? "" : undefined}
      className={cn("group relative flex min-w-0 items-center gap-2 overflow-hidden pe-1.5 focus-within:bg-raised/70 hover:bg-raised/70",
        inCard ? (row.unread ? "bg-raised/45" : "bg-transparent") : "rounded-lg", current && "bg-raised/70")}>
      <div {...swipe.props} className="relative z-10 flex min-w-0 flex-1 touch-pan-y items-center gap-2 bg-panel">
      <button type="button" data-inbox-open onClick={() => onOpen(row)} {...askContextIntent(row)} aria-current={current || undefined} title={[reason, sender, inCard ? textOf(row) : headline, place].filter(Boolean).join(" · ")}
        className={cn("flex min-w-0 flex-1 gap-2 pl-2.5 text-left text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/60", inCard ? "items-center py-1.5" : "items-start py-2",
          row.unread ? "font-semibold text-ink" : "font-normal text-ink-secondary")}>
        {row.tab === "needs-you" ? <span data-inbox-waits className={cn("size-1.5 shrink-0 rounded-full", inCard ? "bg-warning" : "mt-[7px] bg-accent")} role="img" aria-label={t("inbox.waitsOnYou")} />
          : !inCard && <span data-inbox-unread-dot={row.unread ? "" : undefined} aria-hidden="true" className={cn("mt-[7px] size-1.5 shrink-0 rounded-full", row.unread ? "bg-accent" : "bg-transparent")} />}
        <span className={cn("shrink-0", !inCard && "mt-px")} aria-hidden="true"><InboxSender from={row.from} size={inCard ? 20 : 18} /></span>
        {inCard ? (
          <>
            <span className="w-[7.5rem] shrink-0 truncate">{row.from.name}</span>
            <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
              <span data-inbox-reason className="max-w-[45%] shrink-0 truncate">{reason}</span>
              <span className="min-w-0 truncate font-normal text-ink-tertiary">{textOf(row)}</span>
            </span>
            <span className="shrink-0 text-[11px] font-normal tabular-nums text-ink-tertiary group-focus-within:invisible group-hover:invisible">{threadUpdatedLabel(row.at, now)}</span>
          </>
        ) : (
          <span className="min-w-0 flex-1 space-y-px">
            <span className="flex items-baseline gap-1.5">
              <span data-inbox-reason className={cn("min-w-0 flex-1 break-words line-clamp-2", unreadish ? "font-semibold text-ink" : "font-medium text-ink-secondary")}>{reason}</span>
              <span className="ms-auto shrink-0 ps-1 text-[12px] font-normal tabular-nums text-ink-tertiary group-focus-within:invisible group-hover:invisible">{threadUpdatedLabel(row.at, now)}</span>
            </span>
            <span className="flex min-w-0 items-baseline gap-1 text-[12px] font-normal text-ink-tertiary">
              <span data-inbox-from className="min-w-0 shrink truncate font-medium text-ink-secondary">{sender}</span>
              {place && <span data-inbox-place className="min-w-0 flex-1 truncate">{place}</span>}
            </span>
            <span data-inbox-subject className={cn("block break-words line-clamp-2 text-[13px] font-normal", unreadish ? "text-ink" : "text-ink-tertiary")}>{headline}</span>
            {choices && (
              <span data-inbox-choices className="flex min-w-0 items-center gap-1.5 text-[12px] font-normal text-ink-secondary">
                <Split size={12} aria-hidden="true" className="shrink-0 rotate-180 text-warning" />
                <span className="min-w-0 truncate">{choices}</span>
              </span>
            )}
          </span>
        )}
      </button>
      </div>
      <span aria-hidden="true" className="absolute inset-y-0 right-0 z-0 flex items-center gap-0.5 bg-raised px-1">
        {actions.map((action) => {
          const { Icon, label } = ACTION_LOOK[action];
          return (
            <button key={action} type="button" tabIndex={-1} data-inbox-action={action} aria-label={t(label)} title={t(label)} onClick={() => { swipe.close(); onAction(row, action); }} className={ROW_ACTION}>
              <Icon size={14} aria-hidden="true" />
            </button>
          );
        })}
      </span>
    </div>
  );
}
