import { Crown } from "lucide-react";
import { useRef, useState, type ComponentProps } from "react";

import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { estimateRoutineCost, routineCostLabel } from "@/lib/routine-cost";
import { modelName } from "@/lib/simple-model-menu";
import type { Bot } from "@/state/store";
import { useStoreSelector } from "@/state/store-select";
import { BotAvatar } from "./Avatar";
import { MascotAnime, mascotForBot, mascotStateFromMausState } from "./mascot-anime";
import { BOT_PANEL_ID } from "./bot-panel/side-panel";
import { PRIVACY_ICONS, privacyLabelOf, type ChatHeadPrivacy } from "./ChatHeadPill";
import { sidebarBotStatus } from "./SidebarBotActivity";
import { SidebarWorkingStep } from "./SidebarWorkingStep";
import { SessionDetailsButton } from "./SessionDetails";
import { pendingOptionsCard } from "./TeamStatus";

export type ChatHeadStatusTone = "working" | "waiting" | "idle";

/** The phone's chat header, centred: a 48px avatar, the name, and the role or live status
 * under it, each centred on the screen between the back and Plus controls. The name carries
 * user content, so it wraps to two lines instead of truncating.
 * Tapping the name opens the bot panel, as the pill did.
 *
 * Le verso de la planète (innovation V40, d'après Ember) : on ne scrolle
 * pas seulement la conversation, on fait le tour de la planète — devant,
 * ce que l'agent dit ; derrière, ce qu'il fait. Un glisser horizontal sur
 * la planète (ou un tap dessus) la fait pivoter : le verso montre l'étape
 * en cours, le dernier outil et le modèle. Re-glisser revient au recto. */
