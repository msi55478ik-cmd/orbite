import type { MausState } from "@/lib/mascot";

export const MASCOT_IDS = ["jules", "mariner", "astra", "opal", "stitch", "whisk", "todd", "jojo"] as const;

export type MascotId = (typeof MASCOT_IDS)[number];

export const MASCOT_STATES = ["idle", "tap", "celebrate", "think", "sleep", "alert"] as const;

export type MascotState = (typeof MASCOT_STATES)[number];

export interface MascotInfo {
  name: string;
  role: string;
  body: string;
  color: string;
}

export const MASCOTS = {
  jules: { name: "Jules", role: "Chef d'orchestre", body: "blob", color: "#1F8BF3" },
  mariner: { name: "Mariner", role: "Navigateur", body: "hexagon", color: "#EE3F3A" },
  astra: { name: "Astra", role: "Éclaireuse", body: "circle", color: "#0FA14E" },
  opal: { name: "Opal", role: "Artisane du détail", body: "diamond", color: "#E58600" },
  stitch: { name: "Stitch", role: "Couturière du code", body: "squircle", color: "#3D63F2" },
  whisk: { name: "Whisk", role: "Cuisinier rapide", body: "capsule", color: "#0B6637" },
  todd: { name: "Todd", role: "Bâtisseur", body: "drop", color: "#36A95E" },
  jojo: { name: "Jojo", role: "Joie de l'équipe", body: "shield", color: "#EC4899" },
} as const satisfies Record<MascotId, MascotInfo>;

/** Height over width of the animated frame: the viewBox keeps headroom above the body for the celebrate jump. */
export const MASCOT_ASPECT = 306.541 / 258.541;

const BY_BODY = new Map<string, MascotId>(MASCOT_IDS.map((id) => [MASCOTS[id].body, id]));

/** The animated mascot wearing a MausBot body, or null for bodies with no animated twin (cursor, star, carved, objects). */
export function mascotFromBody(body: string | null | undefined): MascotId | null {
  return body ? BY_BODY.get(body) ?? null : null;
}

/** The animated mascot of a bot, by its worn body first, then by its Orbite name; null keeps CursorAvatar in charge. */
export function mascotForBot(bot: { name?: string | null; mascotBody?: string | null }): MascotId | null {
  const byBody = mascotFromBody(bot.mascotBody);
  if (byBody) return byBody;
  const name = bot.name?.trim().toLowerCase();
  return name && (MASCOT_IDS as readonly string[]).includes(name) ? (name as MascotId) : null;
}

const FROM_MAUS_STATE = {
  sleeping: "sleep",
  waking: "idle",
  idle: "idle",
  listening: "idle",
  thinking: "think",
  searching: "think",
  working: "think",
  excited: "celebrate",
  surprised: "celebrate",
  suspicious: "think",
  angry: "idle",
  drowsy: "sleep",
  happy: "celebrate",
  curious: "idle",
  confused: "think",
  bored: "sleep",
  proud: "celebrate",
  shy: "idle",
  sad: "idle",
  laughing: "celebrate",
  scared: "idle",
  playful: "celebrate",
  celebrate: "celebrate",
  orbit: "idle",
  radar: "think",
  progress: "think",
  spawning: "think",
  humming: "think",
  loading: "think",
  dictating: "think",
  sending: "think",
  receiving: "think",
  uploading: "think",
  writing: "think",
  notifying: "idle",
  alerting: "idle",
  bouncing: "celebrate",
  dragging: "idle",
  "powering-down": "sleep",
} as const satisfies Record<MausState, MascotState>;

/** The animated state nearest a CursorAvatar state; the five animated states have no angry, sad, scared, shy or orbit twin. */
export function mascotStateFromMausState(state: MausState): MascotState {
  return FROM_MAUS_STATE[state];
}

const STATE_WORDS_FR = {
  idle: "au repos",
  tap: "réagit au toucher",
  celebrate: "célèbre",
  think: "réfléchit",
  sleep: "dort",
  alert: "en alerte",
} as const satisfies Record<MascotState, string>;

/** French accessible name of a mascot in a state, for the `label` prop when the mascot carries meaning. */
export function mascotLabelFr(mascot: MascotId, state: MascotState): string {
  return `${MASCOTS[mascot].name}, mascotte Orbite, ${STATE_WORDS_FR[state]}`;
}

/** French accessible name of a tappable mascot: the action first, as a button name should read. */
export function mascotTapLabelFr(mascot: MascotId): string {
  return `Toucher ${MASCOTS[mascot].name}, mascotte Orbite`;
}
