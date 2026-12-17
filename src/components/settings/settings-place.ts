import { pageIsThisComputer } from "@/lib/companion-bridge";
import { t } from "@/lib/i18n";
import { useStoreSelector } from "@/state/store-select";
import { useWindowPlace, windowPlaceName } from "../WindowPlaceTitle";

export type PlaceKind = "computer" | "cloud" | "team" | "server";

export interface SettingsPlace {
  name: string;
  kind: PlaceKind;
  color: string | null;
  /** a renamed workspace of this computer's own draws its initials */
  named: boolean;
}

/** The place on screen as Settings names it: the same name as the rail and the title bar, This computer by default. */
export function useSettingsPlace(): SettingsPlace {
  const config = useStoreSelector((state) => state.config);
  const place = useWindowPlace();
  const team = config?.team?.name;
  if (pageIsThisComputer()) {
    const name = place ? windowPlaceName(place, undefined) : t("rail.thisComputer");
    return { name, kind: "computer", color: place?.color ?? null, named: Boolean(place?.profileName) };
  }
  if (config?.cloudHome) {
    const name = place ? windowPlaceName(place, team) : team || t("cloudSetup.myCloud");
    return { name, kind: team ? "team" : "cloud", color: place?.color ?? null, named: true };
  }
  const name = place?.name || (typeof location === "undefined" ? "" : location.host) || t("rail.thisComputer");
  // A browser pointed at its own machine names the place by its address (127.0.0.1:5201): the address is the
  // loopback, so the place is this computer, and Settings names it that way instead of the raw host.
  const local = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(name);
  return { name: local ? t("rail.thisComputer") : name, kind: local ? "computer" : "server", color: place?.color ?? null, named: !local };
}

