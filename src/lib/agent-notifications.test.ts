import { describe, expect, it } from "vitest";
import type { Bot } from "@/state/store";
import { collectAgentNotifications } from "./agent-notifications";

const bot = (patch: Partial<Bot>): Bot => ({ id: "jules", name: "Jules", messages: [], tasks: [], ...patch } as Bot);

describe("notifications des agents", () => {
  it("signale les tâches finies non lues, jamais les tâches en cours", () => {
    const notes = collectAgentNotifications([bot({
      tasks: [
        { threadId: "t1", title: "Résumé du cours", unread: true, busy: false, createdAt: 100, updatedAt: 500 },
        { threadId: "t2", title: "En cours", unread: true, busy: true, createdAt: 100 },
        { threadId: "t3", title: "Déjà lue", unread: false, busy: false, createdAt: 100 },
      ] as Bot["tasks"],
    })]);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ kind: "finished", detail: "Résumé du cours", at: 500 });
  });

  it("un relais terminé devient une notification actionnable", () => {
    const jules = bot({
      messages: [{
        id: "m1", role: "bot", kind: "text", text: "À toi de rédiger.", at: 900,
        comm: { groupId: "g", withBotId: "stitch", withName: "Stitch", withColor: "blue" },
        handoff: { id: "h1", state: "done", at: 900 },
      }] as Bot["messages"],
    });
    const stitch = bot({ id: "stitch", name: "Stitch" });
    const notes = collectAgentNotifications([jules, stitch]);
    expect(notes[0]).toMatchObject({ kind: "handoff-done", botId: "jules", toBotId: "stitch" });
  });

  it("trie du plus récent et reste borné", () => {
    const tasks = Array.from({ length: 20 }, (_, i) => ({ threadId: `t${i}`, title: `T${i}`, unread: true, busy: false, createdAt: i, updatedAt: i }));
    const notes = collectAgentNotifications([bot({ tasks: tasks as Bot["tasks"] })]);
    expect(notes).toHaveLength(12);
    expect(notes[0].at).toBe(19);
  });
});
