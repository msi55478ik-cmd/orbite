import { useEffect, useState } from "react";
import { ArrowLeft, Bell, Check, ShieldAlert } from "lucide-react";
import { BotAvatar } from "@/components/Avatar";
import { MascotAnime, mascotForBot } from "@/components/mascot-anime";
import { engineReady } from "@/components/EngineLibrary";
import { productName } from "@/lib/brand";
import { ConnectAiPlaceContext, useConnectAiSteps } from "@/lib/connect-ai-events";
import { myDefaultBot, useViewerEmail } from "@/lib/default-bot";
import { PRIVACY_DOCS_URL } from "@/lib/app-links";
import { approvalModeOptions } from "@/lib/approval-mode-options";
import { t } from "@/lib/i18n";
import { requestNotificationPermission } from "@/lib/notify";
import { aiChoices, aiWorks, firstAis, type FirstAiKind } from "@/lib/onboarding";
import type { InstanceInfo } from "@/state/store";
import { sameFields, useStoreDispatch, useStoreSelector } from "@/state/store-select";
import type { ApprovalMode } from "../../../shared/approval-mode";
import { freeFallback } from "../../../shared/ai-ranking";
import { ConnectAiDialog } from "./ConnectAi";
import { SignInPill, useSignInPill } from "./SignInPill";
import { aiRuns, useWelcomeAi } from "./welcome-ai";

const MASCOT_SIZE = 72;

function failureWords(reason: string | undefined, name: string): string {
  if (reason === "signed_out") return t("onboarding.engines.signedOut", { name });
  if (reason === "usage_limit" || reason === "credits" || reason === "rate_limit") return t("onboarding.engines.limit", { name });
  return t("onboarding.engines.noAnswer", { name });
}

/** An AI the first run can land in the chat with: one that can run a bot, isn't OpenCode's free backup and hasn't failed
 * its test message. */
export const aiReadyForChat = (instance: InstanceInfo): boolean => aiRuns(instance) && !freeFallback(instance) && instance.aiTest !== "failed";

type GuideStep = "welcome" | "agents" | "models" | "notifications" | "approvals" | "proof";
const GUIDE_ORDER: GuideStep[] = ["welcome", "agents", "models", "notifications", "approvals", "proof"];
/** The four essential settings, in order: agents, models, notifications, approvals. */
const SETTING_STEPS: GuideStep[] = ["agents", "models", "notifications", "approvals"];

/** The first run as a guided orbit (V40, after Sam's Hermes reference): one
 * decision per screen, visible progress (« Étape 2 sur 4 »), one primary
 * button, back always possible. Each step puts another agent in orbit
 * around the planet; the last step proves it works with Jules' first
 * message before the user ever reaches the chat. `onConnected` once the
 * proof is shown with a working AI; `onLater` when the user enters
 * without one. */
