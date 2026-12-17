// Approbations groupées (pattern Nod de n8n, Apache-2.0, intégré comme
// pattern) : moins de demandes, regroupées par agent et type d'action, avec
// mémoire des décisions — mais jamais d'automatisation pour les paiements,
// les envois ni les suppressions : ces groupes restent à examiner un par un.

import type { TeamApprovalItem } from "@/components/TeamApprovals";
import type { Pending } from "@/components/PendingApproval";

export interface ApprovalGroup {
  key: string;
  botId: string;
  tool: string;
  items: TeamApprovalItem[];
  /** « Toujours pour ce type » proposé : clé mémorisable du serveur et aucun garde-fou franchi. */
  canAlways: boolean;
  /** Groupe sensible : pas de décision groupée, examen un par un. */
  guarded: boolean;
}

const FORBIDDEN_TOOL = /(pay|payment|transfer|send|mail|message|post|publish|delete|remove|destroy|drop|wipe|purchase|buy|checkout)/i;
const FORBIDDEN_DETAIL = /(rm\s+-rf|supprim|delete|effac|paiement|payer|virement|envoi|envoyer|send|publier|publish)/i;

/** Un type d'action qu'on ne mémorise jamais et qu'on ne décide pas en lot. */
export function approvalGuarded(pending: Pending): boolean {
  if (FORBIDDEN_TOOL.test(pending.tool)) return true;
  if (FORBIDDEN_DETAIL.test(pending.detail)) return true;
  const command = pending.commandAllowlist?.command ?? "";
  return FORBIDDEN_DETAIL.test(command);
}

export function approvalGroupKey(item: TeamApprovalItem): string {
  const pending = item.pending;
  const signature = pending?.allowKey ?? pending?.commandAllowlist?.command ?? pending?.tool ?? item.kind;
  return `${item.bot.id}:${signature}`;
}

export function groupApprovals(items: readonly TeamApprovalItem[]): ApprovalGroup[] {
  const groups = new Map<string, ApprovalGroup>();
  for (const item of items) {
    if (item.kind !== "approval" || !item.pending) continue;
    const key = approvalGroupKey(item);
    const guarded = approvalGuarded(item.pending);
    const existing = groups.get(key);
    if (existing) {
      existing.items.push(item);
      existing.guarded = existing.guarded || guarded;
      existing.canAlways = existing.canAlways && Boolean(item.pending.allowKey) && !guarded;
    } else {
      groups.set(key, {
        key,
        botId: item.bot.id,
        tool: item.pending.tool,
        items: [item],
        canAlways: Boolean(item.pending.allowKey) && !guarded,
        guarded,
      });
    }
  }
  return [...groups.values()].sort((a, b) => b.items.length - a.items.length);
}
