import { Fragment, useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, RefreshCw, Search, TriangleAlert, X } from "lucide-react";
import { api, type Bot, type InstanceInfo } from "@/state/store";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { glassPopupFrameStyle } from "@/lib/glass-popup";
import { useSheetDrag } from "@/lib/sheet-drag";
import { activeLocale, intlLocale, t } from "@/lib/i18n";
import type { LocaleKey } from "@/locales";
import { readCachedInventory } from "@/lib/connected-apps-cache";
import { connectorStatusMemory, ownAppsPossible, preloadConnectedApps, rememberConnectorStatus } from "@/lib/connected-apps";
import { reserveConnectionPage, type PendingAuthorization } from "@/lib/connector-oauth";
import { mcpSignInLink } from "@/lib/mcp-sign-in";
import { pollConnector } from "@/lib/connector-poll";
import { connectorConnect } from "@/lib/product-events";
import { managedConnectorUnavailableReason } from "../../shared/connector-availability";
import { isConnectorToolGrantShape } from "@/lib/connector-grants";
import {
  accountAliasTaken,
  connectedInventoryCopy,
  hasActiveConnection,
  requiresAccountAlias,
  type ConnectorAccount,
  type ConnectorInventoryPhase,
  type ConnectorStatus,
} from "@/lib/connector-status";
import { appCategoryLabel, catalogSections, connectorDescription, listedConnection, rankCategories, withConnectedCards } from "@/lib/app-catalog";
import { McpServersPanel } from "./McpServersPanel";
import { ComposioDashboardBanner } from "./ComposioDashboardBanner";
import { composioAppName } from "./keys/ComposioUsers";
import { HOSTED_MCP_APPS, mcpServerConnected, ownMcpServer, type HostedApp, type HostedConnections } from "@/lib/hosted-mcp-apps";
import { isRemoteMcpListing, type McpServerListing } from "./mcp-draft";
import { useSuggestedApps } from "@/lib/app-suggestions";
import { matchesCatalogSearch } from "../../shared/app-suggestions";
import { EmailCard } from "./EmailCard";
import { PostizCard } from "./PostizCard";
import { POSTIZ_CATALOG_CARD, POSTIZ_SEARCH } from "@/lib/postiz";
import { X_CARD_SEARCH, XCard } from "./XCard";
import { GITHUB_CARD_SEARCH, GithubAppCard } from "./github/GithubAppCard";
import { useGithubConnected, useGithubShown } from "@/lib/github-sign-in";
import { useAdvancedMode } from "@/lib/interface-mode";
import { mergeCompleteConnectorStatus, mergeCurrentConnectorStatus, onlyLatestConnectorResponses } from "@/lib/connector-status-merge";
import { openBotSettings } from "./bot-panel/panel-link";
import { openKeySettings } from "./keys/key-focus";
import { lacksAdminScope } from "@/lib/admin-scope";
import { SavedKeysReset } from "./SavedKeysReset";
import { botAppScope } from "@/lib/bot-app-access";
import { AppGrantPrompt, botsForApps, useAppGrants } from "./AppGrantPrompt";
import { ConfirmDialog } from "./ConfirmDialog";
import { ServiceIcon, type ToolkitCard } from "./ServiceIcon"; import { AppsSection } from "./AppsSection";
import { AppTile, tileStanding, useTileActions, type ConnectWhom } from "./AppTile";
import { MausAvatar } from "./Avatar";
import { appCatalogMemory, loadAppCatalog, onAppCatalog, type AppCatalog, type CatalogPagination, type ConnectorSetup } from "@/lib/app-catalog-cache";
export { ServiceIcon, type ToolkitCard } from "./ServiceIcon";

export { preloadConnectedApps, type ConnectorInventory } from "@/lib/connected-apps";

const connectedOnlyCard = (slug: string): ToolkitCard => ({ slug, label: composioAppName(slug), blurb: "", logo: null, domain: null });

export function disconnectAccountConfirmation(
  service: string,
  account: { id: string; alias?: string },
) {
  const identity = account.alias ? `“${account.alias}” (${account.id})` : `“${account.id}”`;
  return t("connectors.disconnectConfirm", { identity, service });
}

export function botsWithLimitedServiceTools(bots: Bot[], instances: InstanceInfo[], slug: string): Bot[] {
  return bots.filter((bot) => {
    if (bot.hidden || bot.composio === false) return false;
    if (!instances.find((instance) => instance.instanceId === bot.modelSelection.instanceId)
      ?.capabilities?.composioMcp) return false;
    const record: unknown = bot.connectorTools;
    if (!record || typeof record !== "object" || Array.isArray(record)) return false;
    const grant = (record as Record<string, unknown>)[slug];
    if (grant === undefined) return true;
    return !isConnectorToolGrantShape(grant) || grant.tools !== "*";
  });
}

/** Whether a hosted app's card shows: it matches the search, and the filter is All, or Connected and it isn't known to be
 * disconnected (unknown while its servers load). */
export function hostedShown(app: HostedApp, search: string, filter: AppsFilter, connected: HostedConnections | null): boolean {
  const matches = !search || `${app.label} ${app.keywords} ${t(app.description)}`.toLowerCase().includes(search.toLowerCase().trim());
  return matches && (filter === "all" || (filter === "connected" && connected?.[app.id] !== false) || (filter === "available" && connected?.[app.id] !== true));
}

export type { CatalogPagination, ConnectorSetup } from "@/lib/app-catalog-cache";

