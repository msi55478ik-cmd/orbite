import { describe, expect, it } from "vitest";
import type { Bot } from "@/state/store";
import { bindSubagentThread, loadSubagents, orbitingSubagents, saveSubagents, subagentStatus, type SubagentRecord } from "./subagents";

const record = (patch: Partial<SubagentRecord> = {}): SubagentRecord => ({
  id: "s1", parentBotId: "jules", mission: "Résume le rapport", modelLabel: "m", budgetLabel: null,
  startedAt: 10_000, threadId: null, stoppedAt: null, ...patch,
});
const bot = (tasks: Bot["tasks"] = []): Bot => ({ id: "jules", name: "Jules", threadId: "main", tasks }) as Bot;

describe("bindSubagentThread", () => {
  it("lie la tâche créée après le lancement, pas encore liée", () => {
    const bound = bindSubagentThread(record(), bot([
      { threadId: "old", title: "Avant", createdAt: 1000 },
      { threadId: "new", title: "Mission", createdAt: 11_000 },
    ]), new Set());
    expect(bound.threadId).toBe("new");
  });
  it("ne relie pas une tâche déjà prise par un autre sous-agent", () => {
    const bound = bindSubagentThread(record(), bot([{ threadId: "new", title: "Mission", createdAt: 11_000 }]), new Set(["new"]));
    expect(bound.threadId).toBeNull();
  });
  it("garde le fil déjà lié", () => {
    expect(bindSubagentThread(record({ threadId: "x" }), bot(), new Set()).threadId).toBe("x");
  });
});

describe("subagentStatus", () => {
  it("lancement sans fil, travail quand la tâche est occupée, terminé sinon", () => {
    expect(subagentStatus(record(), bot())).toBe("launching");
    expect(subagentStatus(record({ threadId: "t" }), bot([{ threadId: "t", title: "M", createdAt: 1, busy: true }]))).toBe("working");
    expect(subagentStatus(record({ threadId: "t" }), bot([{ threadId: "t", title: "M", createdAt: 1 }]))).toBe("done");
    expect(subagentStatus(record({ threadId: "t", stoppedAt: 5 }), bot())).toBe("stopped");
  });
});

describe("orbitingSubagents", () => {
  it("ne garde que les sous-agents en lancement ou au travail", () => {
    const records = [record(), record({ id: "s2", threadId: "t" }), record({ id: "s3", stoppedAt: 1 })];
    const orbiting = orbitingSubagents(records, [bot([{ threadId: "t", title: "M", createdAt: 1, busy: true }])]);
    expect(orbiting.map(({ record: r }) => r.id)).toEqual(["s1", "s2"]);
  });
});

describe("persistance", () => {
  it("sauvegarde et relit le registre, tolère un stockage cassé", () => {
    const map = new Map<string, string>();
    const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); } };
    saveSubagents([record()], storage);
    expect(loadSubagents(storage)).toEqual([record()]);
    map.set("omb-subagents-v1", "{cassé");
    expect(loadSubagents(storage)).toEqual([]);
  });
});
