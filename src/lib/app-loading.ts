import type { LocaleKey } from "@/locales";

/** What the main area says while there is no chat to show. `hydrated`: the bots have loaded at least once; `updating`:
 * the window just reloaded My Cloud's page for its newer version (the desktop app says so as the page loads);
 * `developer`: a developer's build, the only one that names the command which starts a server. "No bots yet" only once
 * the bots have loaded and there are none. Once the server answers, the line moves on to loading the bots: the wait
 * narrates its stage instead of holding one sentence. */
export function loadingLine({ connected, hydrated, updating = window.ogb?.home?.updating === true, developer }: {
  connected: boolean; hydrated: boolean; updating?: boolean; developer: boolean;
}): { text: LocaleKey; busy: boolean; command: boolean } {
  if (connected && hydrated) return { text: "app.loading.noBots", busy: false, command: false };
  if (updating && !hydrated) return { text: "app.loading.updating", busy: true, command: developer && !connected };
  return { text: connected ? "app.loading.loadingBots" : "app.loading.connecting", busy: true, command: developer && !connected };
}