export function connectorSetupNotice(state: {
  configured: boolean;
  stale: boolean;
  setup: ConnectorSetup | undefined;
  remoteClient: boolean;
}): { key: LocaleKey; tone: "info" | "warning" } | null {
  if (state.configured || state.stale) return null;
  if (state.setup === "needs-setup") {
    return { key: state.remoteClient ? "connectors.setupNeededRemote" : "connectors.setupNeeded", tone: "info" };
  }
  return { key: "connectors.notConfigured", tone: "warning" };
}

export type AppsFilter = "all" | "connected" | "available" | "mcp";


export { USED_BY_AVATAR_SIZE } from "./AppTile";

const NO_BOTS: readonly Bot[] = [];
/** A config frame brings the policy as a new object each time; the tiles get the one they have while it says the same. */
const sameJson = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

export function botsUsingService(bots: Bot[], instances: InstanceInfo[], slug: string): Bot[] {
  return botsForApps(bots, instances).filter((bot) => botAppScope(bot, slug) !== null);
}

export function PluginsPanel() {
  const surface = useStoreSelector((state) => state.pluginsSurface);
  const bots = useStoreSelector((state) => state.bots);
  const instances = useStoreSelector((state) => state.instances);
  const policy = useStoreSelector((state) => state.config?.managedPolicy, sameJson);
  const teamName = useStoreSelector((state) => state.config?.team?.name ?? null);
  const forYou = useStoreSelector((state) => Boolean(state.config?.composio?.personal && !state.config.composio.personal.held && !state.config.composio.personal.choose));
  const dispatch = useStoreDispatch();
  const remoteClient = window.ogb?.remoteClient?.active === true;
  const dialogRef = useRef<HTMLDivElement>(null);
  const [cards, setCards] = useState<ToolkitCard[] | null>(() => appCatalogMemory()?.cards ?? null);
  const [source, setSource] = useState<"api" | "curated">(() => appCatalogMemory()?.source ?? "curated");
  const [pagination, setPagination] = useState<CatalogPagination | null>(() => appCatalogMemory()?.pagination ?? null);
  const [configured, setConfigured] = useState(() => appCatalogMemory()?.configured ?? false);
  const [mode, setMode] = useState<AppCatalog["mode"]>(() => appCatalogMemory()?.mode ?? "unavailable");
  const [setup, setSetup] = useState<ConnectorSetup | undefined>(() => appCatalogMemory()?.setup);
  const [status, setStatus] = useState<Record<string, ConnectorStatus>>(
    () => connectorStatusMemory()?.services ?? readCachedInventory()?.services ?? {},
  );
  const [stale, setStale] = useState(
    connectorStatusMemory()?.authoritative === false,
  );
  const [pendingUrls, setPendingUrls] = useState<Record<string, PendingAuthorization>>({});
  const [aliasSlug, setAliasSlug] = useState<string | null>(null);
  const [aliasDraft, setAliasDraft] = useState("");
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [inventoryPhase, setInventoryPhase] = useState<ConnectorInventoryPhase>(
    connectorStatusMemory() === null ? "loading" : "ready",
  );
  const [error, setError] = useState<string | { key: LocaleKey } | null>(null);
  const [typed, setSearch] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<"marketplace" | "connected" | "available">("marketplace");
  const [hostedConnected, setHostedConnected] = useState<HostedConnections | null>(null);
  const [cardsRefresh, setCardsRefresh] = useState(0);
  // Appended after the older state so tests that seed state by call order keep their indices.
  const [xConnected, setXConnected] = useState<boolean | null>(null);
  const [postizConnected, setPostizConnected] = useState<boolean | null>(null);
  const [emailConnected, setEmailConnected] = useState<boolean | null>(null);
  const [mcpServers, setMcpServers] = useState<McpServerListing[]>([]);
  const githubSignedIn = useGithubConnected(); const githubShown = useGithubShown();
  const advanced = useAdvancedMode();

  const disconnectingRef = useRef<{ slug: string; label: string; account: ConnectorAccount } | null>(null);
  const polls = useRef(new Map<string, () => void>());
  const statusGenerations = useRef(new Map<string, number>());
  const latestStatusRequests = useRef(new Map<string, number>());
  const opening = useRef<ReturnType<typeof reserveConnectionPage> | null>(null);
  const reconnecting = useRef(new Set<string>());

  /** A connection that finished or failed since a request no newer than this one no longer needs its sign-in page. */
  const forgetSettledUrls = (services: Record<string, ConnectorStatus>, requestGenerations: ReadonlyMap<string, number>) => {
    const settled = Object.entries(services).filter(([slug, state]) => (statusGenerations.current.get(slug) ?? 0) === (requestGenerations.get(slug) ?? 0)
      && ((state.connected && !state.pending) || /^(expired|failed)$/i.test(state.status ?? ""))).map(([slug]) => slug);
    if (settled.length) setPendingUrls((current) => settled.some((slug) => current[slug]) ? Object.fromEntries(Object.entries(current).filter(([slug]) => !settled.includes(slug))) : current);
  };
  const refreshStatus = useCallback((slugs: string[]): Promise<Record<string, ConnectorStatus>> => {
    if (!slugs.length) return Promise.resolve({});
    const requestGenerations = new Map(slugs.map((slug) => [slug, statusGenerations.current.get(slug) ?? 0]));
    const requestIds = new Map(slugs.map((slug) => {
      const requestId = (latestStatusRequests.current.get(slug) ?? 0) + 1;
      latestStatusRequests.current.set(slug, requestId);
      return [slug, requestId];
    }));
    return api(`/api/connectors?services=${slugs.join(",")}`)
      .then((r) => {
        const services = onlyLatestConnectorResponses(
          r.services ?? {},
          latestStatusRequests.current,
          requestIds,
        );
        // A one-service poll must not erase other apps' state, and a request older than Connect must not erase the
        // newer INITIATED state.
        setStatus((current) => mergeCurrentConnectorStatus(
          current,
          services,
          statusGenerations.current,
          requestGenerations,
        ));
        forgetSettledUrls(services, requestGenerations);
        return services;
      })
      .catch(() => ({}));
  }, []);

  const refreshConnectedStatus = useCallback((force = false): Promise<Record<string, ConnectorStatus>> => {
    const requestGenerations = new Map(statusGenerations.current);
    setRefreshing(true);
    return preloadConnectedApps(force)
      .then(({ services, authoritative, refused }) => {
        setStale(!authoritative);
        if (refused) setError({ key: "connectors.adminOnly" });
        setStatus((current) => mergeCompleteConnectorStatus(
          current,
          services,
          statusGenerations.current,
          requestGenerations,
          authoritative,
        ));
        forgetSettledUrls(services, requestGenerations);
        return services;
      })
      .finally(() => setRefreshing(false));
  }, []);

  const loadConnectionInventory = useCallback((force = false) => {
    const hadCachedInventory = connectorStatusMemory() !== null;
    if (!hadCachedInventory) setInventoryPhase("loading");
    setError(null);
    return refreshConnectedStatus(force)
      .then((services) => {
        setInventoryPhase("ready");
        return services;
      })
      .catch((cause) => {
        if (!hadCachedInventory) setInventoryPhase("error");
        setError(cause instanceof Error ? cause.message : String(cause));
        return {};
      });
  }, [refreshConnectedStatus]);

  useEffect(() => () => {
    opening.current?.cancel();
    opening.current = null;
    for (const stop of polls.current.values()) stop();
    polls.current.clear();
  }, []);
  const appGrants = useAppGrants({ status, emailConnected, inventoryReady: inventoryPhase === "ready" && !stale });

  useEffect(() => {
    if (inventoryPhase !== "ready") return;
    rememberConnectorStatus(status, !stale);
  }, [inventoryPhase, stale, status]);

  useEffect(() => {
    let alive = true;
    void loadConnectionInventory();
    const stop = onAppCatalog((r) => {
      setCards(r.cards);
      setSource(r.source);
      setPagination(r.pagination);
      setConfigured(r.configured);
      setMode(r.mode);
      setSetup(r.setup);
    });
    loadAppCatalog().catch((e) => {
      if (!alive) return;
      setCards((current) => current ?? []);
      setError(lacksAdminScope(e) ? { key: "connectors.adminOnly" } : e.message);
    });
    return () => {
      alive = false;
      stop();
    };
  }, [loadConnectionInventory]);

  useEffect(() => {
    const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const focusable = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => element.getClientRects().length > 0);

    const controls = focusable();
    (controls.find((element) => element.matches("input")) ?? controls[0] ?? dialog)?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (disconnectingRef.current) return;
      if (event.key === "Escape") {
        event.preventDefault();
        dispatch({ type: "togglePlugins", open: false });
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const items = focusable();
      if (items.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0];
      const last = items.at(-1)!;
      if (!items.some((element) => element === document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      returnFocus?.focus();
    };
  }, [dispatch]);

  const { suggestions, picking, pick } = useSuggestedApps(cards !== null && configured && inventoryPhase === "ready", `${cardsRefresh}:${Object.keys(status).filter((slug) => status[slug]?.connected).sort().join()}`);
  const [moreBelow, setMoreBelow] = useState(0);
  const [disconnecting, setDisconnecting] = useState<{ slug: string; label: string; account: ConnectorAccount } | null>(null); disconnectingRef.current = disconnecting;
  const [whom, setWhom] = useState<ConnectWhom>("me");

  const openConnectUrl = async (url: string) => {
    if (opening.current) return;
    const launch = reserveConnectionPage();
    opening.current = launch;
    try {
      if (!await launch.open(url) && opening.current === launch) {
        setError({ key: "connectors.popupBlockedContinue" });
      }
    } finally {
      launch.cancel();
      if (opening.current === launch) opening.current = null;
    }
  };

  const startPolling = (slug: string, before: ConnectorStatus | undefined, firstConnection: boolean) => {
    polls.current.get(slug)?.();
    const stop = pollConnector(before, () => refreshStatus([slug]).then((services) => services[slug]), (result) => {
      if (polls.current.get(slug) === stop) polls.current.delete(slug);
      connectorConnect(slug, result);
      if (result === "connected" && firstConnection) appGrants.appConnected(slug, cards?.find((card) => card.slug === slug)?.label ?? slug);
    });
    polls.current.set(slug, stop);
  };

  /** A first connection from this app's open form, on a Team Cloud where it can be the admin's own: who it is for. */
  const whomFor = (slug: string) => teamName !== null && ownAppsPossible() && aliasSlug === slug && !hasActiveConnection(status[slug]) && !status[slug]?.accounts?.length;
  const connect = async (slug: string, alias?: string, replacing?: ConnectorAccount) => {
    if (busySlug || opening.current) return;
    const launch = reserveConnectionPage();
    opening.current = launch;
    statusGenerations.current.set(slug, (statusGenerations.current.get(slug) ?? 0) + 1);
    setBusySlug(slug);
    setError(null);
    if (replacing) reconnecting.current.add(slug);
    const firstConnection = !reconnecting.current.has(slug) && !hasActiveConnection(status[slug]);
    try {
      const createdAt = Date.now();
      if (replacing) await api(`/api/connectors/${slug}/accounts/${encodeURIComponent(replacing.id)}`, { method: "DELETE" });
      if (whomFor(slug)) await api("/api/team/connection-scopes", { method: "PUT", body: JSON.stringify({ kind: "app", id: slug, scope: whom === "me" ? "person" : "team" }) });
      const request: RequestInit = { method: "POST" };
      if (alias) request.body = JSON.stringify({ alias });
      const result = await api(`/api/connectors/${slug}/authorize`, request);
      if (opening.current !== launch) return;
      const url = mcpSignInLink(typeof result.url === "string" ? result.url : null);
      if (!url) throw new Error(t("connectors.invalidAuthorizationUrl"));
      setPendingUrls((current) => ({ ...current, [slug]: { url, createdAt } }));
      setStatus((current) => ({
        ...current,
        [slug]: {
          ...current[slug],
          connected: current[slug]?.connected ?? false,
          pending: true,
          status: "INITIATED",
        },
      }));
      setAliasSlug(null);
      setAliasDraft("");
      startPolling(slug, status[slug], firstConnection);
      if (!await launch.open(url) && opening.current === launch) {
        setError({ key: "connectors.popupBlockedContinue" });
      }
    } catch (e) {
      if (opening.current !== launch) return;
      const message = e instanceof Error ? e.message : String(e);
      if (requiresAccountAlias(message)) {
        setAliasSlug(slug);
        setAliasDraft("");
        setError({ key: "connectors.aliasNeeded" });
        void refreshStatus([slug]);
      } else {
        setError(accountAliasTaken(message) ? { key: "connectors.aliasTaken" } : message);
      }
    } finally {
      launch.cancel();
      if (opening.current === launch) {
        opening.current = null;
        setBusySlug(null);
      }
    }
  };

  const disconnectAccount = (slug: string, accountId: string) => {
    setBusySlug(slug);
    api(`/api/connectors/${slug}/accounts/${encodeURIComponent(accountId)}`, { method: "DELETE" })
      .then(() => refreshStatus([slug]))
      .catch((e) => setError(e.message))
      .finally(() => setBusySlug(null));
  };

  const search = useDeferredValue(typed);
  const shownCards = useMemo(() => cards ? withConnectedCards(cards, status, connectedOnlyCard) : null, [cards, status]);
  const matching = useMemo(() => (shownCards ?? []).filter((c) => (!managedConnectorUnavailableReason(mode, c.slug) || listedConnection(status[c.slug]))
    && matchesCatalogSearch(`${c.label} ${c.slug} ${connectorDescription(c)} ${(c.categories ?? []).join(" ")}`, search)), [shownCards, mode, status, search]);
  const isConnected = useCallback((slug: string) => listedConnection(status[slug]), [status]);
  const filter: AppsFilter = surface === "mcp" ? "mcp" : tab === "connected" ? "connected" : tab === "available" ? "available" : "all";
  const searching = search.trim().length > 0;
  /** A search covers the whole catalog, whichever view it was typed in. */
  const listing: AppsFilter = searching && filter === "connected" ? "all" : filter;
  const shownHosted = new Set(HOSTED_MCP_APPS.filter((app) => hostedShown(app, search, listing, hostedConnected)).map((app) => app.id));
  const showEmail = (!search || `email mail imap smtp mailbox ${t("email.description")}`.toLowerCase().includes(search.toLowerCase().trim())) && (listing === "all" || (listing === "connected" && emailConnected !== false) || (listing === "available" && emailConnected !== true));
  const showX = (!search || `${X_CARD_SEARCH} ${t("apps.x.description")}`.toLowerCase().includes(search.toLowerCase().trim())) && (listing === "all" || (listing === "connected" && xConnected !== false) || (listing === "available" && xConnected !== true));
  const showGithub = githubShown && (!search || `${GITHUB_CARD_SEARCH} ${t("githubSignIn.pitch")}`.toLowerCase().includes(search.toLowerCase().trim())) && (listing === "all" || (listing === "connected" && githubSignedIn === true) || (listing === "available" && githubSignedIn !== true));
  const showPostiz = (!search || `${POSTIZ_SEARCH} ${t("postiz.description")}`.toLowerCase().includes(search.toLowerCase().trim())) && (listing === "all" || (listing === "connected" && postizConnected !== false) || (listing === "available" && postizConnected !== true));
  const activeApp = useCallback((slug: string) => hasActiveConnection(status[slug]), [status]);
  const signedOut = useMemo(() => listing === "connected" ? matching.filter((card) => isConnected(card.slug) && !activeApp(card.slug)) : [], [listing, matching, isConnected, activeApp]);
  const visible = useMemo(() => (listing === "connected" ? matching.filter((card) => activeApp(card.slug)) : listing === "available" ? matching.filter((card) => !activeApp(card.slug)) : matching)
    .map((card, index) => ({ card, index }))
    .sort((a, b) => Number(isConnected(b.card.slug)) - Number(isConnected(a.card.slug)) || a.index - b.index)
    .map(({ card }) => card), [listing, matching, isConnected, activeApp]);
  const connectedHosted = HOSTED_MCP_APPS.filter((app) => hostedConnected?.[app.id]);
  const ownServers = mcpServers.filter((server) => ownMcpServer(server));
  const ownServerShown = (server: McpServerListing) => matchesCatalogSearch(`${server.name} ${isRemoteMcpListing(server) ? server.url : [server.command, ...server.args].join(" ")}`, search);
  const connectedCount = Object.values(status).filter(hasActiveConnection).length + connectedHosted.length + ownServers.filter(mcpServerConnected).length + Number(emailConnected === true) + Number(githubSignedIn === true) + Number(xConnected === true) + Number(postizConnected === true);
  const connectedEmptyCopy = connectedInventoryCopy(inventoryPhase);
  const close = () => dispatch({ type: "togglePlugins", open: false });
  const sheetDrag = useSheetDrag(close);
  const appName = (slug: string) => cards?.find((card) => card.slug === slug)?.label ?? composioAppName(slug);
  const setupNotice = connectorSetupNotice({ configured, stale, setup, remoteClient });
  const chooseFilter = (next: AppsFilter) => {
    if (next === "mcp") {
      dispatch({ type: "togglePlugins", open: true, surface: "mcp" });
      return;
    }
    setTab(next === "connected" ? "connected" : next === "available" ? "available" : "marketplace");
    if (surface !== "apps") dispatch({ type: "togglePlugins", open: true, surface: "apps" });
  };

  const ranked = useMemo(() => rankCategories([...(cards ?? []), POSTIZ_CATALOG_CARD], undefined, POSTIZ_CATALOG_CARD.categories), [cards]);
  const postizHere = showPostiz;
  const githubHere = showGithub;
  const nativeCardsShown = shownHosted.size > 0 || showEmail || showX || postizHere || githubHere || (filter === "connected" && ownServers.some((server) => server.enabled && ownServerShown(server)));
  const sectioned = (filter === "all" || filter === "available") && !searching;
  const sections = useMemo(() => sectioned ? catalogSections(visible, activeApp, [...ranked.inline, ...ranked.more], ranked.inline.length) : [], [sectioned, visible, activeApp, ranked]);
  const shownSections = sections;
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const measure = () => {
      const bottom = el.getBoundingClientRect().bottom;
      // Only tiles that start below the fold count: a half-visible tile is visible, not hidden.
      const hidden = [...el.querySelectorAll("[data-app-tile]")]
        .filter((tile) => tile.getBoundingClientRect().top >= bottom - 4).length;
      setMoreBelow(hidden);
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => { el.removeEventListener("scroll", measure); window.removeEventListener("resize", measure); };
  }, [cards, filter, typed]);
  /** In the sectioned view the GitHub sign-in row sits just before the GitHub app's tile, in that tile's section. */
  const githubBeside = (section: (typeof sections)[number]) => showGithub && section.kind !== "all" && (section.kind === "category" || githubSignedIn === true)
    && section.cards.some((card) => card.slug === "github");
  const githubSectioned = shownSections.some(githubBeside);
  const paginationNote = filter === "all" && !search && pagination
    && (pagination.stalled || (pagination.totalItems !== undefined && pagination.items < pagination.totalItems))
    ? `${pagination.totalItems !== undefined && pagination.items < pagination.totalItems
      ? t("connectors.marketplace.partialCount", {
        shown: pagination.items.toLocaleString(intlLocale()),
        total: pagination.totalItems.toLocaleString(intlLocale()),
      })
      : t("connectors.marketplace.partialStalled")}${pagination.reason
      ? ` — ${t("connectors.marketplace.partialReason", { reason: pagination.reason })}`
      : ""}`
    : undefined;
  const connectedCards = useMemo(() => (cards ?? []).filter((card) => hasActiveConnection(status[card.slug])), [cards, status]);
  const botLists = useMemo(() => {
    const cached = (find: (slug: string) => Bot[]) => {
      const found = new Map<string, Bot[]>();
      return (slug: string) => found.get(slug) ?? found.set(slug, find(slug)).get(slug)!;
    };
    return { usedBy: cached((slug) => botsUsingService(bots, instances, slug)), limited: cached((slug) => botsWithLimitedServiceTools(bots, instances, slug)) };
  }, [bots, instances]);
  const tileActions = useTileActions({
    connect: (slug, alias, replacing) => void connect(slug, alias, replacing),
    openUrl: (url) => { setError(null); void openConnectUrl(url).catch((e) => setError(e.message)); },
    toggleAlias: (slug) => { setAliasSlug((current) => current === slug ? null : slug); setAliasDraft(""); setWhom("me"); },
    chooseWhom: setWhom,
    setAliasDraft,
    aliasRequired: () => setError({ key: "connectors.aliasRequired" }),
    changeBots: appGrants.change,
    disconnect: setDisconnecting,
    openBotApps: (botId) => { close(); openBotSettings(dispatch, "access", { botId, page: "apps" }); },
    openSetup: () => { close(); dispatch(openKeySettings("composio")); },
  });
  const pill = "inline-flex h-7 shrink-0 items-center justify-center gap-2 rounded-full border border-hairline px-3 text-[13px] font-medium leading-5 transition-colors touch:h-12";
  // With no app connected the filter chip is gone (V30), so the row below the title would hold only this button
  // and leave a loose gap above the search: it rides in the title row instead, and the row itself only renders
  // while the chip does.
  const refreshButton = (
    <button
      onClick={() => { tapHaptic(6); setCardsRefresh((value) => value + 1); void loadConnectionInventory(true); }}
      disabled={refreshing}
      className="press-scale flex h-8 touch:h-12 items-center gap-2 rounded-full px-3 text-ink-secondary hover:bg-raised hover:text-ink active:bg-ink/[0.08] disabled:opacity-50"
      title={t("connectors.refreshTitle")}
      aria-label={t("connectors.refreshTitle")}
    >
      <RefreshCw size={16} className={cn(refreshing && "animate-spin")} />
      <span className="whitespace-nowrap text-[13px] font-medium leading-5">{t("connectors.refresh")}</span>
    </button>
  );

  return (
    <div
      className="glass-popup-frame"
      style={glassPopupFrameStyle()}
      // The visible scrim is only the 12px strip above the sheet, and
      // Chrome's fuzzy touch targeting hands taps on it to the sheet
      // below — so the scrim closes by pointer position, not by target.
      onPointerDown={(event) => {
        if (dialogRef.current && event.clientY < dialogRef.current.getBoundingClientRect().top) close();
      }}
    >
      {/* A sibling, not the parent: a backdrop-filter on an ancestor would stop the pop-up's own glass from seeing the app behind it. */}
      <div aria-hidden="true" className="glass-scrim pointer-events-none absolute inset-0" />
      <div
        ref={dialogRef}
        data-tour="apps-panel"
        role="dialog" data-look="dialog"
        aria-modal="true"
        aria-labelledby="plugins-title"
        tabIndex={-1}
        className={cn("glass-surface glass-popup animate-pop-in relative flex max-w-[780px] flex-col overflow-hidden rounded-2xl", sheetDrag.sheetClassName)}
        style={sheetDrag.sheetStyle}
      >
        <header {...sheetDrag.handleProps} className="flex touch-none select-none flex-col gap-4 px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
          <div>
          <div className="flex items-center justify-between gap-3">
            <h2 id="plugins-title" className="shrink-0 whitespace-nowrap text-[20px] font-semibold leading-7 tracking-[-0.01em] text-ink">{t("apps.title")}</h2>
            <div className="flex shrink-0 items-center gap-1">
              {refreshButton}
              <button data-tour="apps-close"
                onClick={() => { tapHaptic(10); close(); }}
                aria-label={t("connectors.closeAria")}
                className="press-scale flex size-8 shrink-0 touch:size-12 items-center justify-center rounded-full text-ink-secondary hover:bg-raised hover:text-ink active:bg-ink/[0.08]"
              >
                <X size={18} />
              </button>
            </div>
          </div>
          <div role="group" aria-label={t("apps.filter.aria")} data-apps-segmented="" className="mt-3 flex gap-1 rounded-full bg-inset p-1">
            {(["all", "connected", "available"] as const).map((id) => (
              <button key={id} type="button" data-apps-filter={id} aria-pressed={filter === id}
                onClick={() => { tapHaptic(6); chooseFilter(id); }}
                className={cn("press-scale flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] font-semibold leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-focus", filter === id ? "bg-card text-ink shadow-(--shadow-float)" : "text-ink-secondary hover:text-ink")}>
                {id === "connected" && connectedCount > 0 ? t("apps.connectedCount", { count: connectedCount }) : t(id === "all" ? "apps.filter.all" : id === "connected" ? "apps.filter.connected" : "apps.filter.available")}
                {id === "connected" && connectedCards.length > 0 && (
                  <span aria-hidden="true" className="flex shrink-0 -space-x-1">
                    {connectedCards.slice(0, 3).map((card) => (
                      <ServiceIcon key={card.slug} card={card} className="size-4 rounded-[4px] ring-1 ring-card" />
                    ))}
                  </span>
                )}
              </button>
            ))}
          </div>
          {!(setupNotice && filter !== "mcp") && <p className="mt-0.5 text-[13px] leading-5 text-ink-secondary">{t(advanced ? "apps.subtitle" : "apps.subtitleBasic")}</p>}
          </div>
          {(cards ?? []).length >= 10 && (<div className="flex items-center gap-2">
            <label className="flex h-9 touch:h-12 min-w-0 flex-1 items-center gap-2 rounded-full border border-hairline bg-control ps-4 pe-1 focus-within:ring-1 focus-within:ring-accent">
              <Search size={16} className="shrink-0 text-ink-secondary" />
              <input
                value={typed}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("connectors.searchPlaceholder")}
                aria-label={t("connectors.searchPlaceholder")}
                className="min-h-12 min-w-0 flex-1 bg-transparent text-[14px] text-ink placeholder:text-ink-secondary focus:outline-none"
              />
              {typed && (
                <button
                  type="button"
                  aria-label={t("apps.search.clear")}
                  onClick={(event) => { event.preventDefault(); tapHaptic(6); setSearch(""); }}
                  className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/60 active:bg-ink/[0.08]"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </label>
          </div>)}
        </header>

        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-5 pb-7 sm:px-7">
          {stale ? (
            <div className="mb-3 flex items-start gap-2 rounded-xl bg-warning/10 px-3 py-2 text-[13px] text-warning">
              <TriangleAlert size={14} className="mt-px shrink-0" />
              <span>
                {t("connectors.stale")}
                <SavedKeysReset />
              </span>
            </div>
          ) : (
            <SavedKeysReset notice />
          )}
          <ComposioDashboardBanner active={configured && mode === "self-hosted" && !remoteClient && filter !== "mcp"} onSwitched={() => loadConnectionInventory(true)} nameOf={appName} />
          {setupNotice && filter !== "mcp" && (
            <div
              className={cn(
                "mb-3 text-[13px] leading-5",
                // The info notice is a line of text, not a grey card: the list starts higher and the
                // warning keeps its block, so the two tones stay distinct.
                setupNotice.tone === "warning" ? "rounded-xl bg-warning/10 px-4 py-3 text-warning" : "px-1 text-ink-secondary",
              )}
            >
              {connectedHosted.length > 0
                ? t("hostedMcp.otherAppsSetup", { services: new Intl.ListFormat(activeLocale(), { style: "long", type: "conjunction" }).format(connectedHosted.map((app) => app.label)) })
                : t(setupNotice.key)}{" "}
              <button
                className={cn(
                  "inline-flex items-center py-3.5 -my-3.5 font-medium underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-accent/60",
                  setupNotice.tone === "info" && "text-ink",
                  remoteClient && "hidden",
                )}
                onClick={() => { tapHaptic(6); close(); dispatch(openKeySettings("composio")); }}
              >
                {t("connectors.openSettings")}
              </button>
            </div>
          )}
          {configured && !remoteClient && source === "curated" && mode === "self-hosted" && filter !== "mcp" && (
            <div data-apps-featured className="mb-3 text-[12px] text-ink-secondary">{t("connectors.featuredUnread")}</div>
          )}
          {error && <div role="alert" className="mb-3 rounded-xl bg-danger/10 px-3 py-2 text-[12px] text-danger">{typeof error === "string" ? error : t(error.key)}</div>}

          {filter !== "mcp" && (
            <div data-apps-grid className="@container flex flex-col gap-7 pt-1">
              {paginationNote && <p className="text-[12px] text-ink-secondary">{paginationNote}</p>}
              {filter === "all" && !shownSections.some((section) => section.kind === "connected") && renderSuggested()}
              {shownSections.filter((section) => section.kind !== "all").map((section) => section.kind === "connected" ? (
                <Fragment key="connected">
                  <AppsSection
                    id="apps-section-connected"
                    title={t("apps.section.connected")}
                  >
                    {section.cards.map((card) => githubBeside(section) && card.slug === "github" ? githubPair(card) : renderTile(card))}
                  </AppsSection>
                  {renderSuggested()}
                </Fragment>
              ) : (
                <AppsSection
                  key={section.category}
                  id={`apps-section-${section.category}`}
                  title={appCategoryLabel(section.category)}
                >
                  {section.cards.map((card) => githubBeside(section) && card.slug === "github" ? githubPair(card) : renderTile(card))}
                </AppsSection>
              ))}
              {shownSections.some((section) => section.kind === "all") && (
                <AppsSection
                  id="apps-grid-title"
                  title={t("apps.section.all")}
                >
                  {shownSections.find((section) => section.kind === "all")!.cards.map((card) => renderTile(card))}
                </AppsSection>
              )}
              {!sectioned && visible.length > 0 && (
                <div className="grid grid-cols-1 items-start gap-x-6 gap-y-1 @xl:grid-cols-2">{visible.map((card) => renderTile(card))}</div>
              )}
              {nativeCardsShown && (
                <>
                  <McpServersPanel hostedCards={{ shown: (id) => shownHosted.has(id), onConnections: setHostedConnected, onServers: setMcpServers, ...(filter === "connected" ? { ownServers: { shown: ownServerShown, manage: () => chooseFilter("mcp") } } : {}) }} refreshKey={cardsRefresh} />
                  <div data-native-card="github" className={githubHere && !githubSectioned ? "contents" : "hidden"}><GithubAppCard refreshKey={cardsRefresh} /></div>
                  <div data-native-card="x" className={showX ? "contents" : "hidden"}><XCard refreshKey={cardsRefresh} onConnection={setXConnected} /></div>
                  <div data-native-card="email" className={showEmail ? "contents" : "hidden"}><EmailCard refreshKey={cardsRefresh} onConnection={setEmailConnected} /></div>
                  <div data-native-card="postiz" className={postizHere ? "contents" : "hidden"}><PostizCard refreshKey={cardsRefresh} onConnection={setPostizConnected} /></div>
                </>
              )}
              {cards === null && (
                <div aria-busy="true" className="flex flex-col gap-1 pt-1">
                  {[0, 1, 2].map((row) => (
                    <div key={row} aria-hidden="true" className="flex items-center gap-3 rounded-xl px-2 py-2">
                      <span className="size-9 shrink-0 rounded-lg bg-ink/[0.06] motion-safe:animate-pulse" />
                      <span className="min-w-0 flex-1">
                        <span className="block h-3.5 w-32 max-w-full rounded-full bg-ink/[0.08] motion-safe:animate-pulse" />
                        <span className="mt-2 block h-3 w-52 max-w-full rounded-full bg-ink/[0.05] motion-safe:animate-pulse" />
                      </span>
                      <span className="h-12 w-20 shrink-0 rounded-full bg-ink/[0.06] motion-safe:animate-pulse" />
                    </div>
                  ))}
                  <p role="status" className="pt-3 text-center text-[13px] leading-5 text-ink-secondary">{t("connectors.loadingCatalog")}</p>
                </div>
              )}
              {cards !== null && visible.length === 0 && !nativeCardsShown && sections.length <= 1 && (
                <div className="flex min-h-40 flex-col items-center justify-center text-center">
                  <div aria-hidden="true"><MausAvatar color="chrome" size={52} state="idle" animated={false} /></div>
                  <div className="mt-2 text-[14px] font-medium text-ink">
                    {listing === "connected" ? connectedEmptyCopy.title : t("connectors.noAppsFound")}
                  </div>
                  <div className="mt-1 text-[13px] text-ink-secondary">
                    {listing === "connected" ? connectedEmptyCopy.description : t("connectors.tryDifferentSearch")}
                  </div>
                  {searching && (
                    <button
                      type="button"
                      onClick={() => { tapHaptic(6); setSearch(""); }}
                      className={cn(pill, "press-scale mt-4 bg-raised text-ink hover:bg-raised-hover active:bg-ink/[0.08]")}
                    >
                      {t("apps.search.clear")}
                    </button>
                  )}
                  {filter === "connected" && inventoryPhase === "error" && (
                    <button
                      type="button"
                      disabled={refreshing}
                      onClick={() => { tapHaptic(6); void loadConnectionInventory(true); }}
                      className={cn(pill, "press-scale mt-4 bg-raised text-ink hover:bg-raised-hover active:bg-ink/[0.08] disabled:opacity-50")}
                    >
                      <RefreshCw size={14} className={cn(refreshing && "animate-spin")} />
                      {t("connectors.action.retry")}
                    </button>
                  )}
                </div>
              )}
              {signedOut.length > 0 && (
                <details data-apps-signed-out className="px-0">
                  <summary className="mb-2 flex min-h-12 cursor-pointer items-center rounded-xl px-2 text-[14px] font-semibold leading-5 text-ink active:bg-ink/[0.06]">{t("apps.section.signedOut", { count: signedOut.length })}</summary>
                  <div className="grid grid-cols-1 items-start gap-x-6 gap-y-1 @xl:grid-cols-2">{signedOut.map((card) => renderTile(card))}</div>
                </details>
              )}
            </div>
          )}

          {filter !== "connected" && (filter === "mcp" || advanced) && (
            <div className={cn(filter === "all" && "mt-8 border-t border-hairline/30 pt-6", filter === "mcp" && "pt-1")}>
              <McpServersPanel embedded hideHosted={filter === "all"} />
            </div>
          )}
        </div>
        {moreBelow > 0 && (
          <div className="shrink-0 border-t border-hairline/30 px-5 py-2">
            <button
              type="button"
              onClick={() => {
                tapHaptic(6);
                const el = listRef.current;
                if (!el) return;
                const bottom = el.getBoundingClientRect().bottom;
                const cut = [...el.querySelectorAll("[data-app-tile]")].find((tile) => {
                  const rect = tile.getBoundingClientRect();
                  return rect.bottom > bottom - 4 && rect.top < bottom;
                });
                el.scrollBy({ top: cut ? cut.getBoundingClientRect().bottom - bottom + 8 : 192, behavior: "smooth" });
              }}
              className="press-scale mx-auto flex min-h-12 items-center gap-2 rounded-full bg-ink/[0.06] px-4 text-[12px] font-medium leading-4 text-ink-secondary hover:text-ink active:bg-ink/[0.1] focus-visible:outline-2 focus-visible:outline-focus"
            >
              <ChevronDown size={14} aria-hidden="true" />
              {t("sidebar.threads.more", { count: moreBelow })}
            </button>
          </div>
        )}
        <ConfirmDialog open={disconnecting !== null} layer="z-[60]" tone="danger" title={t("connectors.disconnect")} confirmLabel={t("connectors.disconnect")}
          body={disconnecting ? `${disconnectAccountConfirmation(disconnecting.label, disconnecting.account)}${forYou ? ` ${t("connectors.disconnectForYou")}` : ""}` : ""} onCancel={() => setDisconnecting(null)}
          onConfirm={() => { if (disconnecting) disconnectAccount(disconnecting.slug, disconnecting.account.id); setDisconnecting(null); }} />
        {appGrants.changing && (
          <AppGrantPrompt
            key={appGrants.changing}
            app={cards?.find((card) => card.slug === appGrants.changing)?.label ?? appGrants.changing}
            slug={appGrants.changing}
            bots={appGrants.bots}
            onDone={appGrants.done}
            onDismiss={appGrants.dismiss}
          />
        )}
      </div>
    </div>
  );

  function renderSuggested() {
    const shown = suggestions.cards.filter((card) => !isConnected(card.slug));
    if (!sectioned || shown.length === 0) return null;
    const action = suggestions.pick === "available"
      ? { label: t(picking ? "apps.suggested.picking" : "apps.suggested.show"), onClick: pick }
      : suggestions.pick === "needs-key" && !remoteClient
        ? { label: t("apps.suggested.addKey"), onClick: () => { close(); dispatch(openKeySettings("jev")); } }
        : undefined;
    return (
      <AppsSection id="apps-section-suggested" title={t("apps.section.suggested")} note={suggestions.pick === "picked" ? t("apps.suggested.picked") : undefined} viewAll={action}>
        {shown.map((card) => renderTile(card))}
      </AppsSection>
    );
  }

  function githubPair(card: ToolkitCard) {
    return <Fragment key="github-pair"><div data-native-card="github" className="contents"><GithubAppCard /></div>{renderTile(card)}</Fragment>;
  }

  function renderTile(card: ToolkitCard) {
    const serviceStatus = status[card.slug];
    const standing = tileStanding(card, serviceStatus);
    return (
      <AppTile
        key={card.slug}
        card={card}
        serviceStatus={serviceStatus}
        pendingUrl={pendingUrls[card.slug]}
        aliasDraft={aliasSlug === card.slug ? aliasDraft : null}
        busy={busySlug === card.slug}
        configured={configured}
        inventoryPhase={inventoryPhase}
        mode={mode}
        policy={policy}
        usedBy={standing.connected || standing.included ? botLists.usedBy(card.slug) : NO_BOTS}
        limited={serviceStatus?.connected || standing.included ? botLists.limited(card.slug) : NO_BOTS}
        canChangeBots={appGrants.canChange}
        whom={aliasSlug === card.slug && whomFor(card.slug) ? { team: teamName!, choice: whom } : null}
        actions={tileActions}
      />
    );
  }
}
