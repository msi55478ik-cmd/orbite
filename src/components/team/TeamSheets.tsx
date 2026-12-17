// Feuilles de l'équipe (patterns Nod de n8n, Apache-2.0, intégrés comme
// patterns) : modèle par agent, mémoire inspectable, approbations groupées.
// Feuilles du bas bord à bord, glisser vers le bas pour fermer.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Brain, Check, ShieldCheck, Trash2, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { celebrate } from "@/lib/celebrate";
import { t } from "@/lib/i18n";
import { deleteMemoryDoc, fetchMemoryDoc, fetchMemoryJournal, fetchMemoryOverview, journalSource, journalSummary, type MemoryJournalRow, type MemoryOverview } from "@/lib/memory";
import { groupApprovals, type ApprovalGroup } from "@/lib/approval-groups";
import { collectTeamApprovals } from "@/components/TeamApprovals";
import { collectAgentNotifications, type AgentNotification } from "@/lib/agent-notifications";
import { ModelPicker } from "@/components/ModelPicker";
import { MascotAnime, mascotForBot } from "@/components/mascot-anime";
import { BotAvatar } from "@/components/Avatar";
import { useStoreDispatch } from "@/state/store-select";
import type { Bot } from "@/state/store";

export function SheetShell({ title, onClose, children, testId }: { title: string; onClose: () => void; children: ReactNode; testId: string }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startY: number; dy: number } | null>(null);
  const [detent, setDetent] = useState<"full" | "mid">("full");
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="ui-scrim fixed inset-0 z-[70] flex items-end justify-center" data-team-sheet={testId}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={title} data-sheet-detent={detent}
        className={cn("flex w-full flex-col overflow-hidden bg-app text-ink shadow-2xl transition-[max-height] duration-300 ease-out motion-reduce:transition-none", detent === "full" ? "max-h-[92dvh]" : "max-h-[55dvh]")}>
        <div
          className="flex min-h-12 shrink-0 touch-none items-center justify-between gap-3 px-5 pt-3"
          onPointerDown={(event) => { drag.current = { startY: event.clientY, dy: 0 }; }}
          onPointerMove={(event) => {
            if (!drag.current || !panelRef.current) return;
            drag.current.dy = Math.max(0, event.clientY - drag.current.startY);
            panelRef.current.style.transform = `translateY(${drag.current.dy}px)`;
          }}
          onPointerUp={() => {
            const dy = drag.current?.dy ?? 0;
            drag.current = null;
            if (panelRef.current) panelRef.current.style.transform = "";
            if (dy > 90) onClose();
            else if (dy > 36 && detent === "full") setDetent("mid");
            else if (dy > 36) onClose();
          }}
        >
          <h2 className="min-w-0 truncate text-[17px] font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label={t("common.close")}
            className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-ink/[0.06] active:bg-ink/[0.1] focus-visible:ring-2 focus-visible:ring-accent/60">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  );
}

function LocalBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-success/12 px-2.5 py-1 text-[11px] font-bold text-success">
      <ShieldCheck size={12} aria-hidden="true" />
      {t("team.local.badge")}
    </span>
  );
}

export function ModelSheet({ bot, onClose }: { bot: Bot; onClose: () => void }) {
  return (
    <SheetShell title={t("team.model.title", { name: bot.name })} onClose={onClose} testId="model">
      <p className="text-[13px] leading-[18px] text-ink-secondary">{t("team.model.help", { name: bot.name })}</p>
      <div className="mt-3">
        <ModelPicker bot={bot} contained />
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <LocalBadge />
        <span className="text-[12px] text-ink-tertiary">{t("team.local.note")}</span>
      </div>
    </SheetShell>
  );
}

