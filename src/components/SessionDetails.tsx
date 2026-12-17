import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { formatTokens } from "@/lib/usage";
import type { Bot, Message } from "@/state/store";

/** Détails de session (pattern Hermes-020…022) : décomposition du contexte
 * en catégories chiffrées — conversation, outils, artefacts, système et
 * mémoire — avec % et tokens. Les catégories texte sont estimées
 * (caractères ÷ 4) et dites comme telles ; le total vient du moteur. */
export function sessionBreakdown(bot: Bot, messages: readonly Message[]) {
  const usage = bot.tasks?.find((task) => task.threadId === bot.threadId)?.usage;
  let conversation = 0;
  let tools = 0;
  let artifacts = 0;
  for (const message of messages) {
    const chars = (message.text ?? "").length;
    if (message.kind === "text") conversation += Math.ceil(chars / 4);
    else if (message.kind === "activity" || message.tool) tools += Math.ceil(chars / 4) + 40;
    artifacts += (message.attachments?.length ?? 0) * 220;
  }
  const total = usage?.context?.tokens ?? conversation + tools + artifacts;
  const system = Math.max(0, total - conversation - tools - artifacts);
  const rows = [
    { key: "conversation", tokens: conversation },
    { key: "tools", tokens: tools },
    { key: "artifacts", tokens: artifacts },
    { key: "system", tokens: system },
  ] as const;
  return { usage, total, window: usage?.context?.window, rows };
}

export function SessionDetailsButton({ bot, messages }: { bot: Bot; messages: readonly Message[] }) {
  const [open, setOpen] = useState(false);
  const data = useMemo(() => sessionBreakdown(bot, messages), [bot, messages]);
  const percent = data.window && data.window > 0 ? Math.round((data.total / data.window) * 100) : undefined;
  return (
    <>
      <button type="button" data-session-details-open="" onClick={() => setOpen(true)}
        className="press-scale flex min-h-12 items-center rounded-full px-3 text-[13px] font-semibold text-accent outline-none hover:underline focus-visible:outline-2 focus-visible:outline-focus">
        {t("session.details.open")}
      </button>
      {open && createPortal(
        <div role="dialog" aria-modal="true" aria-label={t("session.details.title")} data-session-details="" className="fixed inset-0 z-[70] flex flex-col bg-app">
          <header className="flex items-center gap-2 border-b border-hairline px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
            <p className="min-w-0 flex-1 truncate text-[15px] font-bold text-ink">{t("session.details.title")} · {bot.name}</p>
            <button type="button" aria-label={t("common.close")} onClick={() => setOpen(false)}
              className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-accent/60">
              <X size={18} aria-hidden="true" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4">
              <div className="rounded-3xl border border-hairline bg-card p-4">
                <p className="text-[13px] font-semibold text-ink-secondary">{t("session.details.context")}</p>
                <p className="mt-1 text-[22px] font-bold text-ink">
                  {formatTokens(data.total)}{data.window ? <span className="text-[14px] font-medium text-ink-secondary"> / {formatTokens(data.window)}{percent !== undefined ? ` · ${percent} %` : ""}</span> : null}
                </p>
                <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-inset" aria-hidden="true">
                  {data.rows.map((row, index) => (
                    <span key={row.key} style={{ width: `${data.total > 0 ? Math.max(0, (row.tokens / data.total) * 100) : 0}%` }}
                      className={cn("h-full", index === 0 ? "bg-accent" : index === 1 ? "bg-success" : index === 2 ? "bg-warning" : "bg-ink-tertiary/50")} />
                  ))}
                </div>
                <ul className="mt-3 flex flex-col gap-2">
                  {data.rows.map((row) => (
                    <li key={row.key} className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="font-medium text-ink">{t(`session.details.${row.key}`)}</span>
                      <span className="tabular-nums text-ink-secondary">{formatTokens(row.tokens)} · {data.total > 0 ? Math.round((row.tokens / data.total) * 100) : 0} %</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[12px] leading-4 text-ink-tertiary">{t("session.details.estimate")}</p>
              </div>
              {data.usage && (
                <div className="rounded-3xl border border-hairline bg-card p-4">
                  <p className="text-[13px] font-semibold text-ink-secondary">{t("session.details.usage")}</p>
                  <ul className="mt-2 flex flex-col gap-2 text-[13px]">
                    <li className="flex justify-between"><span className="text-ink">{t("session.details.input")}</span><span className="tabular-nums text-ink-secondary">{formatTokens(data.usage.input)}</span></li>
                    <li className="flex justify-between"><span className="text-ink">{t("session.details.output")}</span><span className="tabular-nums text-ink-secondary">{formatTokens(data.usage.output)}</span></li>
                    {data.usage.cachedInput !== undefined && <li className="flex justify-between"><span className="text-ink">{t("session.details.cached")}</span><span className="tabular-nums text-ink-secondary">{formatTokens(data.usage.cachedInput)}</span></li>}
                    <li className="flex justify-between"><span className="text-ink">{t("session.details.turns")}</span><span className="tabular-nums text-ink-secondary">{data.usage.turns}</span></li>
                    {data.usage.costUsd !== null && <li className="flex justify-between"><span className="text-ink">{t("session.details.cost")}</span><span className="tabular-nums text-ink-secondary">{data.usage.costUsd.toFixed(4)} $</span></li>}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
