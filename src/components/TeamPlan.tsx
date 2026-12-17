import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, ChevronUp, GripVertical, Plus, X } from "lucide-react";

import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { AGUI_PLAN_AGENT_ID } from "@/lib/agui-events";
import { t } from "@/lib/i18n";
import {
  addStep,
  insertStep,
  loadPlan,
  moveStep,
  planProgress,
  removeStep,
  renameStep,
  savePlan,
  stepState,
  toggleStep,
  type TeamPlan,
  type TeamPlanStep,
} from "@/lib/team-plan";
import { ASK_DARK_PRIMARY, ASK_QUIET_BUTTON } from "./AskCard";
import { useAguiAvailable } from "./AguiProvider";
import { AguiStateSync } from "./AguiStateSync";
import { BotAvatar } from "./Avatar";
import { ELEVATED_FLOAT } from "./elevated";
import type { Bot } from "@/state/store";

function planStorage(): Storage | undefined {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

/** The plan checklist for the open thread: steps the person adds, renames, reorders and removes, with the first open
 * step marked in progress while the team works. The list is plain JSON in local storage, so it survives a reload. */
export function TeamPlanView({ threadId, active, bot }: { threadId: string; active: boolean; bot: Bot }) {
  const [plan, setPlan] = useState<TeamPlan>(() => loadPlan(planStorage(), threadId));
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [deleted, setDeleted] = useState<{ step: TeamPlanStep; index: number } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    setPlan(loadPlan(planStorage(), threadId));
    setEditingId(null);
    setDraft("");
    setAdding(false);
    setDeleted(null);
  }, [threadId]);

  useEffect(() => {
    if (!deleted) return;
    const timer = window.setTimeout(() => setDeleted(null), 5000);
    return () => window.clearTimeout(timer);
  }, [deleted]);

  useEffect(() => {
    if (!deleted) return;
    setSecondsLeft(5);
    const ticker = window.setInterval(() => setSecondsLeft((left) => Math.max(0, left - 1)), 1000);
    return () => window.clearInterval(ticker);
  }, [deleted]);

  const update = (next: TeamPlan) => {
    setPlan(next);
    savePlan(planStorage(), threadId, next);
  };
  const progress = planProgress(plan);
  const aguiAvailable = useAguiAvailable();
  const planSnapshot = useMemo(() => ({
    threadId,
    done: progress.done,
    total: progress.total,
    steps: plan.steps.map((step, index) => ({ id: step.id, text: step.text, done: step.done, state: stepState(plan, index, active) })),
  }), [plan, progress.done, progress.total, threadId, active]);

  const commitEdit = () => {
    if (!editingId) return;
    tapHaptic(20);
    update(renameStep(plan, editingId, editText));
    setEditingId(null);
  };

  return (
    <div data-team-plan="" className="px-2 pb-2">
      {aguiAvailable && (
        <AguiStateSync
          runtimeAgentId={AGUI_PLAN_AGENT_ID}
          kind="plan"
          snapshot={planSnapshot}
          description="The open thread's plan: its steps, which are done, and which step is in progress."
        />
      )}
      <div className="px-2 pb-2 pt-1">
        {progress.total > 0 && (
          <>
            <span className="block text-[12px] leading-4 text-ink-secondary tabular-nums">
              {t("team.plan.progress", { done: progress.done, total: progress.total })}
            </span>
            <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-ink/[0.08]">
              <span className="block h-full rounded-full bg-success" style={{ width: `${Math.round((progress.done / progress.total) * 100)}%` }} />
            </span>
          </>
        )}
        {progress.total === 0 && (
          <div className="flex flex-col items-center gap-2 pt-2 text-center">
            <div aria-hidden="true"><BotAvatar bot={bot} size={52} /></div>
            <p className="break-words text-[13px] leading-[18px] text-ink-secondary">{t("team.plan.empty")}</p>
          </div>
        )}
      </div>
      <ul className="divide-y divide-hairline">
        {plan.steps.map((step, index) => {
          const state = stepState(plan, index, active);
          const editing = editingId === step.id;
          return (
            <li key={step.id} data-team-plan-step={step.id} data-team-plan-state={state} className="px-1 py-1">
              <div className="flex min-w-0 items-start gap-1">
                <button
                  type="button"
                  onClick={() => { tapHaptic(step.done ? 6 : 20); update(toggleStep(plan, step.id)); }}
                  aria-label={t(step.done ? "team.plan.markUndone" : "team.plan.markDone", { text: step.text })}
                  aria-pressed={step.done}
                  className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full outline-none hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:ring-2 focus-visible:ring-accent/60"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full border-[1.5px]",
                      step.done ? "border-success bg-success text-white" : "border-ink-tertiary bg-transparent text-transparent",
                    )}
                  >
                    <Check size={16} strokeWidth={2} />
                  </span>
                </button>
                {editing ? (
                  <input
                    dir="auto"
                    value={editText}
                    autoFocus
                    onChange={(event) => setEditText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") commitEdit();
                      if (event.key === "Escape") setEditingId(null);
                    }}
                    onBlur={commitEdit}
                    aria-label={t("team.plan.renamePlaceholder")}
                    className="mt-1.5 min-w-0 flex-1 rounded-lg border border-accent bg-inset px-2 py-1.5 text-[14px] leading-5 text-ink outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => { tapHaptic(6); setEditingId(step.id); setEditText(step.text); }}
                    aria-label={t("team.plan.editStep", { text: step.text })}
                    className="press-scale min-h-12 min-w-0 flex-1 rounded-lg px-1 py-2 text-start outline-none hover:bg-ink/[0.06] active:bg-ink/[0.08] focus-visible:ring-2 focus-visible:ring-accent/60"
                  >
                    <span dir="auto" className={cn("block break-words text-[14px] leading-5 text-ink", step.done && "text-ink-tertiary")}>
                      {step.text}
                    </span>
                    {state !== "done" && (
                      <span className={cn("mt-0.5 block text-[12px] leading-4", state === "current" ? "font-medium text-accent" : "text-ink-tertiary")}>
                        {t(`team.plan.state.${state}`)}
                      </span>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { tapHaptic(6); setEditingId(step.id); setEditText(step.text); }}
                  aria-label={t("team.plan.reorderStep", { text: step.text })}
                  className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] hover:text-ink active:bg-ink/[0.12] focus-visible:ring-2 focus-visible:ring-accent/60"
                >
                  <GripVertical size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    tapHaptic(6);
                    update(removeStep(plan, step.id));
                    setDeleted({ step, index });
                  }}
                  aria-label={t("team.plan.deleteStep", { text: step.text })}
                  className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] hover:text-ink active:bg-ink/[0.12] focus-visible:ring-2 focus-visible:ring-accent/60"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              {editing && (
                <div className="flex items-center gap-1 pb-1 ps-12">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => { tapHaptic(6); update(moveStep(plan, step.id, -1)); }}
                    aria-label={t("team.plan.moveUp", { text: step.text })}
                    className={cn(ASK_QUIET_BUTTON, "press-scale min-h-12")}
                  >
                    <ChevronUp size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={index === plan.steps.length - 1}
                    onClick={() => { tapHaptic(6); update(moveStep(plan, step.id, 1)); }}
                    aria-label={t("team.plan.moveDown", { text: step.text })}
                    className={cn(ASK_QUIET_BUTTON, "press-scale min-h-12")}
                  >
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                  <button type="button" onClick={commitEdit} className={cn(ASK_QUIET_BUTTON, "press-scale min-h-12")}>
                    {t("team.plan.finishEditing")}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {deleted && (
        <div role="status" className={cn("mb-1 mt-2 flex min-h-12 items-center justify-between gap-2 rounded-[18px] px-3 py-1", ELEVATED_FLOAT)}>
          <span className="min-w-0 break-words text-[13px] leading-[18px] text-ink-secondary">{t("team.plan.deleted")}</span>
          <button
            type="button"
            onClick={() => {
              tapHaptic(6);
              update(insertStep(plan, deleted.step, deleted.index));
              setDeleted(null);
            }}
            className={cn(ASK_QUIET_BUTTON, "press-scale shrink-0 font-medium text-accent")}
          >
            {secondsLeft > 0 ? t("team.plan.undoSeconds", { seconds: secondsLeft }) : t("team.plan.undo")}
          </button>
        </div>
      )}
      {adding ? (
        <form
          className="flex items-center gap-2 px-2 pb-1 pt-2"
          onSubmit={(event) => {
            event.preventDefault();
            const next = addStep(plan, draft);
            if (next === plan) return;
            tapHaptic(20);
            update(next);
            setDraft("");
            setAdding(false);
          }}
        >
          <input
            dir="auto"
            value={draft}
            autoFocus
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") { setAdding(false); setDraft(""); }
            }}
            placeholder={t("team.plan.addPlaceholder")}
            aria-label={t("team.plan.addPlaceholder")}
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-hairline/60 bg-inset px-3 text-[14px] leading-5 text-ink outline-none placeholder:text-ink-tertiary focus:border-accent"
          />
          <button type="submit" disabled={draft.trim().length === 0} className={cn(ASK_DARK_PRIMARY, "press-scale min-h-12 shrink-0 disabled:opacity-40")}>
            {t("team.plan.add")}
          </button>
          <button
            type="button"
            onClick={() => { tapHaptic(6); setAdding(false); setDraft(""); }}
            aria-label={t("approval.action.cancel")}
            className={cn(ASK_QUIET_BUTTON, "press-scale flex min-h-12 shrink-0 items-center justify-center")}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </form>
      ) : (
        <div className="px-2 pb-1 pt-2">
          <button
            type="button"
            onClick={() => { tapHaptic(6); setAdding(true); }}
            className={cn(ASK_QUIET_BUTTON, "press-scale flex min-h-12 w-full items-center justify-start gap-2 font-medium")}
          >
            <Plus size={18} aria-hidden="true" />
            {t("team.plan.addPlaceholder")}
          </button>
        </div>
      )}
    </div>
  );
}
