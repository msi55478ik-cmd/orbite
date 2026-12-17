/** The team's mixing desk (INV-05): one track per agent, the fader its cap as a
 * share of the team's measured usage. The usage is real — TaskUsage summed
 * over the bot's threads — and the cap is the chef's own setting, kept in
 * localStorage like the team plan. There is no monthly free quota in the
 * app's data, so the shares are of the measured total, not of a monthly
 * allowance; the copy says so. */
import type { Bot, ModelSelection } from "@/state/store";
import { botUsage } from "./usage";

export interface MixTrack {
  bot: Bot;
  tokens: number;
  turns: number;
  share: number;
  modelLabel: string | null;
}

export function teamMixTracks(bots: readonly Bot[], modelLabel: (bot: Bot) => string | null): MixTrack[] {
  const tracks = bots
    .filter((bot) => !bot.hidden)
    .map((bot) => {
      const usage = botUsage(bot);
      return { bot, tokens: usage.input + usage.output, turns: usage.turns, share: 0, modelLabel: modelLabel(bot) };
    });
  const total = tracks.reduce((sum, track) => sum + track.tokens, 0);
  for (const track of tracks) track.share = total > 0 ? track.tokens / total : 0;
  return tracks;
}

export function teamMixTotal(tracks: readonly MixTrack[]): number {
  return tracks.reduce((sum, track) => sum + track.tokens, 0);
}

export interface MixCap {
  capPct: number;
  prevModel?: ModelSelection;
}

export const TEAM_MIX_STORAGE_PREFIX = "omb-team-mix:v1:";

export function mixCapKey(botId: string): string {
  return `${TEAM_MIX_STORAGE_PREFIX}${botId}`;
}

export function parseMixCap(value: unknown): MixCap | null {
  if (!value || typeof value !== "object") return null;
  const cap = value as MixCap;
  if (typeof cap.capPct !== "number" || !Number.isFinite(cap.capPct) || cap.capPct < 0 || cap.capPct > 100) return null;
  if (cap.prevModel !== undefined) {
    const prev = cap.prevModel;
    if (!prev || typeof prev !== "object" || typeof prev.instanceId !== "string" || typeof prev.model !== "string") return null;
  }
  return { capPct: cap.capPct, ...(cap.prevModel ? { prevModel: cap.prevModel } : {}) };
}

type CapStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function loadMixCap(storage: CapStorage | undefined, botId: string): MixCap {
  if (!storage || !botId) return { capPct: 100 };
  try {
    const raw = storage.getItem(mixCapKey(botId));
    if (!raw) return { capPct: 100 };
    return parseMixCap(JSON.parse(raw) as unknown) ?? { capPct: 100 };
  } catch {
    return { capPct: 100 };
  }
}

export function saveMixCap(storage: CapStorage | undefined, botId: string, cap: MixCap): void {
  if (!storage || !botId) return;
  try {
    storage.setItem(mixCapKey(botId), JSON.stringify(cap));
  } catch {
    // A full or unavailable store leaves the in-memory cap in place.
  }
}

export function isOverCap(track: MixTrack, capPct: number): boolean {
  return track.tokens > 0 && track.share * 100 > capPct;
}

/** The lightest model the instance offers: the Haiku tier of the Claude
 * family — the fake engine's default and the server's fallback when a turn
 * cannot run on the chosen model. Nothing lighter is identifiable, so the
 * caller falls back to opening the model picker. */
export function lightestModel(options: readonly { id: string; label: string }[] | undefined): { id: string; label: string } | undefined {
  return options?.find((option) => /haiku/i.test(option.id));
}