export function MemorySheet({ bot, onClose }: { bot: Bot; onClose: () => void }) {
  const [overview, setOverview] = useState<MemoryOverview | null>(null);
  const [journal, setJournal] = useState<MemoryJournalRow[]>([]);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [docText, setDocText] = useState<string>("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let live = true;
    void Promise.all([fetchMemoryOverview(bot.id), fetchMemoryJournal(bot.id, 50)])
      .then(([ov, rows]) => { if (live) { setOverview(ov); setJournal(rows); } })
      .catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [bot.id]);

  const provenance = (path: string): MemoryJournalRow | undefined => journal.find((row) => row.path === path);
  const openDoc = (path: string) => {
    setOpenPath(path);
    setDocText("");
    void fetchMemoryDoc(bot.id, path).then((doc) => setDocText(doc.text)).catch(() => setError(true));
  };
  const removeDoc = (path: string) => {
    void deleteMemoryDoc(bot.id, path)
      .then(({ overview: next }) => { setOverview(next); setConfirmDelete(null); if (openPath === path) setOpenPath(null); })
      .catch(() => setError(true));
  };

  const files = [...(overview?.topics ?? []), ...(overview?.logs ?? [])];
  return (
    <SheetShell title={t("team.memory.title", { name: bot.name })} onClose={onClose} testId="memory">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] leading-[18px] text-ink-secondary">{t("team.memory.help", { name: bot.name })}</p>
        <LocalBadge />
      </div>
      {error && <p role="alert" className="mt-3 rounded-2xl bg-danger/10 px-4 py-3 text-[13px] font-medium text-danger">{t("team.memory.error")}</p>}
      {!overview && !error && <p className="mt-4 text-[13px] text-ink-tertiary">{t("team.memory.loading")}</p>}
      {overview && files.length === 0 && <p className="mt-4 text-[13px] text-ink-tertiary">{t("team.memory.empty")}</p>}
      <div className="mt-3 flex flex-col gap-2">
        {files.map((file) => {
          const source = provenance(file.path);
          const open = openPath === file.path;
          return (
            <div key={file.path} className="rounded-2xl border border-hairline bg-card">
              <div className="flex items-center gap-2 px-3 py-2">
                <button type="button" data-memory-file={file.path} aria-expanded={open}
                  onClick={() => { tapHaptic(4); if (open) setOpenPath(null); else openDoc(file.path); }}
                  className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl px-1 text-left outline-none hover:bg-ink/[0.04] focus-visible:ring-2 focus-visible:ring-accent/60">
                  <Brain size={18} aria-hidden="true" className="shrink-0 text-ink-secondary" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-ink">{file.name}</span>
                    <span className="block truncate text-[12px] text-ink-tertiary">
                      {source ? journalSummary(source, bot.name) : t("team.memory.noSource")}
                    </span>
                  </span>
                </button>
                {confirmDelete === file.path ? (
                  <button type="button" data-memory-delete-confirm={file.path}
                    onClick={() => { tapHaptic(10); removeDoc(file.path); }}
                    className="flex h-12 shrink-0 items-center rounded-full bg-danger px-3 text-[12px] font-bold text-white outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
                    {t("team.memory.deleteConfirm")}
                  </button>
                ) : (
                  <button type="button" data-memory-delete={file.path} aria-label={t("team.memory.delete", { name: file.name })}
                    onClick={() => { tapHaptic(4); setConfirmDelete(file.path); }}
                    className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary outline-none hover:bg-danger/10 hover:text-danger focus-visible:ring-2 focus-visible:ring-accent/60">
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                )}
              </div>
              {open && (
                <div className="border-t border-hairline px-4 py-3">
                  {source && (
                    <p className="text-[12px] font-medium text-ink-tertiary">
                      {t("team.memory.source", { source: journalSource(source) ?? journalSummary(source, bot.name) })}
                    </p>
                  )}
                  <p className="mt-1 whitespace-pre-wrap text-[13px] leading-[19px] text-ink-secondary">
                    {docText ? (docText.length > 600 ? `${docText.slice(0, 600)}…` : docText) : t("team.memory.loading")}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[12px] text-ink-tertiary">{t("team.local.note")}</p>
    </SheetShell>
  );
}

export function ApprovalGroupsSheet({ bots, onClose, onOpenBot }: { bots: Bot[]; onClose: () => void; onOpenBot: (bot: Bot) => void }) {
  const dispatch = useStoreDispatch();
  const groups = groupApprovals(collectTeamApprovals(bots).pending);
  const decideGroup = (group: ApprovalGroup, behavior: "allow" | "deny", always = false) => {
    tapHaptic(behavior === "allow" ? 70 : 90);
    if (behavior === "allow") celebrate("small");
    for (const item of group.items) {
      if (!item.pending) continue;
      dispatch({
        type: "decideRequest",
        threadId: item.bot.threadId,
        requestId: item.pending.requestId,
        behavior,
        message: behavior === "deny" ? "Denied by the user." : undefined,
        alwaysAllow: always && item.pending.allowKey ? { botId: item.bot.id, key: item.pending.allowKey } : undefined,
      });
    }
  };
  return (
    <SheetShell title={t("team.approvals.title")} onClose={onClose} testId="approvals">
      <p className="text-[13px] leading-[18px] text-ink-secondary">{t("team.approvals.help")}</p>
      {groups.length === 0 && <p className="mt-4 text-[13px] text-ink-tertiary">{t("team.approvals.empty")}</p>}
      <div className="mt-3 flex flex-col gap-3">
        {groups.map((group) => {
          const bot = bots.find((b) => b.id === group.botId);
          if (!bot) return null;
          const mascot = !bot.avatarUrl ? mascotForBot(bot) : null;
          return (
            <section key={group.key} data-approval-group={group.key} className="rounded-2xl border border-hairline bg-card p-3">
              <div className="flex items-center gap-3">
                {mascot ? <MascotAnime mascot={mascot} state="idle" size={34} /> : <BotAvatar bot={bot} size={34} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-bold text-ink">{bot.name}</span>
                  <span className="block text-[12px] text-ink-tertiary">{t(group.items.length === 1 ? "team.approvals.countOne" : "team.approvals.countMany", { count: group.items.length })}</span>
                </span>
                <span className="shrink-0 rounded-full bg-ink/[0.06] px-2.5 py-1 text-[11px] font-bold text-ink-secondary">{group.tool}</span>
              </div>
              <ul className="mt-2 flex flex-col gap-1">
                {group.items.slice(0, 3).map((item) => (
                  <li key={item.pending?.requestId} className="truncate text-[12.5px] text-ink-secondary">{item.pending?.detail}</li>
                ))}
              </ul>
              {group.guarded ? (
                <div className="mt-3">
                  <p className="text-[12.5px] font-medium text-warning">{t("team.approvals.guarded")}</p>
                  <button type="button" data-approval-group-examine={group.key}
                    onClick={() => { tapHaptic(6); onOpenBot(bot); onClose(); }}
                    className="mt-2 flex h-12 w-full items-center justify-center rounded-full bg-ink text-[13px] font-bold text-app outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
                    {t("team.approvals.examine")}
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex flex-col gap-2">
                  <div className="flex gap-2">
                    <button type="button" data-approval-group-allow={group.key}
                      onClick={() => decideGroup(group, "allow")}
                      className="press-shape flex h-14 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink text-[13px] font-bold text-app outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
                      <Check size={15} aria-hidden="true" />
                      {t("team.approvals.allowOnce", { count: group.items.length })}
                    </button>
                    <button type="button" data-approval-group-deny={group.key}
                      onClick={() => decideGroup(group, "deny")}
                      className="flex h-12 flex-1 items-center justify-center rounded-full bg-ink/[0.06] text-[13px] font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
                      {t("team.approvals.denyAll", { count: group.items.length })}
                    </button>
                  </div>
                  {group.canAlways && (
                    <button type="button" data-approval-group-always={group.key}
                      onClick={() => decideGroup(group, "allow", true)}
                      className="flex h-12 w-full items-center justify-center rounded-full border border-hairline text-[13px] font-bold text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
                      {t("team.approvals.always")}
                    </button>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
      <p className="mt-4 text-[12px] text-ink-tertiary">{t("team.approvals.guardrail")}</p>
    </SheetShell>
  );
}

function notificationLabel(notification: AgentNotification, bots: Bot[]): string {
  const from = bots.find((b) => b.id === notification.botId)?.name ?? "";
  const to = bots.find((b) => b.id === notification.toBotId)?.name ?? "";
  switch (notification.kind) {
    case "approval": return t(notification.count === 1 ? "team.notify.approvalOne" : "team.notify.approvalMany", { name: from, count: notification.count ?? 1 });
    case "handoff-done": return t("team.notify.handoffDone", { from, to });
    case "handoff-failed": return t("team.notify.handoffFailed", { from, to });
    case "handoff-waiting": return t("team.notify.handoffWaiting", { from, to });
    case "finished": return t("team.notify.finished", { name: from });
  }
}

export function NotificationsSheet({ bots, onClose, onOpenBot, onOpenApprovals }: {
  bots: Bot[]; onClose: () => void; onOpenBot: (bot: Bot) => void; onOpenApprovals: () => void;
}) {
  const notifications = collectAgentNotifications(bots);
  return (
    <SheetShell title={t("team.notify.title")} onClose={onClose} testId="notifications">
      {notifications.length === 0 && <p className="mt-1 text-[13px] text-ink-tertiary">{t("team.notify.empty")}</p>}
      <div className="flex flex-col gap-2">
        {notifications.map((notification) => {
          const actor = bots.find((b) => b.id === (notification.toBotId ?? notification.botId));
          if (!actor) return null;
          const mascot = !actor.avatarUrl ? mascotForBot(actor) : null;
          return (
            <div key={notification.id} data-notification={notification.kind} className="flex items-center gap-3 rounded-2xl border border-hairline bg-card px-3 py-2">
              {mascot ? <MascotAnime mascot={mascot} state={notification.kind === "approval" ? "alert" : notification.kind === "handoff-done" || notification.kind === "finished" ? "celebrate" : "idle"} size={36} /> : <BotAvatar bot={actor} size={36} />}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-bold text-ink">{notificationLabel(notification, bots)}</span>
                {notification.detail && <span className="block truncate text-[12px] text-ink-tertiary">{notification.detail}</span>}
              </span>
              <button type="button" data-notification-action={notification.id}
                onClick={() => {
                  tapHaptic(6);
                  if (notification.kind === "approval") onOpenApprovals();
                  else { onOpenBot(actor); onClose(); }
                }}
                className="press-shape flex h-14 shrink-0 items-center rounded-full bg-ink px-4 text-[13px] font-bold text-app outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
                {notification.kind === "approval" ? t("team.notify.decide") : t("team.notify.open")}
              </button>
            </div>
          );
        })}
      </div>
    </SheetShell>
  );
}
