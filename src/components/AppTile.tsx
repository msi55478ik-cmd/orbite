import { memo, useMemo, useRef } from "react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { connectorDescription } from "@/lib/app-catalog";
import { reusableConnectionUrl, type PendingAuthorization } from "@/lib/connector-oauth";
import {
  accountToReconnect,
  connectorActionLabel,
  hasActiveConnection,
  needsReconnect,
  type ConnectorAccount,
  type ConnectorInventoryPhase,
  type ConnectorStatus,
} from "@/lib/connector-status";
import type { AppState, Bot } from "@/state/store";
import { managedConnectorUnavailableReason } from "../../shared/connector-availability";
import { BotAvatar } from "./Avatar";
import { ServiceIcon, type ToolkitCard } from "./ServiceIcon";

export const USED_BY_AVATAR_SIZE = 16;

export interface AppTileActions {
  connect(slug: string, alias?: string, replacing?: ConnectorAccount): void;
  openUrl(url: string): void;
  /** Opens the app's account-name form, or closes it when it is the one open. */
  toggleAlias(slug: string): void;
  setAliasDraft(value: string): void;
  aliasRequired(): void;
  changeBots(slug: string): void;
  disconnect(target: { slug: string; label: string; account: ConnectorAccount }): void;
  openBotApps(botId: string): void;
  /** Opens the connection-key settings, for a tile whose service is not set up yet. */
  openSetup(): void;
  /** On a Team Cloud, who a first connection is for. */
  chooseWhom(whom: ConnectWhom): void;
}

export type ConnectWhom = "me" | "team";

export interface AppTileProps {
  card: ToolkitCard;
  serviceStatus: ConnectorStatus | undefined;
  pendingUrl: PendingAuthorization | undefined;
  /** The account name being typed for this app; null while its form is closed. */
  aliasDraft: string | null;
  busy: boolean;
  configured: boolean;
  inventoryPhase: ConnectorInventoryPhase;
  mode: "managed" | "self-hosted" | "unavailable";
  policy: NonNullable<AppState["config"]>["managedPolicy"] | undefined;
  usedBy: readonly Bot[];
  /** The bots that may use only some of this app's tools. */
  limited: readonly Bot[];
  canChangeBots: boolean;
  /** On a Team Cloud where it can be theirs: who this app's first connection is for, and the team's name. */
  whom: { team: string; choice: ConnectWhom } | null;
  actions: AppTileActions;
}

export function tileStanding(card: ToolkitCard, serviceStatus: ConnectorStatus | undefined) {
  const failed = Boolean(serviceStatus?.status && /^(expired|failed)$/i.test(serviceStatus.status));
  const pending = Boolean(serviceStatus?.pending && !failed);
  const accounts = serviceStatus?.accounts ?? [];
  const included = card.noAuth === true
    || (serviceStatus?.connected === true && !accounts.length && !pending && !failed);
  return { failed, pending, accounts, included, connected: hasActiveConnection(serviceStatus) };
}

/** Actions that stay the same objects from render to render, each calling the newest one given, so a tile is not rendered
 * again for a handler that was only made anew. */
export function useTileActions(actions: AppTileActions): AppTileActions {
  const latest = useRef(actions);
  latest.current = actions;
  return useMemo<AppTileActions>(() => ({
    connect: (slug, alias, replacing) => latest.current.connect(slug, alias, replacing),
    openUrl: (url) => latest.current.openUrl(url),
    toggleAlias: (slug) => latest.current.toggleAlias(slug),
    setAliasDraft: (value) => latest.current.setAliasDraft(value),
    aliasRequired: () => latest.current.aliasRequired(),
    changeBots: (slug) => latest.current.changeBots(slug),
    disconnect: (target) => latest.current.disconnect(target),
    openBotApps: (botId) => latest.current.openBotApps(botId),
    openSetup: () => latest.current.openSetup(),
    chooseWhom: (whom) => latest.current.chooseWhom(whom),
  }), []);
}

