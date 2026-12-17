import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Hand, OctagonX, X } from "lucide-react";

import { cn } from "@/lib/cn";
import { t } from "@/lib/i18n";
import { tapHaptic } from "@/lib/haptics";
import { closeTipTour, useTipTourSession } from "@/lib/tiptour/session-store";
import { createDomProvider } from "@/lib/tiptour/dom-provider";
import { runTipTour, type ApprovalRequest } from "@/lib/tiptour/loop";
import { ruleDecider } from "@/lib/tiptour/decider";
import { createJournal, type JournalEntry } from "@/lib/tiptour/journal";
import type { Approval } from "@/lib/tiptour/policy";
import type { ScreenElement } from "@/lib/tiptour/screen-model";
import { HighlightHalo } from "./HighlightHalo";

type Phase = "goal" | "running" | "done";

export function TipTourSession() {
  const { open, agentName } = useTipTourSession();
  const [phase, setPhase] = useState<Phase>("goal");
  const [goal, setGoal] = useState("");
  const [pending, setPending] = useState<ApprovalRequest | null>(null);
  const [halo, setHalo] = useState<ScreenElement | null>(null);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [stopReason, setStopReason] = useState("");
  const stopSignal = useRef({ stopped: false });
  const resolver = useRef<((a: Approval | null) => void) | null>(null);

  const decide = useCallback((decision: "allow" | "deny") => {
    tapHaptic(20);
    const resolve = resolver.current;
    resolver.current = null;
    setPending(null);
    resolve?.(
      pending
        ? { binding: pending.binding, decision, issuedAt: Date.now() }
        : null,
    );
  }, [pending]);

  const stop = useCallback(() => {
    tapHaptic(20);
    stopSignal.current.stopped = true;
    const resolve = resolver.current;
    resolver.current = null;
    setPending(null);
    resolve?.(null);
  }, []);

  const start = useCallback(async () => {
    const cleanGoal = goal.trim();
    if (!cleanGoal) return;
    stopSignal.current = { stopped: false };
    setPhase("running");
    setStopReason("");
    const journal = createJournal();
    const provider = createDomProvider((el) => setHalo(el));
    const result = await runTipTour({
      goal: cleanGoal,
      provider,
      decider: ruleDecider,
      journal,
      stopSignal: stopSignal.current,
      approve: (req) =>
        new Promise<Approval | null>((resolve) => {
          resolver.current = resolve;
          setPending(req);
        }),
    });
    setEntries([...result.journal]);
    setStopReason(result.stop);
    setHalo(null);
    setPhase("done");
  }, [goal]);

  useEffect(() => {
    if (!open) {
      stopSignal.current.stopped = true;
      setPhase("goal");
      setGoal("");
      setPending(null);
      setHalo(null);
      setEntries([]);
      setStopReason("");
    }
  }, [open]);

  if (!open) return null;

  const examples = [t("tiptour.example.settings"), t("tiptour.example.study"), t("tiptour.example.team")];

  return createPortal(
    <>
      <HighlightHalo target={halo} label={halo ? t("tiptour.halo.label", { label: halo.label }) : ""} />
      <div className="pointer-events-none fixed inset-0 z-[60] flex flex-col justify-end" role="dialog" aria-label={t("tiptour.title", { name: agentName })}>
        <div data-tiptour-session="" className="animate-spot-in pointer-events-auto flex max-h-[82%] flex-col rounded-t-[28px] bg-card pb-[env(safe-area-inset-bottom)] shadow-(--shadow-float) ring-1 ring-hairline motion-reduce:animate-none">
          <div className="flex shrink-0 items-center gap-2 px-4 pb-1 pt-4">
            <Hand size={18} aria-hidden="true" className="shrink-0 text-ink-secondary" />
            <h2 className="min-w-0 flex-1 truncate text-[17px] font-semibold leading-6 text-ink">{t("tiptour.title", { name: agentName })}</h2>
            {phase === "running" && (
              <button type="button" data-tiptour-stop="" onClick={stop}
                className="press-scale flex min-h-12 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-app focus-visible:outline-2 focus-visible:outline-focus">
                <OctagonX size={16} aria-hidden="true" />
                {t("tiptour.stop")}
              </button>
            )}
            <button type="button" aria-label={t("tiptour.close")} onClick={() => { stop(); closeTipTour(); }}
              className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {phase === "goal" && (
              <div className="flex flex-col gap-3">
                <p className="text-[14px] leading-5 text-ink-secondary">{t("tiptour.intro", { name: agentName })}</p>
                <input
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  placeholder={t("tiptour.goal.placeholder")}
                  aria-label={t("tiptour.goal.label")}
                  className="min-h-12 w-full rounded-2xl border border-hairline bg-composer px-4 text-[15px] text-ink placeholder:text-ink-tertiary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                />
                <div className="flex flex-col gap-2">
                  {examples.map((ex) => (
                    <button key={ex} type="button" onClick={() => setGoal(ex)}
                      className="press-scale flex min-h-12 items-center rounded-2xl bg-ink/[0.05] px-4 text-left text-[14px] font-medium text-ink active:bg-ink/[0.1] focus-visible:outline-2 focus-visible:outline-focus">
                      {ex}
                    </button>
                  ))}
                </div>
                <button type="button" disabled={!goal.trim()} onClick={() => void start()}
                  className="press-scale flex min-h-12 items-center justify-center rounded-full bg-ink px-5 text-[15px] font-semibold text-app disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-focus">
                  {t("tiptour.start")}
                </button>
                <p className="text-[12px] leading-4 text-ink-tertiary">{t("tiptour.privacy")}</p>
              </div>
            )}

            {phase === "running" && !pending && (
              <p role="status" className="py-3 text-[14px] font-medium leading-5 text-ink">{t("tiptour.looking", { name: agentName })}</p>
            )}

            {pending && (
              <div data-tiptour-approval="" className="flex flex-col gap-3">
                <p className="text-[13px] leading-5 text-ink-secondary">
                  {t("tiptour.approval.context", { screen: pending.screenTitle, step: pending.step, max: pending.maxSteps })}
                </p>
                <p className="text-[16px] font-semibold leading-6 text-ink">
                  {t("tiptour.approval.decision", { name: agentName, label: pending.element.label })}
                </p>
                <p className="text-[13px] leading-5 text-ink-secondary">
                  {pending.decision.confidence >= 0.8
                    ? t("tiptour.approval.sure")
                    : t("tiptour.approval.unsure", { percent: Math.round(pending.decision.confidence * 100) })}
                </p>
                <p className="text-[13px] leading-5 text-ink-secondary">{t("tiptour.approval.consequence")}</p>
                <button type="button" data-tiptour-allow="" onClick={() => decide("allow")}
                  className="press-scale flex min-h-12 items-center justify-center rounded-full bg-ink px-5 text-[15px] font-semibold text-app focus-visible:outline-2 focus-visible:outline-focus">
                  {t("tiptour.approval.allow")}
                </button>
                <div className="flex items-center gap-2">
                  <button type="button" data-tiptour-deny="" onClick={() => decide("deny")}
                    className="press-scale flex min-h-12 flex-1 items-center justify-center rounded-full bg-ink/[0.06] px-4 text-[14px] font-semibold text-ink focus-visible:outline-2 focus-visible:outline-focus">
                    {t("tiptour.approval.deny")}
                  </button>
                  <button type="button" onClick={() => { stop(); closeTipTour(); }}
                    className="flex min-h-12 items-center px-3 text-[14px] font-medium text-ink-secondary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-focus">
                    {t("tiptour.approval.endSession")}
                  </button>
                </div>
              </div>
            )}

            {phase === "done" && (
              <div className="flex flex-col gap-3">
                <p role="status" className="text-[15px] font-semibold leading-6 text-ink">{t("tiptour.done", { reason: stopReason })}</p>
                <div data-tiptour-journal="" className="flex flex-col gap-1.5 rounded-2xl bg-ink/[0.04] p-3">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-tertiary">{t("tiptour.journal.title")}</p>
                  {entries.map((e) => (
                    <p key={e.seq} className="text-[12px] leading-4 text-ink-secondary">
                      <span className="tabular-nums text-ink-tertiary">{new Date(e.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>{" "}
                      <span className="font-medium text-ink">[{e.type}]</span> {e.message}
                    </p>
                  ))}
                </div>
                <button type="button" onClick={() => closeTipTour()}
                  className="press-scale flex min-h-12 items-center justify-center rounded-full bg-ink px-5 text-[15px] font-semibold text-app focus-visible:outline-2 focus-visible:outline-focus">
                  {t("tiptour.close")}
                </button>
              </div>
            )}
          </div>

          {phase === "running" && (
            <div className="shrink-0 border-t border-hairline px-4 py-2">
              <p className={cn("text-[12px] leading-4 text-ink-tertiary")}>{t("tiptour.forbidden.note")}</p>
            </div>
          )}
        </div>
      </div>
    </>,
    document.body,
  );
}
