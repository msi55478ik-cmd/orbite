// Le fleuve du jour : sur le téléphone, le calendrier devient un agenda
// vertical — un fil qui coule, le point « maintenant » qui avance, les
// événements comme des cartes au bord du fil. La grille semaine desktop
// n'existe pas ici.

import { useMemo } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { useMinuteTick } from "@/lib/minute-tick";
import { addDays, startOfDay } from "@/lib/routine-calendar";
import { dayName, niceDate, niceTime } from "@/lib/schedule-label";
import type { BotApartFromTurns } from "@/state/apart-from-turns";
import type { CalendarEventItem, EventSeed } from "../RoutineCalendarPage";
import { BotAvatar } from "../Avatar";
import { MascotAnime, mascotForBot } from "../mascot-anime";

export function PhoneAgenda({ anchor, days, items, bots, selectedId, onOpen, onCreate }: {
  anchor: number;
  days: number;
  items: CalendarEventItem[];
  bots: readonly BotApartFromTurns[];
  selectedId?: string;
  onOpen: (item: CalendarEventItem) => void;
  onCreate: (seed: EventSeed) => void;
}) {
  useMinuteTick();
  const now = Date.now();
  const today = startOfDay(now);
  const dayList = useMemo(() => Array.from({ length: days }, (_, index) => {
    const start = addDays(anchor, index);
    return { start, items: items.filter((item) => startOfDay(item.at) === start).sort((a, b) => a.at - b.at) };
  }), [anchor, days, items]);

  const titleOf = (item: CalendarEventItem) => item.kind === "routine" ? item.routine?.name ?? "" : item.call.name;
  const botOf = (item: CalendarEventItem) => {
    const botId = item.kind === "routine" ? item.routine?.botId : item.call.botIds[0];
    return bots.find((bot) => bot.id === botId);
  };

  return (
    <div data-phone-agenda="" className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-6">
      <div aria-hidden="true" className="agenda-river absolute bottom-0 left-[27px] top-0 w-[3px] rounded-full" />
      {dayList.map(({ start, items: dayItems }) => {
        const isToday = start === today;
        const nowIndex = isToday ? dayItems.findIndex((item) => item.at > now) : -1;
        return (
          <section key={start} aria-label={niceDate(start)} className="relative pt-4">
            <div className="flex items-center gap-3">
              <span aria-hidden="true" className={cn("relative z-10 size-[13px] shrink-0 rounded-full border-2", isToday ? "border-accent bg-accent" : "border-ink/25 bg-app")} />
              <h3 className="min-w-0 flex-1 truncate text-[15px] font-bold text-ink">
                {isToday ? t("routines.agenda.today") : dayName(start)} · {niceDate(start)}
              </h3>
              <button type="button" data-agenda-create={start} aria-label={t("routines.newRoutine")}
                onClick={() => { tapHaptic(6); onCreate({ kind: "routine", at: start + 9 * 3_600_000, durationMinutes: 30, botIds: [] }); }}
                className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] focus-visible:ring-2 focus-visible:ring-accent/60">
                <Plus size={19} aria-hidden="true" />
              </button>
            </div>
            <div className="ml-[26px] flex flex-col gap-2 pt-2">
              {dayItems.map((item, index) => {
                const bot = botOf(item);
                const mascot = bot && !bot.avatarUrl ? mascotForBot(bot) : null;
                const past = item.at + item.durationMinutes * 60_000 < now;
                return (
                  <div key={item.id}>
                    {isToday && index === (nowIndex === -1 ? dayItems.length : nowIndex) && (
                      <div data-agenda-now="" className="mb-2 flex items-center gap-2">
                        <span aria-hidden="true" className="agenda-now-dot size-2.5 shrink-0 rounded-full bg-accent" />
                        <span className="text-[12px] font-bold tabular-nums text-accent">{t("routines.agenda.now")} · {niceTime(now)}</span>
                        <span aria-hidden="true" className="h-px flex-1 bg-accent/40" />
                      </div>
                    )}
                    <button type="button" data-agenda-item={item.id} aria-pressed={selectedId === item.id}
                      onClick={() => { tapHaptic(6); onOpen(item); }}
                      className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl border border-hairline bg-card px-3 py-2.5 text-left shadow-(--shadow-float) outline-none focus-visible:ring-2 focus-visible:ring-accent/60", past && "opacity-55", selectedId === item.id && "ring-2 ring-accent/50")}>
                      <span className="shrink-0 text-center">
                        <span className="block text-[13px] font-bold tabular-nums text-ink">{niceTime(item.at)}</span>
                        <span className="block text-[11px] tabular-nums text-ink-tertiary">{item.durationMinutes} min</span>
                      </span>
                      {bot && (mascot ? <MascotAnime mascot={mascot} state={past ? "sleep" : "idle"} size={32} /> : <BotAvatar bot={bot} size={32} />)}
                      <span className="min-w-0 flex-1">
                        <span dir="auto" className="block truncate text-[13.5px] font-bold text-ink">{titleOf(item)}</span>
                        {bot && <span className="block truncate text-[11.5px] text-ink-tertiary">{bot.name}</span>}
                      </span>
                      {item.kind === "routine" && item.needsYou && <span className="shrink-0 rounded-full bg-warning/15 px-2 py-0.5 text-[11px] font-bold text-warning">{t("inbox.waitsOnYou")}</span>}
                    </button>
                  </div>
                );
              })}
              {isToday && dayItems.length === 0 && (
                <div data-agenda-now="" className="flex items-center gap-2">
                  <span aria-hidden="true" className="agenda-now-dot size-2.5 shrink-0 rounded-full bg-accent" />
                  <span className="text-[12px] font-bold tabular-nums text-accent">{t("routines.agenda.now")} · {niceTime(now)}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-accent/40" />
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
