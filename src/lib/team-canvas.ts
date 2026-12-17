import type { TeamMapBot, TeamMapSection } from "./team-map";

export interface Point { x: number; y: number }
export interface View extends Point { scale: number }
export interface Tile extends Point { key: string; width: number; height: number }

export const CARD_WIDTH = 236;
export const CARD_HEIGHT = 126;
/** A card without a footer (no status line, no model line): the button alone. */
export const CARD_HEIGHT_COMPACT = 82;
export const GAP = 16;
export const TEAM_PADDING = 20;
export const HEADER_HEIGHT = 64;
/** Height of the lane arrow row the canvas draws between a team's chiefs and its members on a narrow screen. */
export const NARROW_ARROW_HEIGHT = 24;
export const COMPUTER_DRAG_TYPE = "application/x-omb-computer";

export function orderBots<T extends { id: string }>(bots: T[], order: string[] = []): T[] {
  const rank = new Map(order.map((id, index) => [id, index]));
  return [...bots].sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity));
}

export function reorderBot(bots: { id: string }[], botId: string, insertionIndex: number): string[] {
  const ids = bots.map((bot) => bot.id);
  if (!ids.includes(botId)) return ids;
  const remaining = ids.filter((id) => id !== botId);
  remaining.splice(Math.max(0, Math.min(remaining.length, insertionIndex)), 0, botId);
  return remaining;
}

export function parseBotOrders(raw: string | null): Record<string, string[]> {
  try {
    const parsed: unknown = JSON.parse(raw ?? "null");
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).flatMap(([key, value]) => Array.isArray(value)
      ? [[key, [...new Set(value.filter((id): id is string => typeof id === "string" && id.length > 0))]]]
      : []));
  } catch {
    return {};
  }
}

/** A team's box on the map. Card heights come from the caller: a card with a footer is CARD_HEIGHT tall, one
 * without is CARD_HEIGHT_COMPACT — sizing every lane at CARD_HEIGHT leaves up to a card of dead space per lane
 * below the last card, which the pan clamp then anchors on. */
export function teamSize(
  section: TeamMapSection,
  narrow = false,
  cardHeight: (bot: TeamMapBot) => number = () => CARD_HEIGHT,
): { width: number; height: number } {
  const hierarchy = section.chiefs.length > 0 && section.members.length > 0;
  const rows = hierarchy
    ? Math.max(section.chiefs.length, section.members.length)
    : Math.max(1, section.chiefs.length + section.members.length);
  if (narrow && hierarchy) {
    const lanes = [...section.chiefs, ...section.members];
    const lanesHeight = lanes.length
      ? lanes.reduce((sum, bot) => sum + cardHeight(bot), 0) + (lanes.length - 1) * GAP
      : CARD_HEIGHT;
    return {
      width: CARD_WIDTH + TEAM_PADDING * 2,
      height: HEADER_HEIGHT + TEAM_PADDING + lanesHeight + NARROW_ARROW_HEIGHT + GAP,
    };
  }
  let body = 0;
  for (let row = 0; row < rows; row++) {
    const pair = [section.chiefs[row], section.members[row]].filter((bot) => bot !== undefined);
    body += pair.length ? Math.max(...pair.map((bot) => cardHeight(bot))) : CARD_HEIGHT;
  }
  body += (rows - 1) * GAP;
  return {
    width: CARD_WIDTH * (hierarchy ? 2 : 1) + TEAM_PADDING * 2 + (hierarchy ? 40 : 0),
    height: HEADER_HEIGHT + TEAM_PADDING + body,
  };
}