/** One app in the Apps panel. Props only and no hooks: it is rendered again only when something it shows changed. */
export function AppTileView({ card, serviceStatus, pendingUrl, aliasDraft, busy, configured, inventoryPhase, mode, policy, usedBy, limited, canChangeBots, whom, actions }: AppTileProps) {
  const { failed, pending, accounts, included, connected } = tileStanding(card, serviceStatus);
  const activeAccounts = accounts.filter((account) => /^active$/i.test(account.status));
  const foldSignedOut = activeAccounts.length > 0 && accounts.some(needsReconnect);
  const listedAccounts = foldSignedOut ? accounts.filter((account) => !needsReconnect(account)) : accounts;
  const foldedAccounts = foldSignedOut ? accounts.filter(needsReconnect) : [];
  const pendingAuthorization = pending && !failed ? pendingUrl : undefined;
  const authorizationUrl = reusableConnectionUrl(pendingAuthorization);
  const reconnect = pending ? undefined : accountToReconnect(serviceStatus);
  const addingAccount = aliasDraft !== null && !included;
  const choosingWhom = addingAccount && whom !== null && !connected && accounts.length === 0;
  const unavailableReason = policy?.apps && !policy.apps.allowAll && !policy.apps.allowlist.includes(card.slug) ? t("policy.managedBy", { organization: policy.organizationName })
    : managedConnectorUnavailableReason(mode, card.slug) ? t("connectors.selfHostOnlyReason") : null;
  const usedByLabel = t("apps.usedBy", { names: usedBy.map((candidate) => candidate.name).join(", ") });
  // When the connection key is missing, every tile said the same line; the panel's own notice
  // at the top carries that state once, and the tile keeps its real description.
  const description = unavailableReason ?? (
    pending
      ? authorizationUrl
        ? t("connectors.finishSetup")
        : t("connectors.finishSetupOrDisconnect")
      : reconnect
        ? t("connectors.signedOut")
        : failed && !accounts.length
          ? t("connectors.authExpired")
          : connectorDescription(card)
  );
  const accountRow = (account: ConnectorAccount) => {
    const active = /^active$/i.test(account.status);
    const reconnectable = needsReconnect(account) && account.id !== reconnect?.id;
    return (
      <div key={account.id} className="flex min-w-0 items-center gap-2 text-[12px] leading-5">
        {active ? <Check size={12} className="shrink-0 text-success" /> : <span className="size-3 shrink-0" />}
        <span className="min-w-0 truncate text-ink" title={`${account.alias ? `${account.id} · ` : ""}${account.status.toLowerCase()}`}>
          {account.alias || account.id}
          <span className="text-ink-secondary"> · {account.status.toLowerCase()}</span>
        </span>
        {reconnectable && (
          <button
            type="button"
            disabled={busy}
            onClick={() => { tapHaptic(6); actions.connect(card.slug, account.alias, account); }}
            className="press-scale ms-auto min-h-12 shrink-0 rounded-full px-3 text-[12px] font-medium leading-5 text-accent-text transition-colors hover:bg-raised-hover active:bg-ink/[0.08] disabled:opacity-40"
            aria-label={t("connectors.reconnectAria", { account: account.alias || account.id, service: card.label })}
          >
            {t("connectors.action.reconnect")}
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => { tapHaptic(6); actions.disconnect({ slug: card.slug, label: card.label, account }); }}
          className={cn("press-scale min-h-12 shrink-0 rounded-full px-3 text-[12px] font-medium leading-5 text-ink-secondary transition-colors hover:bg-danger/10 hover:text-danger active:bg-danger/15 disabled:opacity-40", !reconnectable && "ms-auto")}
          aria-label={t("connectors.disconnectAria", {
            account: account.alias || account.id,
            service: card.label,
          })}
        >
          {t("connectors.disconnect")}
        </button>
      </div>
    );
  };

  return (
    <div
      data-app-tile={card.slug}
      className="flex min-w-0 flex-col rounded-xl px-2 py-2 transition-colors hover:bg-raised/40"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-raised"><ServiceIcon card={card} className="size-9 rounded-[8px]" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5">
            <span className="min-w-0 break-words text-[14px] font-semibold leading-5 text-ink" title={card.label}>{card.label}</span>
            {connected && !pending && (
              <Check size={13} strokeWidth={2.5} className="shrink-0 text-success" aria-label={t("apps.connected")} />
            )}
            {activeAccounts.length > 1 && (
              <span data-app-accounts={card.slug} className="shrink-0 text-[12px] leading-5 text-ink-secondary">{t("apps.accountCount", { count: activeAccounts.length })}</span>
            )}
            {serviceStatus?.own && connected && (
              <span data-app-own={card.slug} className="shrink-0 text-[12px] leading-5 text-ink-secondary">{t("apps.onlyYou")}</span>
            )}
            {usedBy.length > 0 && (
              <span
                className="ms-1 flex shrink-0 -space-x-1.5 rtl:space-x-reverse"
                title={usedByLabel}
                aria-label={usedByLabel}
                role="img"
              >
                {usedBy.slice(0, 3).map((candidate) => (
                  <span
                    key={candidate.id}
                    data-used-by-avatar={candidate.id}
                    className="flex size-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-menu ring-2 ring-menu"
                  >
                    <BotAvatar bot={candidate} size={USED_BY_AVATAR_SIZE} animated={false} />
                  </span>
                ))}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          disabled={inventoryPhase !== "ready" || busy || included || Boolean(unavailableReason)}
          title={unavailableReason ?? (!configured ? t("connectors.setupNeeded") : undefined)}
          onClick={() => {
            tapHaptic(6);
            if (!configured) {
              actions.openSetup();
              return;
            }
            if (pending && !failed) {
              const url = reusableConnectionUrl(pendingAuthorization);
              if (url) {
                actions.openUrl(url);
              } else {
                actions.connect(card.slug);
              }
            } else if (reconnect) {
              actions.connect(card.slug, reconnect.alias, reconnect);
            } else {
              actions.toggleAlias(card.slug);
            }
          }}
          className={cn("app-connect-pill press-scale inline-flex h-12 min-w-[64px] shrink-0 items-center justify-center gap-2 rounded-full bg-control/80 px-4 text-[13px] font-medium leading-5 text-ink outline-none transition-colors hover:bg-raised-hover focus-visible:ring-2 focus-visible:ring-accent/60 active:bg-ink/[0.08] disabled:opacity-40")}
        >
          {unavailableReason ? (
            t("connectors.selfHostOnly")
          ) : busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            connectorActionLabel(inventoryPhase, {
              busy,
              included,
              canContinue: Boolean(pendingAuthorization),
              pending,
              reconnect: Boolean(reconnect),
              hasAccounts: accounts.length > 0,
              failed: Boolean(failed),
            })
          )}
        </button>
      </div>
      <div className="ps-12">
        <div className="break-words text-[13px] leading-[18px] text-ink-secondary" title={description}>
          {description}
        </div>
        {authorizationUrl && (
          <a href={authorizationUrl} target="_blank" rel="noopener noreferrer" onClick={(event) => {
            tapHaptic(6);
            if (!reusableConnectionUrl(pendingAuthorization)) {
              event.preventDefault();
              actions.connect(card.slug);
            }
          }} className="mt-1.5 inline-block py-3 -my-3 text-[12px] text-accent-text underline underline-offset-2">
            {t("connectors.openAuthorizationPage")}
          </a>
        )}
        {connected && !pending && (
          <div data-app-bots={card.slug} className="mt-1.5 flex min-w-0 items-center gap-2 text-[12px] leading-5 text-ink-secondary">
            <span className="min-w-0 truncate" title={usedBy.length ? usedByLabel : undefined}>
              {usedBy.length ? usedByLabel : t("apps.usedByNone")}
            </span>
            {canChangeBots && (
              <button
                type="button"
                onClick={() => { tapHaptic(6); actions.changeBots(card.slug); }}
                aria-label={t("apps.whichBots", { app: card.label })}
                className="press-scale ms-auto min-h-12 shrink-0 rounded-full px-3 text-[12px] font-medium leading-5 text-accent-text transition-colors hover:bg-raised-hover active:bg-ink/[0.08]"
              >
                {t("apps.usedByChange")}
              </button>
            )}
          </div>
        )}
        {accounts.length > 0 && (
          <div className="mt-1.5 space-y-0.5">
            {listedAccounts.map(accountRow)}
            {foldedAccounts.length > 0 && (
              <details data-app-signed-out-accounts={card.slug}>
                <summary className="flex min-h-12 cursor-pointer items-center rounded-xl px-2 text-[12px] leading-5 text-ink-secondary active:bg-ink/[0.06]">{t("apps.accountsSignedOut", { count: foldedAccounts.length })}</summary>
                <div className="space-y-0.5">{foldedAccounts.map(accountRow)}</div>
              </details>
            )}
          </div>
        )}
        {(serviceStatus?.connected || included) && (() => {
          if (!limited.length) return null;
          const names = limited.slice(0, 4).map((candidate, index) => (
            <span key={candidate.id}>
              {index > 0 && ", "}
              <button
                type="button"
                onClick={() => { tapHaptic(6); actions.openBotApps(candidate.id); }}
                className="py-3 -my-3 font-medium text-ink underline underline-offset-2 hover:text-accent-text active:text-accent-text"
              >
                {candidate.name}
              </button>
            </span>
          ));
          return (
            <div className="mt-1.5 text-[12px] leading-relaxed text-ink-secondary">
              <span>{t("connectors.grants.limited", { count: limited.length })}</span>{" "}
              {names}
              {limited.length > 4 && <span>{t("connectors.grants.more", { count: limited.length - 4 })}</span>}
            </div>
          );
        })()}
        {choosingWhom && (
          <div data-connect-whom={card.slug} className="mt-2">
            <div role="radiogroup" aria-label={card.label} className="inline-flex rounded-full bg-inset p-0.5">
              {(["me", "team"] as const).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  role="radio"
                  aria-checked={whom.choice === choice}
                  onClick={() => { tapHaptic(6); actions.chooseWhom(choice); }}
                  className={cn("press-scale min-h-12 rounded-full px-4 text-[12px] font-medium leading-6 active:bg-ink/[0.08]", whom.choice === choice ? "bg-raised text-ink shadow-sm" : "text-ink-secondary hover:text-ink")}
                >
                  {choice === "me" ? t("apps.whom.me") : t("apps.whom.team", { team: whom.team })}
                </button>
              ))}
            </div>
            <div className="mt-1 text-[12px] leading-5 text-ink-secondary">
              {whom.choice === "me" ? t("apps.whom.meHint") : t("apps.whom.teamHint", { team: whom.team })}
            </div>
          </div>
        )}
        {addingAccount && (
          <form
            className="mt-2 flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              tapHaptic(6);
              const alias = (aliasDraft ?? "").trim();
              if (!alias) {
                actions.aliasRequired();
                return;
              }
              actions.connect(card.slug, alias);
            }}
          >
            <input
              autoFocus
              value={aliasDraft ?? ""}
              maxLength={64}
              onChange={(event) => actions.setAliasDraft(event.target.value)}
              placeholder={t("connectors.aliasPlaceholder")}
              aria-label={accounts.length > 0
                ? t("connectors.aliasAriaAnother", { service: card.label })
                : t("connectors.aliasAriaNew", { service: card.label })}
              className="h-12 min-w-0 flex-1 rounded-full bg-inset px-3 text-[13px] text-ink placeholder:text-ink-secondary focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <button
              type="submit"
              disabled={busy || !(aliasDraft ?? "").trim()}
              className="press-scale inline-flex h-7 touch:h-12 shrink-0 items-center rounded-full bg-accent px-4 text-[13px] font-medium leading-5 text-accent-ink active:opacity-80 disabled:opacity-40"
            >
              {t("connectors.action.continue")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export const AppTile = memo(AppTileView);
