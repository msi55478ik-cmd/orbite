import { describe, expect, it } from "vitest";
import type { Bot, Message } from "@/state/store";
import { chainHandoffs, collectHandoffs, type TeamHandoff } from "./team-handoffs";

const msg = (patch: Partial<Message>): Message => ({
  id: "m1", role: "bot", kind: "text", text: "Peux-tu rédiger le résumé ?", at: 1000,
  ...patch,
} as Message);

const bot = (id: string, messages: Message[]): Bot => ({ id, name: id, messages } as Bot);

describe("relais d'équipe visibles", () => {
  it("lit le statut du protocole et le contexte transmis", () => {
    const jules = bot("jules", [msg({
      comm: { groupId: "g", withBotId: "stitch", withName: "Stitch", withColor: "blue" },
      handoff: { id: "h1", state: "working", at: 2000 },
    })]);
    const stitch = bot("stitch", []);
    const [handoff] = collectHandoffs([jules, stitch]);
    expect(handoff).toMatchObject({ fromBotId: "jules", toBotId: "stitch", state: "working", at: 2000 });
    expect(handoff.excerpt).toContain("rédiger le résumé");
  });

  it("un relais refusé devient un échec visible, jamais un silence", () => {
    const jules = bot("jules", [msg({
      comm: { groupId: "g", withBotId: "stitch", withName: "Stitch", withColor: "blue" },
      handoffRefused: { botId: "stitch", name: "Stitch" },
    })]);
    expect(collectHandoffs([jules])[0].state).toBe("failed");
  });

  it("ignore les échanges sans statut de relais et trie du plus récent", () => {
    const jules = bot("jules", [
      msg({ id: "a", at: 100, comm: { groupId: "g", withBotId: "stitch", withName: "Stitch", withColor: "blue" }, handoff: { id: "h1", state: "done", at: 100 } }),
      msg({ id: "b", at: 300, comm: { groupId: "g", withBotId: "astra", withName: "Astra", withColor: "green" }, handoff: { id: "h2", state: "waiting", at: 300, waitingOn: { kind: "person" } } }),
      msg({ id: "c", at: 400, comm: { groupId: "g", withBotId: "astra", withName: "Astra", withColor: "green" } }),
    ]);
    const handoffs = collectHandoffs([jules]);
    expect(handoffs.map((h) => h.id)).toEqual(["h2", "h1"]);
    expect(handoffs[0].waitingOn).toBeUndefined();
  });

  it("enchaîne A→B→C en un parcours, le reste en relais simples", () => {
    const h = (id: string, from: string, to: string, at: number): TeamHandoff => ({ id, fromBotId: from, toBotId: to, at, excerpt: "", state: "working" });
    const { chains, singles } = chainHandoffs([h("2", "b", "c", 200), h("1", "a", "b", 100), h("3", "x", "y", 150)]);
    expect(chains).toHaveLength(1);
    expect(chains[0].map((edge) => edge.id)).toEqual(["1", "2"]);
    expect(singles.map((edge) => edge.id)).toEqual(["3"]);
  });
});
