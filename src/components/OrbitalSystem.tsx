import { t } from "@/lib/i18n";
import { collectHandoffs } from "@/lib/team-handoffs";
import type { Bot } from "@/state/store";

import { MascotAnime } from "./mascot-anime/MascotAnime";
import { mascotForBot, type MascotId, type MascotState } from "./mascot-anime/mascots";

interface OrbitalBot {
  bot: Bot;
  mascot: MascotId;
}

function stateOf(bot: Bot): MascotState {
  if (bot.activity === "waiting-on-you") return "alert";
  if (bot.busy || bot.activity === "working") return "think";
  return "idle";
}

/**
 * The team as a living solar system (Orbite signature): the active agent is
 * the planet at the centre, the others are moons on one orbit. A tap on a
 * moon opens that agent; a moon that just received a handoff pulses on its
 * new orbit. The classic list stays below for everything else.
 *
 * Gravité des tâches (innovation V40) : une lune au travail est attirée
 * vers le centre par sa tâche — orbite resserrée et arc animé aux couleurs
 * de l'agent, comme un fil de gravité ; une lune qui attend porte un halo
 * d'alerte. Appui long sur une lune : sa carte vivante pulse dans la pile
 * (lune et carte, deux états du même objet).
 */
export function OrbitalSystem({
  bots,
  activeBotId,
  onOpenBot,
  subagents = [],
}: {
  bots: readonly Bot[];
  activeBotId?: string;
  onOpenBot: (bot: Bot) => void;
  /** Sous-agents-lunes en orbite : petites lunes temporaires autour de leur parent. */
  subagents?: ReadonlyArray<{ id: string; parentBotId: string }>;
}) {
  const orbital: OrbitalBot[] = bots.flatMap((bot) => {
    const mascot = mascotForBot(bot);
    return mascot ? [{ bot, mascot }] : [];
  });
  if (orbital.length < 2) return null;
  // Jules est la planète centrale du système Orbite (décision Sam 17/12) :
  // le centre ne suit pas la conversation active, les lunes actives se
  // distinguent par la gravité (rapprochement, arc, halo).
  const center = orbital.find((entry) => entry.mascot === "jules") ?? orbital.find((entry) => entry.bot.id === activeBotId) ?? orbital[0]!;
  const moons = orbital.filter((entry) => entry.bot.id !== center.bot.id);
  const handoffReceivers = new Set(collectHandoffs(bots, 6).filter((h) => h.state === "working" || h.state === "claimed").map((h) => h.toBotId));

  return (
    <section data-orbital-system className="mx-3 mb-2 rounded-3xl border border-hairline/60 bg-card px-3 pb-5 pt-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[13px] font-semibold text-ink">{t("orbite.system.title")}</h2>
        <p className="truncate text-[12px] text-ink-secondary">{t("orbite.system.center", { name: center.bot.name })}</p>
      </div>
      <div className="relative mx-auto mt-1 h-[188px] max-w-[320px]">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 320 188" aria-hidden="true" focusable="false">
          <ellipse cx="160" cy="94" rx="128" ry="58" fill="none" stroke="var(--color-hairline)" strokeWidth="1.5" strokeDasharray="0.1 7" strokeLinecap="round" />
          <ellipse cx="160" cy="94" rx="128" ry="58" fill="none" stroke="var(--color-accent)" strokeOpacity="0.18" strokeWidth="5" />
          {moons.map((entry, index) => {
            if (stateOf(entry.bot) !== "think") return null;
            const angle = (index / moons.length) * Math.PI * 2 - Math.PI / 2;
            const x = 160 + Math.cos(angle) * 100;
            const y = 94 + Math.sin(angle) * 45;
            const mx = 160 + Math.cos(angle) * 66;
            const my = 94 + Math.sin(angle) * 30 - 14;
            return (
              <path key={`arc-${entry.bot.id}`} data-orbital-arc={entry.bot.id}
                d={`M ${x} ${y} Q ${mx} ${my} 160 94`} fill="none"
                stroke={entry.bot.color ?? "var(--color-accent)"} strokeOpacity="0.55" strokeWidth="1.6"
                strokeLinecap="round" strokeDasharray="3 5" className="orbite-arc" />
            );
          })}
        </svg>
        <button
          key={center.bot.id}
          type="button"
          data-orbital-center={center.bot.id}
          onClick={() => onOpenBot(center.bot)}
          aria-label={t("orbite.system.open", { name: center.bot.name })}
          className="orbite-center-in press-scale absolute left-1/2 top-1/2 flex size-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
        >
          <MascotAnime mascot={center.mascot} state={stateOf(center.bot)} size={62} />
          <span className="pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-bold text-ink">{center.bot.name}</span>
        </button>
        {moons.map((entry, index) => {
          const state = stateOf(entry.bot);
          const angle = (index / moons.length) * Math.PI * 2 - Math.PI / 2;
          // Gravité : au travail, la lune est attirée vers le centre ; au repos, elle dérive au large.
          const pull = state === "think" ? 0.78 : state === "alert" ? 0.92 : 1;
          const x = 160 + Math.cos(angle) * 128 * pull;
          const y = 94 + Math.sin(angle) * 58 * pull;
          const receiving = handoffReceivers.has(entry.bot.id);
          let longPressTimer: ReturnType<typeof setTimeout> | null = null;
          return (
            <button
              key={entry.bot.id}
              type="button"
              data-orbital-moon={entry.bot.id}
              data-orbital-state={state}
              onClick={() => onOpenBot(entry.bot)}
              onPointerDown={() => {
                longPressTimer = setTimeout(() => {
                  window.dispatchEvent(new CustomEvent("orbite-moon-focus-card", { detail: { botId: entry.bot.id } }));
                }, 450);
              }}
              onPointerUp={() => { if (longPressTimer) clearTimeout(longPressTimer); }}
              onPointerLeave={() => { if (longPressTimer) clearTimeout(longPressTimer); }}
              aria-label={t("orbite.system.open", { name: entry.bot.name })}
              className={`orbite-moon press-scale absolute flex size-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full transition-[left,top] duration-700 ease-[cubic-bezier(0.22,1.2,0.36,1)] motion-reduce:transition-none ${receiving ? "orbite-moon-handoff" : ""} ${state === "alert" ? "orbite-moon-waiting" : ""}`}
              style={{ left: `${(x / 320) * 100}%`, top: `${(y / 188) * 100}%`, opacity: state === "idle" ? 0.82 : 1 }}
            >
              <MascotAnime mascot={entry.mascot} state={state} size={entry.mascot === "jules" ? 40 : state === "think" ? 36 : 32} />
              <span className="pointer-events-none absolute -bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-bold text-ink">{entry.bot.name}</span>
            </button>
          );
        })}
        {subagents.map((sub, subIndex) => {
          const parentIndex = moons.findIndex((entry) => entry.bot.id === sub.parentBotId);
          const parent = parentIndex >= 0 ? moons[parentIndex] : center;
          const baseAngle = parentIndex >= 0 ? (parentIndex / moons.length) * Math.PI * 2 - Math.PI / 2 : -Math.PI / 2;
          const angle = baseAngle + 0.42 + subIndex * 0.3;
          const pull = parentIndex >= 0 ? (stateOf(parent.bot) === "think" ? 0.78 : stateOf(parent.bot) === "alert" ? 0.92 : 1) : 0.45;
          const x = 160 + Math.cos(angle) * 128 * pull * 1.1;
          const y = 94 + Math.sin(angle) * 58 * pull * 1.1;
          return (
            <span key={sub.id} data-orbital-subagent={sub.id} aria-hidden="true"
              className="pointer-events-none absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-dashed border-accent/50 bg-card transition-[left,top] duration-700 ease-[cubic-bezier(0.22,1.2,0.36,1)] motion-reduce:transition-none"
              style={{ left: `${(x / 320) * 100}%`, top: `${(y / 188) * 100}%` }}>
              <MascotAnime mascot={parent.mascot} state="think" size={18} />
            </span>
          );
        })}
      </div>
    </section>
  );
}
