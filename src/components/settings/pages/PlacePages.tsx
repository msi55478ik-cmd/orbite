import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { t } from "@/lib/i18n";
import { productName } from "@/lib/brand";
import { skillsLibraryEnabled } from "@/lib/feature-flags";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { useTeamPeople } from "@/state/team-people";
import { AdminOnly } from "../../AdminOnly";
import { AutomaticRecoverySettings } from "../../AutomaticRecoverySettings";
import { ContinueAfterLimitSetting } from "../../ContinueAfterLimitSetting";
import { AwayEmailsSetting } from "../../AwayEmailsSetting";
import { PausedBotsButton } from "../../AwakeBotsPicker";
import { BrowserIdleTimeoutRow, BrowserProxyRow, BuiltInBrowserRow, NewBrowserSettings, ServerSitesRow } from "../../BrowserSettingsRows";
import { CacheKeepWarmSettings } from "../../CacheKeepWarmSettings";
import { TeamPeopleCard } from "../../CloudAccountSettings";
import { CloudKeepHere } from "../../CloudKeepHere";
import { CustomDomainSettings } from "../../CustomDomainSettings";
import { preloadConnectedApps } from "@/lib/connected-apps";
import { DecisionModelSettings } from "../../DecisionModelSettings";
import { DisplayNameSetting } from "../../DisplayNameSetting";
import { DefaultBotSidebarRow } from "../../DefaultBotControls";
import { EnginesSettings } from "../../EnginesSettings";
import { ImageGenerationSettings } from "../../ImageGenerationSettings";
import { VideoGenerationSettings } from "../../VideoGenerationSettings";
import { LicenceCard } from "../../LicenceCard";
import { LocalComputerSection } from "../../LocalComputerSection";
import { GrokConnectorPart } from "../../GrokConnector";
import { McpCallTimeoutSettings } from "../../McpCallTimeoutSettings";
import { DefaultBotSettings } from "../../NewBotDialog";
import { PlaceLookRows } from "../../PlaceLookCard";
import { ProfileFields } from "../../ProfileSettings";
import { RemoteTeammatesSettings } from "../../RemoteTeammatesSettings";
import { RoomTurnTimeoutSettings } from "../../RoomTurnTimeoutSettings";
import { SavedStepsRow } from "../../SavedStepsRow";
import { Card, SettingRow, SettingsDisclosureRow, SettingsFoldRow, SettingsGroup, SettingsLinkRow, SettingsRows } from "../../SettingsPrimitives";
import { KEY_SECTIONS } from "../../keys/key-catalog";
import { BotAvatar } from "../../Avatar";
import { MascotAnime, mascotForBot } from "../../mascot-anime";
import { modelName } from "@/lib/simple-model-menu";
import { tapHaptic } from "@/lib/haptics";
import { DesktopKinds } from "../DesktopKinds";
import { SkillsSection } from "../../SkillsSection";
import { TeammateSkillsSettings } from "../../TeammateSkillsSettings";
import { ThreadConcurrencySettings } from "../../ThreadConcurrencySettings";
import { usePhonePlaceState } from "../phone-status";
import { KeysPage } from "../../keys/KeysPage";
import { KEYS_ANCHOR_FOR_FOCUS } from "../../keys/key-focus";
import { BrowserProfilesRow, ExperimentalFeaturesRow, NewBotEffortRow } from "../../AppSettingsRows";
import { ServerUpdateRow } from "../../ServerUpdateRow";
import { BotSandboxRow } from "../../BotSandboxRow";
import { versionLine } from "../settings-context";
import { useSettingsShell } from "../settings-shell";
import { AdvancedPagePart, AdvancedSection } from "../AdvancedSection";

const GROUPED_NOTE = "omb-settings-grouped-note";
const GROUPED_DAYS = 30;

