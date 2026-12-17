import { BookOpen, CreditCard, MessageSquareQuote, Reply, ShieldQuestion, Users, X } from "lucide-react";

import { cn } from "@/lib/cn";
import { peerLine } from "@/lib/peer-message";
import { replyAuthor, replySnippet } from "@/lib/replies";
import { t } from "@/lib/i18n";
import type { Message } from "@/state/store";
import { pointedExcerpt, type PointedContext } from "@/lib/pointed-ask";

export function ReplyQuote({
  message,
  fallbackName,
  onJump,
  onClear,
  compact = false,
}: {
  message: Message;
  fallbackName?: string;
  onJump?: () => void;
  onClear?: () => void;
  compact?: boolean;
}) {
  const name = replyAuthor(message, fallbackName);
  const body = (
    <>
      <Reply size={compact ? 14 : 15} aria-hidden="true" className="shrink-0 rtl:-scale-x-100" />
      <span className="sr-only">{t("chat.reply.replyingTo", { name })}: </span>
      <span aria-hidden="true" className="shrink-0 font-medium text-ink">{name}</span>
      <span dir="auto" className="min-w-0 flex-1 truncate">{replySnippet(peerLine(message)?.body ?? message.text ?? "")}</span>
    </>
  );
  return (
    <div data-reply-quote className={cn(
      "flex min-w-0 items-center gap-2 rounded-2xl bg-ink/[0.06] text-ink-secondary",
      compact ? "py-1 ps-2.5 pe-2 text-[13px] leading-5" : "py-1.5 ps-3 pe-1.5 text-[13px] leading-5",
    )}>
      {onJump ? (
        <button type="button" onClick={onJump} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-xl touch:min-h-12 text-start hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" title={t("chat.reply.jump")}>
          {body}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-2">{body}</div>
      )}
      {onClear && (
        <button type="button" onClick={onClear} aria-label={t("chat.reply.cancel")} className="inline-flex size-6 touch:size-12 shrink-0 items-center justify-center rounded-full text-ink-tertiary hover:bg-ink/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus">
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function ComposerReplyStrip({
  message,
  fallbackName,
  onClear,
}: {
  message: Message;
  fallbackName?: string;
  onClear?: () => void;
}) {
  const who = t("chat.reply.replyingTo", { name: replyAuthor(message, fallbackName) });
  const excerpt = replySnippet(peerLine(message)?.body ?? message.text ?? "");
  return (
    <div
      role="group"
      aria-label={who}
      title={who}
      data-composer-reply=""
      className="mb-1 flex min-w-0 items-center gap-2 rounded-2xl bg-ink/[0.06] py-1.5 ps-3 pe-1.5 text-[13px] leading-5 text-ink-secondary"
    >
      <Reply size={15} aria-hidden="true" className="shrink-0 rtl:-scale-x-100" />
      <span className="sr-only">{who}: </span>
      <span dir="auto" className="min-w-0 flex-1 truncate">{excerpt}</span>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label={t("chat.reply.cancel")}
          title={t("chat.reply.cancel")}
          className="inline-flex size-6 touch:size-12 shrink-0 items-center justify-center rounded-full text-ink-tertiary hover:bg-ink/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

const POINTED_ICONS = {
  exercise: BookOpen,
  approval: ShieldQuestion,
  "team-row": Users,
  selection: MessageSquareQuote,
  card: CreditCard,
} as const;

export function ComposerPointedStrip({
  ctx,
  name,
  onClear,
}: {
  ctx: Exclude<PointedContext, { kind: "message" }>;
  name?: string;
  onClear?: () => void;
}) {
  const Icon = POINTED_ICONS[ctx.kind];
  const label = t(`chat.pointed.${ctx.kind}`, { name: name ?? "" });
  return (
    <div
      role="group"
      aria-label={label}
      data-composer-pointed={ctx.kind}
      className="mb-1 flex min-w-0 items-center gap-2 rounded-2xl bg-ink/[0.06] py-1.5 ps-3 pe-1.5 text-[13px] leading-5 text-ink-secondary"
    >
      <Icon size={15} aria-hidden="true" className="shrink-0" />
      <span className="shrink-0 font-medium text-ink">{label}</span>
      <span dir="auto" className="relative min-w-0 flex-1 truncate pb-0.5">
        {pointedExcerpt(ctx)}
        <span aria-hidden="true" className="ink-underline absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-focus/70" />
      </span>
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label={t("chat.pointed.clear")}
          title={t("chat.pointed.clear")}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full text-ink-tertiary hover:bg-ink/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