export function layoutTeams(
  sections: TeamMapSection[],
  positions: Record<string, Point>,
  options: { sizes?: ReadonlyArray<{ width: number; height: number }>; columns?: number } = {},
): Tile[] {
  const sizes = options.sizes ?? sections.map((section) => teamSize(section));
  const columns = Math.max(1, Math.floor(options.columns ?? 2));
  const columnX = [40];
  for (let column = 1; column < columns; column++) {
    const previous = Math.max(0, ...sizes.filter((_, index) => index % columns === column - 1).map((size) => size.width));
    columnX.push(columnX[column - 1] + previous + 56);
  }
  let y = 40;
  return sections.map((section, index) => {
    if (index > 0 && index % columns === 0) {
      y += Math.max(...sizes.slice(index - columns, index).map((size) => size.height)) + 56;
    }
    const saved = Object.hasOwn(positions, section.key) ? positions[section.key] : undefined;
    return {
      key: section.key,
      x: saved?.x ?? columnX[index % columns],
      y: saved?.y ?? y,
      ...sizes[index],
    };
  });
}

export function fitTeams(tiles: Tile[], width: number, height: number, narrow = false): View {
  if (!tiles.length) return { x: 0, y: 0, scale: 1 };
  const left = Math.min(...tiles.map((tile) => tile.x));
  const top = Math.min(...tiles.map((tile) => tile.y));
  const contentWidth = Math.max(...tiles.map((tile) => tile.x + tile.width)) - left;
  const contentHeight = Math.max(...tiles.map((tile) => tile.y + tile.height)) - top;
  if (narrow) {
    const scale = Math.min(1, (width - 32) / contentWidth);
    return {
      x: (width - contentWidth * scale) / 2 - left * scale,
      y: 16 - top * scale,
      scale,
    };
  }
  const scale = Math.max(0.3, Math.min(1, (width - 80) / contentWidth, (height - 80) / contentHeight));
  return {
    x: (width - contentWidth * scale) / 2 - left * scale,
    y: (height - contentHeight * scale) / 2 - top * scale,
    scale,
  };
}

export function zoomAt(view: View, nextScale: number, point: Point): View {
  const ratio = nextScale / view.scale;
  return {
    x: point.x - (point.x - view.x) * ratio,
    y: point.y - (point.y - view.y) * ratio,
    scale: nextScale,
  };
}

/** The model a section reads as one: the most frequent of its cards' models, or null when they all agree (or the
 * section is empty). A card shows its model only when it differs from this reference. */
export function sectionModelReference(models: readonly string[]): string | null {
  const distinct = [...new Set(models)];
  if (distinct.length <= 1) return null;
  const counts = new Map<string, number>();
  for (const model of models) counts.set(model, (counts.get(model) ?? 0) + 1);
  return distinct.sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0))[0] ?? null;
}

/** Keeps a panned map readable: the world's bottom edge never slides under the floating composer (bottomInset),
 * so the last card can always be brought fully into view. A world shorter than the space above the composer is left
 * where the fit put it. Only the vertical pan is clamped; the horizontal pan stays free. */
export function clampMapView(view: View, tiles: Tile[], width: number, height: number, bottomInset: number): View {
  if (!tiles.length || bottomInset <= 0 || width <= 0 || height <= 0) return view;
  const top = Math.min(...tiles.map((tile) => tile.y));
  const bottom = Math.max(...tiles.map((tile) => tile.y + tile.height));
  if ((bottom - top) * view.scale <= height - bottomInset - 32) return view;
  const minY = height - bottomInset - 16 - bottom * view.scale;
  const maxY = 16 - top * view.scale;
  return { ...view, y: Math.min(maxY, Math.max(minY, view.y)) };
}

export function parsePositions(raw: string | null): Record<string, Point> {
  try {
    const parsed: unknown = JSON.parse(raw ?? "null");
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).flatMap(([key, value]) => {
      if (value === null || typeof value !== "object" || Array.isArray(value)) return [];
      const { x, y } = value;
      return typeof x === "number" && Number.isFinite(x) && Math.abs(x) < 100_000 &&
        typeof y === "number" && Number.isFinite(y) && Math.abs(y) < 100_000
        ? [[key, { x, y }]]
        : [];
    }));
  } catch {
    return {};
  }
}