/** Shown for 30 days to a device that used Settings before it was grouped; never on a new install. */
function useGroupedNote(): [boolean, () => void] {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(GROUPED_NOTE);
      if (raw === "dismissed") return;
      const first = raw ? Number(raw) : null;
      if (first === null) {
        const before = ["omb-skin", "omb-advanced-mode", "omb-send-key"].some((key) => localStorage.getItem(key) !== null);
        if (!before) { localStorage.setItem(GROUPED_NOTE, "dismissed"); return; }
        localStorage.setItem(GROUPED_NOTE, String(Date.now()));
        setShown(true);
        return;
      }
      setShown(Date.now() - first < GROUPED_DAYS * 86_400_000);
    } catch { /* storage may be blocked */ }
  }, []);
  return [shown, () => { setShown(false); try { localStorage.setItem(GROUPED_NOTE, "dismissed"); } catch { /* storage may be blocked */ } }];
}

export function OverviewPage() {
  const { ctx, place, go } = useSettingsShell();
  const team = useStoreSelector((state) => state.config?.team), dispatch = useStoreDispatch();
  const sandboxShown = useStoreSelector((state) => Boolean(state.config?.botSandbox));
  const engines = useStoreSelector((state) => state.instances.filter((instance) => instance.snapshot.state === "available").length);
  const [note, dismiss] = useGroupedNote();
  const phone = usePhonePlaceState(!ctx.client);
  const teamOwner = useTeamPeople()?.me?.role === "owner";
  const phoneValue = phone.kind === "paired" || phone.kind === "attention" ? t("settings.glance.phonePaired", { count: phone.count })
    : phone.kind === "none" ? t("settings.glance.notSetUp") : undefined;
  const apps = useConnectedAppCount();
  return <>
    {note && (
      <SettingsRows>
        <div className="flex min-h-11 items-center gap-6 py-2 pl-4 pr-2" data-settings-grouped-note="">
          <p className="min-w-0 flex-1 text-[14px] leading-5 text-ink">{t(ctx.desktop ? "settings.overview.grouped" : "settings.overview.groupedBrowser", { place: place.name })}</p>
          <button type="button" aria-label={t("settings.dismiss")} onClick={dismiss} className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-secondary hover:bg-menu-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-focus touch:size-12"><X size={14} aria-hidden="true" /></button>
        </div>
      </SettingsRows>
    )}
    {place.kind === "server" && !ctx.client && !window.ogb?.updater && <SettingsGroup label={t("settings.updates.title")} block="version"><SettingsRows><ServerUpdateRow title={versionLine()} />{ctx.admin && <BotSandboxRow />}</SettingsRows></SettingsGroup>}
    {/* Where this app updates itself the Updates group is not shown; an admin still sees the bots' sandbox. */}
    {place.kind === "server" && !ctx.client && window.ogb?.updater && ctx.admin && sandboxShown && <SettingsGroup label={t("settings.updates.title")} block="version"><SettingsRows><BotSandboxRow /></SettingsRows></SettingsGroup>}
    {place.kind === "server" && !ctx.client && ctx.admin && <LicenceCard enabled />}
    <SettingsGroup label={t("settings.overview.glance")} block="glance">
      <SettingsRows>
        {!ctx.client && <SettingsLinkRow title={t("settings.page.devices")} value={phoneValue} onClick={() => go("devices", "phones")} data={{ "data-glance": "devices" }} />}
        {!ctx.client && <SettingsLinkRow title={t("settings.group.ai")} onClick={() => go("ai", "providers")} data={{ "data-glance": "ai" }}
          value={ctx.admin ? engines > 0 ? t("settings.glance.aiReady", { count: engines }) : t("settings.glance.aiStart") : t("settings.glance.aiAdmin")} />}
        {/* Simple's sidebar footer has Connect apps right beside the avatar, so Simple's Overview leaves the jump out and
            stays one window tall at 900 px even while the grouped note shows. */}
        {ctx.advanced && <SettingsLinkRow title={t("settings.glance.apps")} external value={apps === null ? undefined : apps > 0 ? t("settings.glance.appsConnected", { count: apps }) : t("settings.glance.appsNone")}
          onClick={() => { dispatch({ type: "toggleAppSettings", open: false }); dispatch({ type: "togglePlugins", open: true }); }} data={{ "data-glance": "apps" }} />}
      </SettingsRows>
    </SettingsGroup>
    <SettingsGroup label={t("settings.overview.sidebar")} block="sidebar">
      <SettingsRows><PlaceLookRows /><DefaultBotSidebarRow simple /></SettingsRows>
    </SettingsGroup>
    {ctx.cloud && team && team.cloudPage && <div data-settings-block="people-and-plan"><TeamPeopleCard team={team} admin={ctx.admin} owner={teamOwner} /></div>}
    {/* Address: a self-hosted server's own web address, Advanced only. A Cloud's address is MausBot's to manage, so it
        has none here (no administrator or proxy steps for a person who has no server to set up). */}
    {place.kind === "server" && !ctx.client && <AdvancedSection anchor="address"><CustomDomainSettings /></AdvancedSection>}
  </>;
}