export function ChatHeadHero({ bot, avatar, status, statusTone, privacy, onToggle, compact = false }: {
  bot: Bot;
  compact?: boolean;
  avatar: Pick<ComponentProps<typeof BotAvatar>, "state" | "motion" | "motionKey" | "animated">;
  status: string;
  statusTone: ChatHeadStatusTone;
  privacy: ChatHeadPrivacy;
  onToggle: () => void;
}) {
  const open = useStoreSelector((state) => state.settingsOpen);
  const instances = useStoreSelector((state) => state.instances);
  const [verso, setVerso] = useState(false);
  const swipe = useRef<{ x: number } | null>(null);
  const privacyLabel = privacyLabelOf(privacy);
  const PrivacyIcon = privacy ? PRIVACY_ICONS[privacy.kind] : null;
  const label = t("chat.openProfileAria", { name: bot.name });
  const pendingCard = pendingOptionsCard(bot)?.card;
  const needsYou = sidebarBotStatus(bot, {}, bot.messages).waiting || pendingCard !== undefined;
  const displayTone: ChatHeadStatusTone = needsYou ? "waiting" : statusTone;
  const mascot = !bot.avatarUrl ? mascotForBot(bot) : null;
  const lastTool = [...bot.messages].reverse().find((message) => message.tool?.name)?.tool?.name;
  const cost = routineCostLabel(estimateRoutineCost(bot));
  const model = modelName(
    instances.find((instance) => instance.instanceId === bot.modelSelection.instanceId),
    bot.modelSelection.model, bot.modelSelection.variant,
  );

  const flip = () => {
    tapHaptic(6);
    setVerso((current) => !current);
  };

  return (
    <div
      data-planet-verso={verso ? "verso" : "recto"}
      className={cn("group flex min-w-0 w-full max-w-[240px] rounded-2xl px-2 text-center text-ink transition-[background] duration-500", compact ? "flex-row items-center justify-center gap-2.5 py-1" : "flex-col items-center gap-0 py-1")}
    >
      <button
        type="button"
        data-planet-flip={bot.id}
        onClick={flip}
        onPointerDown={(event) => { swipe.current = { x: event.clientX }; }}
        onPointerUp={(event) => {
          if (swipe.current && Math.abs(event.clientX - swipe.current.x) > 36) flip();
          swipe.current = null;
        }}
        aria-label={t(verso ? "chat.verso.close" : "chat.verso.open", { name: bot.name })}
        aria-pressed={verso}
        className={cn("press-scale relative flex size-12 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-focus/60", !compact && "z-10 -mb-2 rounded-full ring-2 ring-app")}
        style={{ perspective: "400px" }}
      >
        <span
          className="relative block transition-transform duration-500 ease-[cubic-bezier(0.22,1.15,0.36,1)] motion-reduce:transition-none"
          style={{ transform: verso ? "rotateY(180deg)" : "rotateY(0deg)", transformStyle: "preserve-3d" }}
        >
          <span className="block" style={{ backfaceVisibility: "hidden" }}>
            {mascot ? <MascotAnime mascot={mascot} state={mascotStateFromMausState(avatar.state ?? "idle")} size={compact ? 36 : 52} /> : <BotAvatar bot={bot} size={compact ? 36 : 52} {...avatar} />}
          </span>
          <span
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center rounded-full border border-hairline/60 bg-card text-[10px] font-bold uppercase tracking-wide text-ink-secondary"
            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
          >
            {t("cards.contexte.title")}
          </span>
        </span>
        {bot.chiefOfStaff && (
          <span className="absolute -bottom-0.5 -right-0.5 flex rounded-full border-2 border-app bg-raised p-0.5">
            <Crown size={10} strokeWidth={2.25} className="text-accent" role="img" aria-label={t("sidebar.bot.chiefOfStaff")}>
              <title>{t("sidebar.bot.chiefOfStaff")}</title>
            </Crown>
          </span>
        )}
        {displayTone !== "idle" && (
          <span
            aria-hidden="true"
            data-chathead-presence={displayTone}
            style={displayTone === "working" && bot.color ? { backgroundColor: bot.color } : undefined}
            className={cn(
              "absolute bottom-1 left-1 size-3.5 rounded-full border-2 border-app",
              displayTone === "working" ? "animate-pulse bg-success" : "bg-warning",
            )}
          />
        )}
      </button>
      {verso ? (
        <div data-planet-verso-panel="" className={cn("flex min-w-0 max-w-full flex-col gap-0.5", compact ? "items-start text-start" : "items-center text-center")}>
          <span className="min-w-0 max-w-full truncate text-[13px] font-semibold leading-4 text-ink">
            {bot.busy ? <SidebarWorkingStep bot={bot} last={bot.messages.at(-1)} /> : status}
          </span>
          <span className="min-w-0 max-w-full truncate text-[12px] leading-4 text-ink-secondary">
            {lastTool ? t("chat.verso.lastTool", { tool: lastTool }) : t("chat.verso.noTool")}
          </span>
          <span className="min-w-0 max-w-full truncate text-[12px] leading-4 text-ink-tertiary">
            {model}{cost ? ` · ${cost}` : ""}
          </span>
          <SessionDetailsButton bot={bot} messages={bot.messages} />
        </div>
      ) : (
        <button
          type="button"
          data-chathead-pill
          data-tour="bot-pill"
          onClick={onToggle}
          title={t("chat.openBotPanel")}
          aria-label={label}
          aria-expanded={open}
          aria-controls={open ? BOT_PANEL_ID : undefined}
          className={cn("press-scale flex min-h-12 min-w-0 max-w-full flex-col justify-center glass-chrome rounded-full border border-hairline px-4 shadow-(--shadow-float) outline-none hover:bg-ink/[0.04] focus-visible:ring-2 focus-visible:ring-focus/60", compact ? "items-start text-start" : "items-center pt-3")}
        >
          <span className={cn("flex min-w-0 max-w-full items-center gap-1.5", compact ? "justify-start" : "justify-center")}>
            <span dir="auto" title={bot.name} className={cn("min-w-0 break-words font-semibold tracking-[-0.01em] line-clamp-2", compact ? "text-start text-[15px] leading-5" : "text-center text-[17px] leading-6")}>{bot.name}</span>
            {PrivacyIcon && privacyLabel && (
              <span data-chathead-privacy={privacy?.kind} title={privacyLabel} className="flex shrink-0 text-ink-tertiary">
                <PrivacyIcon size={13} aria-hidden="true" />
                <span className="sr-only">{privacyLabel}</span>
              </span>
            )}
          </span>
          {status && !bot.busy && <span className={cn("min-w-0 max-w-full truncate text-[13px] leading-4 text-ink-secondary", compact ? "text-start" : "text-center")}>{status}</span>}
        </button>
      )}
      {bot.busy && (
        <span data-chathead-status-chip="" role="status" className="glass-chrome relative z-10 -mt-2 inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-full border border-hairline px-3 text-[12px] font-medium text-ink-secondary shadow-(--shadow-float)">
          <span aria-hidden="true" className="size-1.5 shrink-0 animate-pulse rounded-full bg-success motion-reduce:animate-none" />
          <span className="min-w-0 truncate"><SidebarWorkingStep bot={bot} last={bot.messages.at(-1)} /></span>
        </span>
      )}
    </div>
  );
}