export function FirstAiScreen({ onConnected, onLater, usageData, onUsageData }: {
  onConnected: () => void; onLater: () => void; usageData: boolean | null; onUsageData: (on: boolean) => void;
}) {
  const dispatch = useStoreDispatch();
  const state = useStoreSelector((s) => ({ bots: s.bots, instances: s.instances }), sameFields);
  const maus = myDefaultBot(state.bots, useViewerEmail());
  const [guideStep, setGuideStep] = useState<GuideStep>("welcome");
  const [approvalChoice, setApprovalChoice] = useState<ApprovalMode>("edits");
  const [notifState, setNotifState] = useState<"idle" | "granted" | "denied">("idle");
  const [proofShown, setProofShown] = useState(false);
  // OpenCode's free model counts only once picked here.
  const [chosen, setChosen] = useState<string | null>(null);
  const tested = useWelcomeAi(state.instances, true, chosen, "meet");
  const ready = aiWorks(tested);
  const step = useConnectAiSteps("meet");
  useEffect(() => {
    if (!state.instances.length || tested?.state === "testing") return;
    step("opened", { aiReady: ready, ...(tested ? { driverKind: tested.instance.driverKind } : {}), ...(tested?.state === "failed" ? { reason: tested.reason ?? "other" } : {}) });
  }, [state.instances.length, ready, tested, step]);
  // The AI answered its test while the user is on the models step: the
  // orbit completes a little more and the guide moves on by itself.
  useEffect(() => {
    if (!ready || guideStep !== "models") return;
    const timer = setTimeout(() => setGuideStep("notifications"), 900);
    return () => clearTimeout(timer);
  }, [ready, guideStep]);
  // Jules types, then speaks: the proof that it works, inside onboarding.
  useEffect(() => {
    if (guideStep !== "proof") return;
    const reduced = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setProofShown(true), reduced ? 60 : 1100);
    return () => clearTimeout(timer);
  }, [guideStep]);
  const works = (instance: InstanceInfo) => aiRuns(instance) && !freeFallback(instance);
  // Picked and installed, still listing its models: its pill waits until its test message.
  const settling = (instance: InstanceInfo | undefined) => Boolean(instance && instance.instanceId === chosen && engineReady(instance) && !aiRuns(instance));
  // A signed-in AI whose test failed keeps its pill: reconnecting is the way back, not a vanished button.
  const first = firstAis(state.instances, works).filter(({ instance }) => (!works(instance) || instance.aiTest === "failed") && (instance.install || engineReady(instance)));
  const { recommended } = aiChoices(state.instances.filter((instance) => instance.install && !engineReady(instance)));
  const choice = (kind: FirstAiKind) => first.find((entry) => entry.kind === kind)?.instance;
  const lead = first.length ? undefined : recommended;
  const pills = {
    claude: useSignInPill(choice("claude") ?? lead, "meet"),
    chatgpt: useSignInPill(choice("chatgpt"), "meet"),
    opencode: useSignInPill(choice("opencode"), "meet"),
  };
  const shown = first.length ? first : [{ kind: "claude" as const, instance: lead }];
  const [dialog, setDialog] = useState(false);

  // Mise en orbite progressive : chaque étape met un agent de plus en
  // orbite autour de la planète ; l'étape finale montre le système complet.
  const testing = tested?.state === "testing" ? tested.instance.instanceId : null;
  const orbitMoons = state.bots.flatMap((bot) => {
    const mascot = mascotForBot(bot);
    return mascot && bot.id !== maus?.id ? [{ bot, mascot }] : [];
  }).slice(0, 7);
  const moonsTotal = orbitMoons.length;
  const orbitVisible = guideStep === "proof" || guideStep === "approvals"
    ? moonsTotal
    : guideStep === "notifications"
      ? Math.max(2, Math.ceil((moonsTotal * 2) / 3))
      : guideStep === "models"
        ? ready ? moonsTotal : testing !== null || shown.some(({ instance }) => settling(instance)) ? Math.ceil(moonsTotal / 2) : Math.min(2, moonsTotal)
        : Math.min(2, moonsTotal);
  const waitsFor = shown.some(({ instance }) => instance?.instanceId === testing) ? testing : shown[0]?.instance?.instanceId;
  const failure = shown.map(({ kind }) => pills[kind].error).find(Boolean)
    ?? (tested?.state === "failed" ? failureWords(tested.reason, tested.instance.displayName) : null);

  const stepIndex = GUIDE_ORDER.indexOf(guideStep);
  const settingIndex = SETTING_STEPS.indexOf(guideStep);
  const progressLabel = guideStep === "welcome"
    ? t("onboarding.guide.welcomeLabel")
    : guideStep === "proof"
      ? t("onboarding.guide.ready")
      : t("onboarding.guide.step", { n: settingIndex + 1, total: SETTING_STEPS.length });
  const goBack = () => setGuideStep(GUIDE_ORDER[Math.max(0, stepIndex - 1)]!);
  const goNext = () => setGuideStep(GUIDE_ORDER[Math.min(GUIDE_ORDER.length - 1, stepIndex + 1)]!);
  const leaveLater = () => { step("later"); onLater(); };

  const enableNotifications = async () => {
    const result = await requestNotificationPermission().catch(() => null);
    if (result === "granted") {
      setNotifState("granted");
      setTimeout(() => setGuideStep("approvals"), 700);
    } else {
      setNotifState("denied");
    }
  };
  const applyApprovals = () => {
    for (const bot of state.bots) {
      dispatch({ type: "updateBot", botId: bot.id, patch: { approvalMode: approvalChoice, applyToAllThreads: true } });
    }
    goNext();
  };

  const centralMascot = (maus && mascotForBot(maus)) || "jules";
  const agentsListed = [...state.bots].sort((a, b) => {
    const rank = (bot: typeof a) => (mascotForBot(bot) === "jules" ? 0 : bot.id === maus?.id ? 1 : 2);
    return rank(a) - rank(b);
  }).slice(0, 8);
  const approvalOptions = approvalModeOptions().filter((option) => option.mode === "ask" || option.mode === "edits" || option.mode === "auto");

  const primaryClass = "press-scale flex h-14 w-full max-w-[360px] items-center justify-center rounded-full bg-ink px-6 text-[15px] font-semibold text-app shadow-(--shadow-float) outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-focus/60 disabled:cursor-default disabled:opacity-40";
  const primaryFooterClass = "sticky bottom-0 mt-auto flex w-full flex-col items-center bg-gradient-to-t from-app via-app/95 to-transparent pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-6";
  const quietClass = "press-scale inline-flex min-h-12 items-center rounded-full px-4 text-[13px] font-medium text-ink-secondary outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-focus/60";

  return (
    <ConnectAiPlaceContext.Provider value="meet">
      <div data-onboarding-guide={guideStep} className="flex min-h-full w-full flex-col items-center px-4 pb-10 pt-4 text-center">
        <div className="flex w-full max-w-[420px] items-center gap-2">
          {guideStep !== "welcome" ? (
            <button type="button" data-guide-back="" onClick={goBack} aria-label={t("onboarding.guide.back")} className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full border border-hairline bg-card text-ink shadow-(--shadow-float) outline-none focus-visible:ring-2 focus-visible:ring-focus/60">
              <ArrowLeft size={19} aria-hidden="true" />
            </button>
          ) : <span aria-hidden="true" className="size-12 shrink-0" />}
          <div className="flex flex-1 flex-col items-center gap-1.5">
            <p data-guide-progress="" role="status" className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-tertiary">{progressLabel}</p>
            <div aria-hidden="true" className="flex w-full max-w-[220px] gap-1.5">
              {SETTING_STEPS.map((name, index) => (
                <span key={name} className={`h-1 flex-1 rounded-full transition-colors duration-500 motion-reduce:transition-none ${guideStep === "proof" || index <= settingIndex ? "bg-accent" : "bg-ink/10"}`} />
              ))}
            </div>
          </div>
          <span aria-hidden="true" className="size-12 shrink-0" />
        </div>

        <div data-onboarding-orbit="" role="img" aria-label={t("orbite.onboarding.orbit")} className="relative mt-2 shrink-0" style={{ width: 280, height: 150 }}>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 280 150" aria-hidden="true" focusable="false">
            <ellipse cx="140" cy="75" rx="118" ry="52" fill="none" stroke="var(--color-hairline)" strokeWidth="1.5" strokeDasharray="0.1 7" strokeLinecap="round" />
            <ellipse cx="140" cy="75" rx="118" ry="52" fill="none" stroke="var(--color-accent)" strokeOpacity="0.16" strokeWidth="5" />
          </svg>
          <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2" style={{ width: MASCOT_SIZE }}>
            <MascotAnime mascot={centralMascot} state={failure && guideStep === "models" ? "alert" : guideStep === "models" && !ready ? "think" : "idle"} size={MASCOT_SIZE} onTap={() => {}} />
          </span>
          {orbitMoons.map(({ bot, mascot }, index) => {
            const angle = (index / Math.max(1, orbitMoons.length)) * Math.PI * 2 - Math.PI / 2;
            const x = 140 + Math.cos(angle) * 118;
            const y = 75 + Math.sin(angle) * 52;
            const visible = index < orbitVisible;
            return (
              <span key={bot.id} data-onboarding-moon={bot.id} aria-hidden="true"
                className="absolute flex -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-[cubic-bezier(0.22,1.2,0.36,1)] motion-reduce:transition-none"
                style={{ left: x, top: y, opacity: visible ? 1 : 0, transform: `translate(-50%,-50%) scale(${visible ? 1 : 0.4})`, transitionDelay: `${index * 90}ms` }}>
                <MascotAnime mascot={mascot} state={guideStep === "models" && !ready ? "think" : "idle"} size={30} />
              </span>
            );
          })}
        </div>

        {guideStep === "welcome" && (
          <>
            <h1 id="welcome-title" className="mt-4 max-w-[560px] text-[28px] font-normal leading-[34px] tracking-[-0.02em] text-ink">
              {t("onboarding.welcome.title", { app: productName() })}
            </h1>
            <p className="mt-3 max-w-[420px] text-[15px] font-medium leading-6 text-ink">{t("onboarding.guide.advantage")}</p>
            <p className="mt-2 max-w-[420px] text-[14px] leading-5 text-ink-secondary">{t("onboarding.welcome.connect")}</p>
            <div className={primaryFooterClass}>
              <button type="button" data-guide-primary="" onClick={goNext} className={primaryClass}>{t("onboarding.guide.start")}</button>
              <button type="button" data-welcome-later="" onClick={leaveLater} className={quietClass}>{t("onboarding.meet.setupLater")}</button>
            </div>
            {usageData !== null && <label className="mt-6 flex min-h-12 max-w-[420px] cursor-pointer items-start gap-2 py-2 text-left text-[12px] leading-[18px] text-ink-secondary">
              <input type="checkbox" data-welcome-usage-data="" checked={usageData} onChange={(event) => onUsageData(event.target.checked)}
                style={usageData ? { backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4.5 12.5l5 5 10-11'/%3E%3C/svg%3E\")", backgroundSize: "22px", backgroundPosition: "center", backgroundRepeat: "no-repeat" } : undefined}
                className="size-12 shrink-0 cursor-pointer appearance-none rounded-2xl border-2 border-hairline bg-card outline-none checked:border-accent checked:bg-accent focus-visible:ring-2 focus-visible:ring-accent/60" />
              <span>
                {t("onboarding.welcome.usageData")}{" · "}
                <a href={PRIVACY_DOCS_URL} target="_blank" rel="noopener noreferrer" className="-mx-1 inline-flex min-h-12 items-center px-1 text-accent-text hover:underline">{t("onboarding.welcome.usageDataLink")}</a>
              </span>
            </label>}
          </>
        )}

        {guideStep === "agents" && (
          <>
            <h1 className="mt-4 text-[24px] font-normal leading-[30px] tracking-[-0.02em] text-ink">{t("onboarding.guide.agents.title")}</h1>
            <p className="mt-2 max-w-[420px] text-[14px] leading-5 text-ink-secondary">{t("onboarding.guide.agents.body")}</p>
            <ul data-guide-agents="" className="mt-6 flex w-full max-w-[420px] flex-col gap-2 text-left">
              {agentsListed.map((bot) => {
                const mascot = mascotForBot(bot);
                const role = ((bot.soul ?? "").replace(/\s+/g, " ").trim().split(". ")[0] ?? "").slice(0, 110);
                return (
                  <li key={bot.id} className="flex min-h-16 items-center gap-3 rounded-3xl border border-hairline/60 bg-card px-4 py-3">
                    <span className="flex size-11 shrink-0 items-center justify-center">
                      {mascot ? <MascotAnime mascot={mascot} state="idle" size={40} /> : <BotAvatar bot={bot} size={40} state="idle" motion="none" motionKey={0} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                        {bot.name}
                        {mascot === "jules" && <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-text">{t("onboarding.guide.agents.center")}</span>}
                      </span>
                      <span className="block break-words line-clamp-2 text-[12.5px] leading-4 text-ink-secondary">{role || t("onboarding.guide.agents.roleDefault")}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className={primaryFooterClass}>
              <button type="button" data-guide-primary="" onClick={goNext} className={primaryClass}>{t("onboarding.guide.continue")}</button>
            </div>
          </>
        )}

        {guideStep === "models" && (
          <>
            <h1 className="mt-4 text-[24px] font-normal leading-[30px] tracking-[-0.02em] text-ink">{t("onboarding.guide.models.title")}</h1>
            <p className="mt-2 max-w-[420px] text-[14px] leading-5 text-ink-secondary">{t("onboarding.guide.models.body")}</p>
            <div data-first-ais="" className="mt-7 flex w-full max-w-[360px] flex-col items-center gap-2">
              {shown.map(({ kind, instance }, index) => (
                <SignInPill key={kind} pill={pills[kind]} instance={instance} quiet={index > 0}
                  name={kind === "chatgpt" ? t("cloudSignIn.codex") : undefined}
                  setUp={kind === "chatgpt" && instance?.snapshot.state !== "available"}
                  waiting={(testing !== null && instance?.instanceId === waitsFor) || settling(instance)}
                  failed={instance?.aiTest === "failed"}
                  onRetryTest={tested?.state === "failed" && tested.instance.instanceId === instance?.instanceId ? () => tested.retry() : undefined}
                  onDialog={() => setDialog(true)} onPick={instance && (() => setChosen(instance.instanceId))} />
              ))}
            </div>
            {(testing !== null || shown.some(({ instance }) => settling(instance))) && (
              <p role="status" aria-live="polite" className="mt-3 text-[13px] leading-[18px] text-ink-secondary">
                {testing !== null ? t("onboarding.progress.testing", { name: tested?.instance.displayName ?? "" }) : t("onboarding.progress.settling", { name: shown.find(({ instance }) => settling(instance))?.instance?.displayName ?? "" })}
              </p>
            )}
            {failure && <p role="alert" className="mt-3 max-w-[420px] text-[13px] leading-[18px] text-danger">{failure}</p>}
            <div className="mt-7 flex w-full flex-col items-center gap-1">
              <button type="button" data-guide-primary="" onClick={goNext} disabled={!ready} className={primaryClass}>{t("onboarding.guide.continue")}</button>
              <p className="flex flex-wrap items-center justify-center">
                <button type="button" onClick={() => setDialog(true)} className={quietClass}>{t("onboarding.meet.otherWays")}</button>
                <span aria-hidden="true" className="text-ink-tertiary">·</span>
                <button type="button" data-guide-skip-ai="" onClick={goNext} className={quietClass}>{t("onboarding.guide.models.skip")}</button>
              </p>
            </div>
          </>
        )}

        {guideStep === "notifications" && (
          <>
            <h1 className="mt-4 text-[24px] font-normal leading-[30px] tracking-[-0.02em] text-ink">{t("onboarding.guide.notif.title")}</h1>
            <p className="mt-2 max-w-[420px] text-[14px] leading-5 text-ink-secondary">{t("onboarding.guide.notif.body")}</p>
            <span aria-hidden="true" className="mt-7 flex size-16 items-center justify-center rounded-full bg-accent/12 text-accent-text">
              <Bell size={28} />
            </span>
            {notifState !== "idle" && (
              <p role="status" className="mt-4 max-w-[420px] text-[13px] leading-[18px] text-ink-secondary">
                {t(notifState === "granted" ? "onboarding.guide.notif.granted" : "onboarding.guide.notif.denied")}
              </p>
            )}
            <div className="mt-7 flex w-full flex-col items-center gap-1">
              {notifState === "idle" ? (
                <button type="button" data-guide-primary="" onClick={() => void enableNotifications()} className={primaryClass}>{t("onboarding.guide.notif.enable")}</button>
              ) : (
                <button type="button" data-guide-primary="" onClick={goNext} className={primaryClass}>{t("onboarding.guide.continue")}</button>
              )}
              <button type="button" onClick={goNext} className={quietClass}>{t("onboarding.guide.notif.later")}</button>
            </div>
          </>
        )}

        {guideStep === "approvals" && (
          <>
            <h1 className="mt-4 text-[24px] font-normal leading-[30px] tracking-[-0.02em] text-ink">{t("onboarding.guide.approvals.title")}</h1>
            <p className="mt-2 max-w-[420px] text-[14px] leading-5 text-ink-secondary">{t("onboarding.guide.approvals.body")}</p>
            <div role="radiogroup" aria-label={t("onboarding.guide.approvals.title")} className="mt-6 flex w-full max-w-[420px] flex-col gap-2 text-left">
              {approvalOptions.map((option) => {
                const selected = approvalChoice === option.mode;
                const Icon = option.Icon;
                return (
                  <button key={option.mode} type="button" role="radio" aria-checked={selected} data-guide-approval={option.mode}
                    onClick={() => setApprovalChoice(option.mode)}
                    className={`press-scale flex min-h-16 items-start gap-3 rounded-3xl border px-4 py-3.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-focus/60 ${selected ? "border-accent bg-accent/10" : "border-hairline/60 bg-card"}`}>
                    <span aria-hidden="true" className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full ${selected ? "bg-accent text-white" : "bg-ink/[0.06] text-ink-secondary"}`}>
                      <Icon size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                        {option.label}
                        {option.mode === "edits" && <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-text">{t("onboarding.guide.approvals.recommended")}</span>}
                      </span>
                      <span className="mt-0.5 block text-[12.5px] leading-4 text-ink-secondary">{option.description}</span>
                    </span>
                    {selected && <Check size={18} aria-hidden="true" className="mt-1 shrink-0 text-accent-text" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 w-full max-w-[420px] rounded-3xl border border-warning/30 bg-warning/[0.07] px-4 py-3.5 text-left">
              <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
                <ShieldAlert size={16} aria-hidden="true" className="text-warning" />
                {t("onboarding.guide.never.title")}
              </p>
              <ul className="mt-2 flex flex-col gap-1.5 text-[12.5px] leading-4 text-ink-secondary">
                <li>{t("onboarding.guide.never.1")}</li>
                <li>{t("onboarding.guide.never.2")}</li>
                <li>{t("onboarding.guide.never.3")}</li>
              </ul>
            </div>
            <div className={primaryFooterClass}>
              <button type="button" data-guide-primary="" onClick={applyApprovals} className={primaryClass}>{t("onboarding.guide.continue")}</button>
            </div>
          </>
        )}

        {guideStep === "proof" && (
          <>
            <h1 className="mt-4 text-[24px] font-normal leading-[30px] tracking-[-0.02em] text-ink">{t("onboarding.guide.proof.title")}</h1>
            <div data-guide-proof="" className="mt-7 flex w-full max-w-[420px] flex-col items-start gap-1.5 text-left">
              <span className="ps-1 text-[12px] font-semibold text-ink-secondary">{agentsListed[0]?.name ?? "Jules"}</span>
              {proofShown ? (
                <p className="animate-msg-in max-w-[320px] rounded-3xl rounded-bl-md border border-hairline/60 bg-card px-4 py-3 text-[14px] leading-5 text-ink shadow-(--shadow-float) motion-reduce:animate-none">
                  {t(ready ? "onboarding.guide.proof.message" : "onboarding.guide.proof.messageNoAi")}
                </p>
              ) : (
                <p role="status" aria-label={t("onboarding.guide.proof.typing")} className="flex items-center gap-1.5 rounded-3xl rounded-bl-md border border-hairline/60 bg-card px-4 py-3.5">
                  <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-ink-tertiary motion-reduce:animate-none" />
                  <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-ink-tertiary [animation-delay:150ms] motion-reduce:animate-none" />
                  <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-ink-tertiary [animation-delay:300ms] motion-reduce:animate-none" />
                </p>
              )}
            </div>
            <div data-guide-recap="" className="mt-8 w-full max-w-[420px] rounded-3xl border border-hairline bg-card p-4 text-left shadow-(--shadow-float)">
              <p className="text-[13px] font-bold text-ink">{t("onboarding.guide.proof.recap.title")}</p>
              <ul className="mt-2 flex flex-col gap-1.5 text-[13px] text-ink-secondary">
                <li>{t("onboarding.guide.proof.recap.agents", { count: state.bots.length })}</li>
                <li>{t("onboarding.guide.proof.recap.approvals", { mode: approvalOptions.find((option) => option.mode === approvalChoice)?.label ?? approvalChoice })}</li>
                <li>{t(notifState === "granted" ? "onboarding.guide.proof.recap.notificationsOn" : "onboarding.guide.proof.recap.notificationsOff")}</li>
                <li>{t("onboarding.guide.proof.recap.local")}</li>
              </ul>
            </div>
            <div className={primaryFooterClass}>
              <button type="button" data-guide-primary="" disabled={!proofShown} onClick={() => (ready ? onConnected() : leaveLater())} className={primaryClass}>
                {t(ready ? "onboarding.guide.proof.enter" : "onboarding.guide.proof.enterNoAi")}
              </button>
            </div>
          </>
        )}

        {dialog && <ConnectAiDialog tested={tested} onChoose={setChosen} onClose={() => setDialog(false)} />}
      </div>
    </ConnectAiPlaceContext.Provider>
  );
}
