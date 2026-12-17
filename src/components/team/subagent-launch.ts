import { useEffect, useSyncExternalStore } from "react";
import { t } from "@/lib/i18n";
import { bindSubagentThread, loadSubagents, saveSubagents, type SubagentRecord } from "@/lib/subagents";
import type { Action, Bot } from "@/state/store";
import { newChatThreadId } from "@/state/new-chat";
import { openBotThread } from "@/state/thread-navigation";

// Registre partagé des sous-agents-lunes : la sidebar (orbites), le tableau
// des tâches et les cartes lisent le même état, persisté en localStorage.

let records: SubagentRecord[] = loadSubagents();
const watchers = new Set<() => void>();

function publish(next: SubagentRecord[]): void {
  records = next;
  saveSubagents(records);
  for (const watch of Array.from(watchers)) watch();
}

export function useSubagents(bots: readonly Bot[]): SubagentRecord[] {
  const current = useSyncExternalStore(
    (watch) => { watchers.add(watch); return () => { watchers.delete(watch); }; },
    () => records,
    () => records,
  );
  // Lie les sous-agents en lancement à leur tâche réelle dès qu'elle paraît.
  useEffect(() => {
    const boundIds = new Set(current.map((record) => record.threadId).filter((id): id is string => Boolean(id)));
    let changed = false;
    const next = current.map((record) => {
      const bound = bindSubagentThread(record, bots.find((bot) => bot.id === record.parentBotId), boundIds);
      if (bound.threadId && bound.threadId !== record.threadId) { boundIds.add(bound.threadId); changed = true; }
      return bound;
    });
    if (changed) publish(next);
  }, [bots, current]);
  return current;
}

export function stopSubagent(record: SubagentRecord, dispatch: (action: Action) => void): void {
  if (record.threadId) dispatch({ type: "interrupt", botId: record.parentBotId, threadId: record.threadId });
  publish(records.map((candidate) => (candidate.id === record.id ? { ...candidate, stoppedAt: Date.now() } : candidate)));
}

/**
 * Lance un sous-agent : une tâche fraîche chez l'agent parent, la mission
 * comme premier message, puis retour à la conversation d'origine — le
 * sous-agent travaille sans voler l'écran. Il apparaît comme une petite
 * lune en orbite autour de son parent.
 */
export function launchSubagent(
  dispatch: (action: Action) => void,
  parent: Bot,
  mission: string,
  restore: { bot: Bot; threadId: string; threadsShown: boolean } | null,
  modelLabel: string,
  budgetLabel: string | null,
): SubagentRecord {
  const record: SubagentRecord = {
    id: `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    parentBotId: parent.id,
    mission: mission.trim(),
    modelLabel,
    budgetLabel,
    startedAt: Date.now(),
    threadId: null,
    stoppedAt: null,
  };
  publish([...records, record]);
  dispatch({ type: "newTask", botId: parent.id });
  dispatch({
    type: "send",
    botId: parent.id,
    text: t("subagent.missionMessage", { mission: record.mission }),
    threadId: newChatThreadId(parent.id),
  });
  if (restore && restore.bot.id !== parent.id) {
    openBotThread(dispatch, restore.bot, restore.threadId, restore.threadsShown);
  }
  return record;
}

/** Passe le relais d'une tâche à un autre agent : une tâche fraîche chez
 * lui, avec la mission de reprise, sans quitter l'écran courant. */
export function handoffTask(
  dispatch: (action: Action) => void,
  target: Bot,
  title: string,
  fromName: string,
  restore: { bot: Bot; threadId: string; threadsShown: boolean } | null,
): void {
  dispatch({ type: "newTask", botId: target.id });
  dispatch({
    type: "send",
    botId: target.id,
    text: t("kanban.handoffMessage", { title, from: fromName }),
    threadId: newChatThreadId(target.id),
  });
  if (restore && restore.bot.id !== target.id) {
    openBotThread(dispatch, restore.bot, restore.threadId, restore.threadsShown);
  }
}
