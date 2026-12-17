// A2A v1.0 (a2a-protocol.org, agent ↔ agent) — enveloppe locale de message.
// La forme suit le Message A2A : kind "message", messageId, role "agent",
// parts, contextId, taskId, metadata. L'expéditeur et le destinataire vivent
// en metadata : A2A ne les porte pas, l'équipe si.
import { randomUuid } from "./random-uuid";

export const A2A_PROTOCOL_VERSION = "1.0";
export const A2A_PROTOCOL_ID = "a2a/1.0";

/** Les quatre points d'intégration de l'équipe, un par sorte de message. */
export const A2A_DELEGATION_KINDS = ["delegate", "report", "approval-request", "team-state"] as const;
export type A2ADelegationKind = (typeof A2A_DELEGATION_KINDS)[number];

/** Compte-rendu agent → Jules : fait, bloqué, ou besoin d'approbation. */
export const A2A_REPORT_STATUSES = ["done", "blocked", "needs-approval"] as const;
export type A2AReportStatus = (typeof A2A_REPORT_STATUSES)[number];

/** État partagé de l'équipe : au travail, au repos, ou besoin de la personne. */
export const A2A_TEAM_STATUSES = ["working", "idle", "needs-you"] as const;
export type A2ATeamStatus = (typeof A2A_TEAM_STATUSES)[number];

export interface A2AMessage {
  kind: "message";
  messageId: string;
  role: "agent";
  parts: { kind: "text"; text: string }[];
  contextId: string;
  taskId?: string;
  metadata: {
    protocol: "a2a/1.0";
    delegation: A2ADelegationKind;
    from: string;
    to: string;
    replyBy?: string;
    context?: string;
    report?: { status: A2AReportStatus; detail: string };
    approval?: { approvalId: string; expiresInMinutes: number };
    teamState?: { status: A2ATeamStatus; threadId: string };
  };
}

export interface A2ADelegationInput {
  from: string;
  to: string;
  task: string;
  context: string;
  contextId: string;
  taskId?: string;
  replyBy?: string;
  messageId?: string;
}

export interface A2AReportInput {
  from: string;
  to: string;
  status: A2AReportStatus;
  detail: string;
  contextId: string;
  taskId?: string;
  messageId?: string;
}

export interface A2AApprovalRequestInput {
  from: string;
  to: string;
  approvalId: string;
  contextId: string;
  taskId?: string;
  /** Le minuteur réel des approbations d'outil : 15 minutes. */
  expiresInMinutes?: number;
  messageId?: string;
}

export interface A2ATeamStateInput {
  from: string;
  to: string;
  status: A2ATeamStatus;
  threadId: string;
  contextId: string;
  messageId?: string;
}

function newMessageId(): string {
  return randomUuid();
}

function baseMessage(input: { from: string; to: string; delegation: A2ADelegationKind; contextId: string; taskId?: string; replyBy?: string; messageId?: string }): Omit<A2AMessage, "parts" | "metadata"> & { metadata: A2AMessage["metadata"] } {
  return {
    kind: "message",
    messageId: input.messageId ?? newMessageId(),
    role: "agent",
    contextId: input.contextId,
    ...(input.taskId !== undefined ? { taskId: input.taskId } : {}),
    metadata: {
      protocol: A2A_PROTOCOL_ID,
      delegation: input.delegation,
      from: input.from,
      to: input.to,
      ...(input.replyBy !== undefined ? { replyBy: input.replyBy } : {}),
    },
  };
}

/** Délégation Jules → agent : la tâche en texte, le contexte en métadonnées. */
export function createDelegation(input: A2ADelegationInput): A2AMessage {
  const base = baseMessage({ ...input, delegation: "delegate" });
  return { ...base, parts: [{ kind: "text", text: input.task }], metadata: { ...base.metadata, context: input.context } };
}

/** Compte-rendu agent → Jules : le statut en métadonnées, le détail en texte. */
export function createReport(input: A2AReportInput): A2AMessage {
  const base = baseMessage({ ...input, delegation: "report" });
  return { ...base, parts: [{ kind: "text", text: input.detail }], metadata: { ...base.metadata, report: { status: input.status, detail: input.detail } } };
}

/** Demande d'approbation : l'identifiant de la carte et son minuteur. */
export function createApprovalRequest(input: A2AApprovalRequestInput): A2AMessage {
  const base = baseMessage({ ...input, delegation: "approval-request" });
  return { ...base, parts: [{ kind: "text", text: `Approval requested: ${input.approvalId}` }], metadata: { ...base.metadata, approval: { approvalId: input.approvalId, expiresInMinutes: input.expiresInMinutes ?? 15 } } };
}

