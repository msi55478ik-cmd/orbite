import { describe, expect, it } from "vitest";
import type { TeamApprovalItem } from "@/components/TeamApprovals";
import type { Pending } from "@/components/PendingApproval";
import { approvalGuarded, groupApprovals } from "./approval-groups";

const pending = (patch: Partial<Pending>): Pending => ({
  message: {} as Pending["message"], requestId: "r", tool: "Read", detail: "Lire un fichier",
  ...patch,
});

const item = (botId: string, p: Pending): TeamApprovalItem => ({
  bot: { id: botId } as TeamApprovalItem["bot"],
  message: p.message,
  kind: "approval",
  pending: p,
});

describe("approbations groupées", () => {
  it("regroupe par agent et type d'action mémorisable", () => {
    const groups = groupApprovals([
      item("jules", pending({ requestId: "1", allowKey: "read-file" })),
      item("jules", pending({ requestId: "2", allowKey: "read-file" })),
      item("astra", pending({ requestId: "3", allowKey: "read-file" })),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].items).toHaveLength(2);
    expect(groups[0].canAlways).toBe(true);
  });

  it("paiements, envois et suppressions : jamais groupés en « toujours »", () => {
    for (const p of [
      pending({ tool: "SendEmail", allowKey: "send" }),
      pending({ tool: "Bash", detail: "rm -rf /tmp/x", allowKey: "bash" }),
      pending({ tool: "PayInvoice", allowKey: "pay" }),
      pending({ tool: "DeleteFile", allowKey: "del" }),
    ]) {
      expect(approvalGuarded(p), p.tool).toBe(true);
      const [group] = groupApprovals([item("jules", p), item("jules", { ...p, requestId: "x" })]);
      expect(group.canAlways).toBe(false);
      expect(group.guarded).toBe(true);
    }
  });

  it("sans clé mémorisable du serveur, pas de « toujours »", () => {
    const [group] = groupApprovals([item("jules", pending({ requestId: "1" })), item("jules", pending({ requestId: "2" }))]);
    expect(group.canAlways).toBe(false);
    expect(group.guarded).toBe(false);
  });
});
