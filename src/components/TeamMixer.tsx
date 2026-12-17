import { useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import {
  isOverCap, lightestModel, loadMixCap, saveMixCap, teamMixTotal, teamMixTracks, type MixCap, type MixTrack,
} from "@/lib/team-mix";
import { formatTokens } from "@/lib/usage";
import type { AppState, Bot, ModelSelection } from "@/state/store";
import { BotAvatar } from "./Avatar";

/** One track: the agent's measured share as a meter, the fader as its cap.
 * Dragging the cap under the agent's share puts the track in the red and the
 * agent moves to the lightest model its engine offers, on its own; raising
 * the cap back restores the model it ran before. No lighter model on the
 * engine, no silent switch: the track offers the model picker instead. */
function MixerTrack({ track, cap, light, hideModel, hideCapLabel, onCap, onChooseModel }: {
  track: MixTrack;
  cap: MixCap;
  light: { id: string; label: string } | undefined;
  /** Every track runs the same model: the header names it once, the track drops the repeat. */
  hideModel?: boolean;
  /** Every track shares one cap: the header names it once, the track keeps its fader and value. */
  hideCapLabel?: boolean;
  onCap: (nextPct: number) => void;
  onChooseModel?: () => void;
}) {
  const { bot } = track;
  const over = isOverCap(track, cap.capPct);
  return (
    <div data-team-mix-track={bot.id} data-team-mix-over={over ? "" : undefined} className="flex flex-col gap-2 px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2">
        <BotAvatar bot={bot} state="happy" size={32} motion="none" motionKey={0} animated={false} />
        <span className="min-w-0 flex-1">
          <span dir="auto" className="block truncate text-[13px] font-medium leading-[18px] text-ink">{bot.name}</span>
          <span className="block truncate text-[12px] leading-4 text-ink-tertiary">
            {t("team.mix.tokens", { count: formatTokens(track.tokens) })}
            {track.modelLabel && !hideModel ? ` · ${track.modelLabel}` : ""}
          </span>
        </span>
        <span className="shrink-0 text-[12px] font-medium leading-4 tabular-nums text-ink-secondary">
          {Math.round(track.share * 100)}%
        </span>
      </div>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-ink/[0.08]">
        <div className={cn("h-full rounded-full", over ? "bg-danger" : "bg-success")} style={{ width: `${Math.round(track.share * 100)}%` }} />
      </div>
      <div className="flex items-center gap-2">
        {!hideCapLabel && <span className="shrink-0 text-[12px] font-medium leading-4 text-ink-secondary">{t("team.mix.capLabel")}</span>}
        <input type="range" min={0} max={100} step={5} value={cap.capPct}
          aria-label={t("team.mix.cap", { name: bot.name })}
          data-team-mix-fader={bot.id}
          onChange={(event) => onCap(Number(event.target.value))}
          className="h-12 min-w-0 flex-1 accent-[var(--color-accent)]" />
        <span className="w-10 shrink-0 text-end text-[12px] leading-4 tabular-nums text-ink-secondary">{cap.capPct}%</span>
      </div>
      {over && light && (
        <p className="text-[12px] font-medium leading-4 text-danger">{t("team.mix.over", { model: light.label })}</p>
      )}
      {over && !light && onChooseModel && (
        <button type="button" onClick={() => { tapHaptic(6); onChooseModel(); }}
          className="press-scale flex min-h-12 w-full items-center justify-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
          {t("team.mix.chooseModel")}
        </button>
      )}
    </div>
  );
}

/** The mixing desk, under the Team tab's status rows: one track per agent,
 * the fader its cap as a share of the team's measured usage. The store
 * stays with the caller — the panel renders without a provider in tests. */
export function TeamMixer({ bots, instances = [], onSetModel, onChooseModel }: {
  bots: readonly Bot[];
  instances?: AppState["instances"];
  onSetModel?: (bot: Bot, selection: ModelSelection) => void;
  onChooseModel?: () => void;
}) {
  const [caps, setCaps] = useState<Record<string, MixCap>>(() => {
    const next: Record<string, MixCap> = {};
    for (const bot of bots) next[bot.id] = loadMixCap(globalThis.localStorage, bot.id);
    return next;
  });
  const tracks = useMemo(() => teamMixTracks(bots, (bot) => {
    const selection = bot.modelSelection;
    if (!selection) return null;
    const options = instances.find((candidate) => candidate.instanceId === selection.instanceId)?.models.options;
    return options?.find((option) => option.id === selection.model)?.label ?? selection.model;
  }), [bots, instances]);
  const total = teamMixTotal(tracks);
  /** One model for the whole desk: name it once in the header, not on every track. */
  const sharedModel = tracks.length > 1 && tracks.every((track) => track.modelLabel && track.modelLabel === tracks[0]!.modelLabel)
    ? tracks[0]!.modelLabel!
    : null;
  /** One cap for the whole desk: name it once in the header; each track keeps its fader and value. */
  const sharedCap = tracks.length > 1 && tracks.every((track) => (caps[track.bot.id]?.capPct ?? 100) === (caps[tracks[0]!.bot.id]?.capPct ?? 100))
    ? (caps[tracks[0]!.bot.id]?.capPct ?? 100)
    : null;

  const changeCap = (track: MixTrack, nextPct: number) => {
    const bot = track.bot;
    const prev = caps[bot.id] ?? { capPct: 100 };
    if (prev.capPct === nextPct) return;
    const wasOver = isOverCap(track, prev.capPct);
    const nowOver = isOverCap(track, nextPct);
    tapHaptic(!wasOver && nowOver ? 20 : 6);
    let next: MixCap = { capPct: nextPct };
    const selection = bot.modelSelection;
    if (selection && onSetModel) {
      if (!wasOver && nowOver) {
        const options = instances.find((candidate) => candidate.instanceId === selection.instanceId)?.models.options;
        const light = lightestModel(options);
        if (light && selection.model !== light.id) {
          onSetModel(bot, { instanceId: selection.instanceId, model: light.id });
          next = { capPct: nextPct, prevModel: selection };
        }
      } else if (wasOver && !nowOver && prev.prevModel) {
        onSetModel(bot, prev.prevModel);
      }
    }
    saveMixCap(globalThis.localStorage, bot.id, next);
    setCaps((current) => ({ ...current, [bot.id]: next }));
  };

  return (
    <section data-team-mix="" aria-label={t("team.mix.title")} className="border-t border-hairline pt-2">
      <div className="px-3 pb-1 pt-1">
        <h3 className="text-[13px] font-medium leading-[18px] text-ink">{t("team.mix.title")}</h3>
        <p className="text-[12px] leading-4 text-ink-tertiary">
          {total > 0
            ? `${t("team.mix.subtitle")} · ${t("team.mix.tokens", { count: formatTokens(total) })}`
            : t("team.mix.empty")}
        </p>
        {sharedModel && (
          <p data-team-mix-shared-model="" className="text-[12px] leading-4 text-ink-tertiary">{t("team.mix.sharedModel", { model: sharedModel })}</p>
        )}
        {sharedCap !== null && (
          <p data-team-mix-shared-cap="" className="text-[12px] leading-4 text-ink-tertiary">{t("team.mix.sharedCap", { pct: sharedCap })}</p>
        )}
      </div>
      <div className="divide-y divide-hairline">
        {tracks.map((track) => {
          const selection = track.bot.modelSelection;
          const options = selection
            ? instances.find((candidate) => candidate.instanceId === selection.instanceId)?.models.options
            : undefined;
          return (
            <MixerTrack key={track.bot.id} track={track} cap={caps[track.bot.id] ?? { capPct: 100 }}
              light={lightestModel(options)} hideModel={sharedModel !== null} hideCapLabel={sharedCap !== null}
              onCap={(nextPct) => changeCap(track, nextPct)}
              onChooseModel={onChooseModel} />
          );
        })}
      </div>
    </section>
  );
}