/** État partagé de l'équipe : le statut d'un agent sur son fil. */
export function createTeamState(input: A2ATeamStateInput): A2AMessage {
  const base = baseMessage({ ...input, delegation: "team-state" });
  return { ...base, parts: [{ kind: "text", text: `${input.from} is ${input.status}` }], metadata: { ...base.metadata, teamState: { status: input.status, threadId: input.threadId } } };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const nonEmpty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

/** Erreurs de validation d'un message : forme A2A, expéditeur et destinataire,
 * charge utile propre à la sorte de message. Un message invalide n'est jamais routé. */
export function validateA2AMessage(value: unknown): string[] {
  const problems: string[] = [];
  if (!isRecord(value)) return ["not an object"];
  if (value.kind !== "message") problems.push(`kind must be "message", got ${String(value.kind)}`);
  if (!nonEmpty(value.messageId)) problems.push("messageId must be a non-empty string");
  if (value.role !== "agent") problems.push(`role must be "agent", got ${String(value.role)}`);
  if (!Array.isArray(value.parts) || value.parts.length === 0) {
    problems.push("parts must be a non-empty array");
  } else {
    for (const part of value.parts) {
      if (!isRecord(part) || part.kind !== "text" || !nonEmpty(part.text)) problems.push("every part must be a non-empty text part");
    }
  }
  if (!nonEmpty(value.contextId)) problems.push("contextId must be a non-empty string");
  if (value.taskId !== undefined && !nonEmpty(value.taskId)) problems.push("taskId must be a non-empty string when present");
  if (!isRecord(value.metadata)) return [...problems, "metadata must be an object"];
  const metadata = value.metadata;
  if (metadata.protocol !== A2A_PROTOCOL_ID) problems.push(`metadata.protocol must be "${A2A_PROTOCOL_ID}", got ${String(metadata.protocol)}`);
  if (!(A2A_DELEGATION_KINDS as readonly string[]).includes(String(metadata.delegation))) {
    problems.push(`metadata.delegation must be one of ${A2A_DELEGATION_KINDS.join(", ")}`);
    return problems;
  }
  if (!nonEmpty(metadata.from)) problems.push("metadata.from must be a non-empty string");
  if (!nonEmpty(metadata.to)) problems.push("metadata.to must be a non-empty string");
  if (nonEmpty(metadata.from) && metadata.from === metadata.to) problems.push("metadata.from and metadata.to must differ");
  if (metadata.replyBy !== undefined && (typeof metadata.replyBy !== "string" || Number.isNaN(Date.parse(metadata.replyBy)))) {
    problems.push("metadata.replyBy must be an ISO 8601 date string when present");
  }
  const kind = metadata.delegation as A2ADelegationKind;
  if (kind === "delegate") {
    if (!nonEmpty(metadata.context)) problems.push("metadata.context must be a non-empty string for a delegation");
  }
  if (kind === "report") {
    if (!isRecord(metadata.report)) problems.push("metadata.report is required for a report");
    else {
      if (!(A2A_REPORT_STATUSES as readonly string[]).includes(String(metadata.report.status))) problems.push(`report.status must be one of ${A2A_REPORT_STATUSES.join(", ")}`);
      if (!nonEmpty(metadata.report.detail)) problems.push("report.detail must be a non-empty string");
    }
  }
  if (kind === "approval-request") {
    if (!isRecord(metadata.approval)) problems.push("metadata.approval is required for an approval request");
    else {
      if (!nonEmpty(metadata.approval.approvalId)) problems.push("approval.approvalId must be a non-empty string");
      if (typeof metadata.approval.expiresInMinutes !== "number" || !Number.isFinite(metadata.approval.expiresInMinutes) || metadata.approval.expiresInMinutes <= 0) {
        problems.push("approval.expiresInMinutes must be a positive number");
      }
    }
  }
  if (kind === "team-state") {
    if (!isRecord(metadata.teamState)) problems.push("metadata.teamState is required for a team state");
    else {
      if (!(A2A_TEAM_STATUSES as readonly string[]).includes(String(metadata.teamState.status))) problems.push(`teamState.status must be one of ${A2A_TEAM_STATUSES.join(", ")}`);
      if (!nonEmpty(metadata.teamState.threadId)) problems.push("teamState.threadId must be a non-empty string");
    }
  }
  return problems;
}

/** Garde de type : un message valide est routable, un message invalide ne l'est pas. */
export function isA2AMessage(value: unknown): value is A2AMessage {
  return validateA2AMessage(value).length === 0;
}

/** Une délégation tracée tient en une ligne de journal : sorte, expéditeur,
 * destinataire, tâche, texte. La preuve lisible d'une délégation, sans transport. */
export function traceA2AMessage(message: A2AMessage): string {
  const text = message.parts.map((part) => part.text).join(" ");
  const task = message.taskId !== undefined ? ` task=${message.taskId}` : "";
  return `a2a ${message.metadata.delegation} ${message.metadata.from} -> ${message.metadata.to}${task} "${text}"`;
}
