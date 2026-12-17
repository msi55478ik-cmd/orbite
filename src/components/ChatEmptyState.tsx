import { useEffect, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import type { Bot } from "@/state/store";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { localizedTaskTitle } from "@/lib/task-title";
import { agentAccent } from "@/lib/agent-color";
import { MAUS_COLORS } from "@/lib/mascot";
import { outlawAgentNamed } from "@/lib/outlaw-agents";

/** A chat with no messages yet. The chat header already carries the agent's name and role, so
 * this surface keeps one focal point: the mascot beside the greeting, then the useful actions. */
export function EmptyChat({ bot }: { bot: Bot }) {
  const dispatch = useStoreDispatch();
  const profileName = useStoreSelector((state) => state.config?.profile?.name);
  const hour = new Date().getHours();
  const greeting = t(hour < 5 ? "chat.greeting.night" : hour < 12 ? "chat.greeting.morning" : hour < 18 ? "chat.greeting.afternoon" : "chat.greeting.evening");
  const greetingLine = profileName ? t("chat.greeting.withName", { greeting, name: profileName }) : greeting;
  const last = (bot.tasks ?? [])
    .filter((task) => task.threadId !== bot.threadId && !task.routineRunId)
    .sort((a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt))[0];
  const firstRun = (bot.tasks ?? []).every((task) => task.threadId === bot.threadId) && (bot.messages ?? []).length === 0;
  const [wakeStep, setWakeStep] = useState(0);
  useEffect(() => {
    if (!firstRun) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setWakeStep(3); return; }
    const timers = [700, 1500, 2300].map((ms, index) => window.setTimeout(() => setWakeStep(index + 1), ms));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [firstRun]);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-2">
      <div className="m-auto flex w-full flex-col gap-3">
      <div className="px-1 pt-2">
        <div className="min-w-0">
          <div className="text-[28px] font-semibold leading-9 tracking-[-0.01em] text-ink [@media(max-height:740px)]:text-[24px] [@media(max-height:740px)]:leading-7">{greetingLine}<span style={{ color: agentAccent(outlawAgentNamed(bot.name)?.bodyColor ?? MAUS_COLORS[bot.color], false) }}>.</span></div>
          <div className="mt-1 text-[15px] leading-6 text-ink-secondary">{t("chat.greeting.promptNamed", { name: bot.name })}</div>
        </div>
      </div>
      {firstRun && (
        <div data-onboarding-wake="" className="rounded-2xl border border-hairline bg-card px-4 py-3 shadow-(--shadow-float)">
          <p className="text-[13px] font-bold text-ink">{t("onboarding.wake.title")}</p>
          <ol className="mt-2 flex flex-col gap-1.5">
            {(["onboarding.wake.step1", "onboarding.wake.step2", "onboarding.wake.step3"] as const).map((key, index) => (
              <li key={key} className={`flex items-center gap-2.5 text-[13px] transition-opacity duration-300 motion-reduce:transition-none ${wakeStep > index ? "text-ink opacity-100" : "text-ink-tertiary opacity-45"}`}>
                <span aria-hidden="true" className={`flex size-6 shrink-0 items-center justify-center rounded-full ${wakeStep > index ? "bg-success text-white" : "bg-ink/[0.08] text-ink-tertiary"}`}>
                  {wakeStep > index ? <Check size={13} /> : <span className="text-[11px] font-bold tabular-nums">{index + 1}</span>}
                </span>
                {t(key)}
              </li>
            ))}
          </ol>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <div className="px-1 text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-tertiary">{t("chat.suggest.title")}</div>
        <div data-suggest-rail="" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(["chat.suggest.plan", "chat.suggest.explain", "chat.suggest.idea"] as const).map((key) => (
            <button key={key} type="button" data-suggest-moon={key}
              onClick={() => { tapHaptic(6); dispatch({ type: "send", botId: bot.id, threadId: bot.threadId, text: t(key), sendId: crypto.randomUUID() }); }}
              className="press-scale flex min-h-12 shrink-0 items-center gap-2 rounded-full border border-ink/10 bg-card py-2 pl-3 pr-4 text-left shadow-(--shadow-float) ring-[0.5px] ring-ink/10 active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus">
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: agentAccent(outlawAgentNamed(bot.name)?.bodyColor ?? MAUS_COLORS[bot.color], false) }} />
              <span className="whitespace-nowrap text-[13px] font-semibold leading-[18px] text-ink">{t(key)}</span>
            </button>
          ))}
        </div>
      </div>
      {last && (
        <button type="button" onClick={() => { tapHaptic(6); dispatch({ type: "switchTask", botId: bot.id, threadId: last.threadId }); }}
          className="press-scale flex min-h-12 items-center gap-2 rounded-2xl border border-ink/10 bg-card px-4 py-3 text-left [@media(max-height:740px)]:py-2 shadow-(--shadow-float) ring-[0.5px] ring-ink/10 active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus">
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-semibold leading-5 text-ink">{t("chat.resumeLast")}</span>
            <span dir="auto" className="block truncate text-[12px] leading-4 text-ink-secondary">{localizedTaskTitle(last.title)}</span>
          </span>
          <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-ink-tertiary rtl:-scale-x-100" />
        </button>
      )}
      </div>
    </div>
  );
}
