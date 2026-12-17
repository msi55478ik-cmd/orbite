import { describe, expect, it } from "vitest";
import type { Bot, Task } from "@/state/store";
import { kanbanCards, kanbanColumnOf, resolveKanbanDrop } from "./kanban";

const task = (patch: Partial<Task> = {}): Task => ({ threadId: "t1", title: "Tâche", createdAt: 1000, ...patch });
const bot = (patch: Partial<Bot> = {}): Bot => ({ id: "jules", name: "Jules", threadId: "t1", tasks: [task()], ...patch }) as Bot;

describe("kanbanColumnOf", () => {
  it("met une tâche qui attend la personne dans À faire", () => {
    expect(kanbanColumnOf(task({ activity: "waiting-on-you" }))).toBe("todo");
    expect(kanbanColumnOf(task({ openAsks: 2 }))).toBe("todo");
  });
  it("met une tâche occupée dans En cours", () => {
    expect(kanbanColumnOf(task({ busy: true }))).toBe("doing");
    expect(kanbanColumnOf(task({ activity: "working" }))).toBe("doing");
    expect(kanbanColumnOf(task({ waitingForTeammates: true }))).toBe("doing");
  });
  it("met le reste dans Terminé", () => {
    expect(kanbanColumnOf(task())).toBe("done");
  });
});

describe("kanbanCards", () => {
  it("range les tâches par colonne, triées par récence, terminées limitées", () => {
    const bots = [bot({
      tasks: [
        task({ threadId: "a", activity: "waiting-on-you", updatedAt: 5 }),
        task({ threadId: "b", busy: true, updatedAt: 9 }),
        ...Array.from({ length: 8 }, (_, i) => task({ threadId: `d${i}`, updatedAt: i })),
      ],
    })];
    const columns = kanbanCards(bots, new Set(["jules"]));
    expect(columns.todo.map((c) => c.task.threadId)).toEqual(["a"]);
    expect(columns.doing.map((c) => c.task.threadId)).toEqual(["b"]);
    expect(columns.doing[0]!.handoffActive).toBe(true);
    expect(columns.done).toHaveLength(6);
    expect(columns.done[0]!.task.threadId).toBe("d7");
  });
  it("ignore les agents cachés et les tâches archivées", () => {
    const columns = kanbanCards([bot({ hidden: true }), bot({ id: "jojo", tasks: [task({ archivedAt: 1 })] })]);
    expect(columns.todo).toEqual([]);
    expect(columns.doing).toEqual([]);
    expect(columns.done).toEqual([]);
  });
});

describe("resolveKanbanDrop", () => {
  const card = { column: "todo" as const, bot: bot() };
  it("sur un autre agent : relais", () => {
    expect(resolveKanbanDrop(card, { botId: "jojo" })).toEqual({ kind: "reassign", botId: "jojo" });
  });
  it("sur son propre agent : rien", () => {
    expect(resolveKanbanDrop(card, { botId: "jules" })).toEqual({ kind: "none" });
  });
  it("sur une autre colonne : ouvrir", () => {
    expect(resolveKanbanDrop(card, { column: "doing" })).toEqual({ kind: "open", column: "doing" });
  });
  it("sur sa colonne : rien", () => {
    expect(resolveKanbanDrop(card, { column: "todo" })).toEqual({ kind: "none" });
  });
});