/** How many apps this place has connected, for At a glance; null until it is known. */
function useConnectedAppCount(): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    void preloadConnectedApps().then((inventory) => { if (alive) setCount(Object.values(inventory.services).filter((status) => status.connected).length); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  return count;
}

export function AiPage() {
  const { ctx, anchor } = useSettingsShell();
  const [more, setMore] = useState(false);
  // Simple ends after Providers: Other services is one closed fold row, so the page fits one window.
  const asksForKeys = anchor === "ai-keys" || anchor === KEYS_ANCHOR_FOR_FOCUS;
  const [services, setServices] = useState(ctx.advanced || asksForKeys);
  useEffect(() => { if (asksForKeys) setServices(true); }, [asksForKeys]);
  const shown = ctx.advanced || services;
  const count = KEY_SECTIONS.filter((section) => section.id !== "ai").length;
  return <>
    <AdminOnly>
      <div data-settings-block="providers" className="flex scroll-mt-4 flex-col gap-6">
        <EnginesSettings simple more={{ id: "ai-more", open: more, onToggle: () => setMore((open) => !open) }} />
      </div>
      {!ctx.advanced && (
        <SettingsGroup block="ai-keys-fold">
          <SettingsRows>
            <SettingsFoldRow id="ai-other-services" title={t("settings.ai.otherServices")} subtitle={t("settings.ai.otherServicesLine")} value={String(count)} open={shown} onToggle={() => setServices(!shown)} />
          </SettingsRows>
        </SettingsGroup>
      )}
      {shown && (
        <SettingsGroup label={ctx.advanced ? t("settings.ai.otherServices") : undefined} description={t("settings.ai.otherServicesLine")} block="ai-keys">
          <KeysPage bare exclude={anchor === "ai-keys" ? [] : ["ai"]} />
        </SettingsGroup>
      )}
      <AdvancedSection anchor="backup-model"><SettingsGroup label={t("settings.ai.backupModel")} block="backup-model"><AutomaticRecoverySettings /></SettingsGroup><SettingsGroup label={t("settings.continueAfterLimit.group")} block="continue-after-limit"><ContinueAfterLimitSetting /></SettingsGroup></AdvancedSection>
      <AdvancedSection anchor="routing"><DecisionModelSettings /></AdvancedSection>
      <AdvancedSection anchor="images"><ImageGenerationSettings /></AdvancedSection>
      <AdvancedSection anchor="videos"><VideoGenerationSettings /></AdvancedSection>
      <GrokConnectorPart />
    </AdminOnly>
  </>;
}

export function BotsPage() {
  const { ctx } = useSettingsShell();
  const config = useStoreSelector((state) => state.config);
  const bots = useStoreSelector((state) => state.bots) ?? [];
  const instances = useStoreSelector((state) => state.instances);
  const dispatch = useStoreDispatch();
  const paused = (config?.pausedBots?.length ?? 0) > 0;
  return <>
    <div data-settings-identity className="mb-4 flex items-center gap-3 rounded-3xl bg-card px-4 py-3 shadow-[inset_0_0_0_0.5px_var(--settings-edge,var(--color-hairline))]">
      <MascotAnime mascot="jules" state="idle" size={52} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[16px] font-bold text-ink">{productName()}</p>
        <p className="truncate text-[12px] text-ink-secondary">{t("settings.identity.line", { count: bots.filter((bot) => !bot.hidden).length })}</p>
        <div className="mt-1 flex -space-x-1.5">
          {bots.filter((bot) => !bot.hidden && !bot.avatarUrl && mascotForBot(bot) && mascotForBot(bot) !== "jules").slice(0, 7).map((bot) => (
            <span key={bot.id} className="rounded-full ring-2 ring-card"><MascotAnime mascot={mascotForBot(bot)!} state="idle" size={22} /></span>
          ))}
        </div>
      </div>
    </div>
    <SettingsGroup label={t("settings.scope.all")} block="scope-all" footnote={t("settings.scope.allNote")}>
      <SettingsRows><SettingRow title={t("settings.scope.allRow")}><span className="rounded-full bg-ink/[0.06] px-2 py-1 text-[11px] font-semibold text-ink-secondary">{t("settings.scope.allChip", { count: bots.filter((bot) => !bot.hidden).length })}</span></SettingRow></SettingsRows>
    </SettingsGroup>
    <SettingsGroup label={t("settings.scope.perAgent")} block="scope-per-agent" footnote={t("settings.scope.perAgentNote")}>
      <div className="flex flex-col gap-1">
        {bots.filter((bot) => !bot.hidden).map((bot) => {
          const mascot = !bot.avatarUrl ? mascotForBot(bot) : null;
          const autonomy = bot.approvalMode ?? "ask";
          return (
            <div key={bot.id}>
            <button type="button" data-settings-agent={bot.id} aria-label={t("settings.scope.openAgent", { name: bot.name })}
              onClick={() => { tapHaptic(6); dispatch({ type: "toggleSettings", botId: bot.id, open: true }); }}
              className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-2 py-1 text-left outline-none hover:bg-ink/[0.04] focus-visible:ring-2 focus-visible:ring-accent/60">
              {mascot ? <MascotAnime mascot={mascot} state="idle" size={34} /> : <BotAvatar bot={bot} size={34} />}
              <span className="min-w-0 flex-1">
                <span dir="auto" className="block truncate text-[14px] font-bold text-ink">{bot.name}</span>
                <span className="block truncate text-[12px] text-ink-tertiary">
                  {[bot.title?.trim(), modelName(instances.find((instance) => instance.instanceId === bot.modelSelection.instanceId), bot.modelSelection.model, bot.modelSelection.variant)].filter(Boolean).join(" · ")}
                </span>
              </span>
              <span data-settings-agent-autonomy={bot.id} className="shrink-0 rounded-full bg-ink/[0.06] px-2 py-1 text-[11px] font-semibold text-ink-secondary">{t(`approvalMode.${autonomy}.chip`)}</span>
            </button>
            <div data-settings-agent-autonomy-slider={bot.id} role="group" aria-label={t("settings.scope.autonomyAria", { name: bot.name })}
              className="mb-1 ml-[46px] mr-2 flex rounded-full bg-ink/[0.05] p-1">
              {(autonomy === "full" ? (["ask", "edits", "auto", "full"] as const) : (["ask", "edits", "auto"] as const)).map((mode) => (
                <button key={mode} type="button" aria-pressed={autonomy === mode}
                  onClick={() => { tapHaptic(6); if (mode === "full") dispatch({ type: "toggleSettings", botId: bot.id, open: true }); else dispatch({ type: "updateBot", botId: bot.id, patch: { approvalMode: mode, ...(mode === "auto" ? { acknowledgeLocalAuto: true } : {}) } }); }}
                  className={`flex h-12 flex-1 items-center justify-center rounded-full px-2 text-[12px] font-bold transition-colors ${autonomy === mode ? "bg-card text-ink shadow-(--shadow-float)" : "text-ink-secondary"}`}>
                  {t(`approvalMode.${mode}.chip`)}
                </button>
              ))}
            </div>
            </div>
          );
        })}
      </div>
    </SettingsGroup>
    {paused && <AdvancedPagePart anchor="awake"><SettingsGroup block="awake"><SettingsRows><SettingRow title={t("settings.bots.awakeTitle")} subtitle={t("settings.bots.awakeLine")}><PausedBotsButton /></SettingRow></SettingsRows></SettingsGroup></AdvancedPagePart>}
    <AdvancedPagePart anchor="about-you"><SettingsGroup label={t("settings.bots.aboutYou")} block="about-you"
      footnote={ctx.here || !ctx.desktop ? t("settings.bots.aboutYouHome", { app: productName() }) : undefined}>
      <div className="flex flex-col gap-2">
        <Card><ProfileFields /></Card>
        <SettingsRows><DisplayNameSetting /><AwayEmailsSetting row /></SettingsRows>
      </div>
    </SettingsGroup></AdvancedPagePart>
    <AdvancedPagePart anchor="new-bots"><SettingsGroup label={t("settings.bots.newBots")} block="new-bots">
      <SettingsRows><NewBotEffortRow /><DefaultBotSettings simple /></SettingsRows>
    </SettingsGroup></AdvancedPagePart>
    {!(ctx.team && !ctx.admin) && <AdvancedSection anchor="remote-teammates"><AdminOnly><RemoteTeammatesSettings /></AdminOnly></AdvancedSection>}
    {!(ctx.team && !ctx.admin) && <AdvancedSection anchor="limits" also={["parallel", "group-turns", "tool-time", "keep-warm", "teammate-skills"]}><SettingsGroup label={t("settings.simple.more.limits")} block="limits">
      <SettingsRows selectWidth={160}>
        <div data-settings-block="group-turns" className="contents"><RoomTurnTimeoutSettings /></div>
        <div data-settings-block="tool-time" className="contents"><McpCallTimeoutSettings /></div>
        <ThreadConcurrencySettings />
        <div data-settings-block="keep-warm" className="contents"><CacheKeepWarmSettings /></div>
        <TeammateSkillsSettings />
      </SettingsRows>
    </SettingsGroup></AdvancedSection>}
    {skillsLibraryEnabled(config) && <AdvancedPagePart anchor="skills"><div data-settings-block="skills"><SkillsSection /></div></AdvancedPagePart>}
    <AdvancedSection anchor="early"><div data-settings-block="early"><ExperimentalFeaturesRow /></div></AdvancedSection>
  </>;
}

export function DesktopsPage() {
  const { ctx, anchor } = useSettingsShell();
  const [details, setDetails] = useState(anchor === "desktop-details");
  return <>
    <AdvancedPagePart anchor="browser"><SettingsGroup label={t("settings.desktops.browserSection")} block="browser">
      <SettingsRows><BuiltInBrowserRow /><BrowserIdleTimeoutRow /><ServerSitesRow /><BrowserProxyRow />{ctx.advanced && <div data-settings-block="new-browser" className="contents"><NewBrowserSettings /></div>}</SettingsRows>
    </SettingsGroup></AdvancedPagePart>
    <AdvancedPagePart anchor="desktops"><AdminOnly><DesktopKinds /></AdminOnly></AdvancedPagePart>
    <AdvancedPagePart anchor="browser"><BrowserProfilesRow /></AdvancedPagePart>
    {ctx.advanced && (
      <AdminOnly>
        <SettingsDisclosureRow id="desktop-details" block="desktop-details" title={t("settings.desktops.detailsTitle")} subtitle={t("settings.desktops.detailsLine")}
          open={details} onToggle={() => setDetails((open) => !open)}>
          <div className="flex flex-col gap-6 px-4 py-4"><LocalComputerSection /></div>
        </SettingsDisclosureRow>
      </AdminOnly>
    )}
    {ctx.savedSteps && <AdvancedSection anchor="automation"><SettingsGroup label={t("settings.desktops.automation")} block="automation"><SettingsRows><SavedStepsRow /></SettingsRows></SettingsGroup></AdvancedSection>}
  </>;
}

export function MoveSection() {
  const { ctx } = useSettingsShell();
  if (!ctx.here || !window.ogb?.cloudSendPage) return null;
  return <CloudKeepHere bridge={window.ogb.cloudSendPage} />;
}
