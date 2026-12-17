import type { ReactNode } from "react";
import { Pencil } from "lucide-react";

import { t } from "@/lib/i18n";
import type { Bot } from "@/state/store";
import { buttonCls, Card, CardLabel } from "./rows";
import { panelMemoryNotes } from "./memory-notes";
import type { SimplePageId } from "./page-registry";
import { useMemoryDoc } from "./use-memory-doc";

/** Empty, an identity card is a big bordered box around one grey line: the label, its Edit and the line sit flat
 * instead, so the first screen is the bot's settings, not two empty boxes. */
function EmptyIdentity({ label, hint, action, anchor }: { label: string; hint: string; action: ReactNode; anchor: string }) {
  return (
    <section data-panel-card={anchor} className="scroll-mt-20">
      <CardLabel action={action}>{label}</CardLabel>
      <p className="px-3.5 pb-1 text-[13px] leading-[18px] text-ink-tertiary">{hint}</p>
    </section>
  );
}

/** The bot's identity as two cards: its soul, and what it remembers. Each opens the page where it is edited. */
export function IdentityCards({ bot, onOpen }: {
  bot: Bot;
  onOpen: (page: SimplePageId) => void;
}) {
  const soul = (bot.soul ?? "").trim();
  const memory = useMemoryDoc(bot);
  const notes = memory.docs ? panelMemoryNotes(memory.docs) : [];
  const shown = notes.slice(0, 3);
  const rest = notes.length - shown.length;
  const soulEdit = (
    <button type="button" data-panel-action="edit-soul" aria-label={t("botPanel.identity.editSoul", { name: bot.name })} onClick={() => onOpen("settings")} className={buttonCls}>
      <Pencil size={13} aria-hidden="true" />
      {t("botPanel.identity.edit")}
    </button>
  );
  const souvenirEdit = (
    <button type="button" data-panel-action="edit-souvenir" aria-label={t("botPanel.identity.editSouvenir", { name: bot.name })} onClick={() => onOpen("memory")} className={buttonCls}>
      <Pencil size={13} aria-hidden="true" />
      {t("botPanel.identity.edit")}
    </button>
  );

  return (
    <>
      {soul ? (
        <Card label={t("botPanel.identity.soul")} anchor="soul" action={soulEdit}>
          <div className="px-3.5 py-3">
            <p dir="auto" className="line-clamp-3 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-ink">{soul}</p>
          </div>
        </Card>
      ) : (
        <EmptyIdentity label={t("botPanel.identity.soul")} hint={t("botPanel.identity.soulEmpty")} action={soulEdit} anchor="soul" />
      )}

      {shown.length > 0 ? (
        <Card label={t("botPanel.identity.souvenir")} anchor="souvenir" action={souvenirEdit}>
          <div className="px-3.5 py-3">
            <ul className="flex flex-col gap-1.5">
              {shown.map((note) => (
                <li key={`${note.path}:${note.line ?? "file"}`} dir="auto" className="truncate text-[14px] leading-relaxed text-ink">— {note.text}</li>
              ))}
              {rest > 0 && <li className="text-[13px] text-ink-tertiary">{t("botPanel.identity.souvenirMore", { count: rest })}</li>}
            </ul>
          </div>
        </Card>
      ) : (
        <EmptyIdentity label={t("botPanel.identity.souvenir")} hint={t("botPanel.identity.souvenirEmpty")} action={souvenirEdit} anchor="souvenir" />
      )}
    </>
  );
}
