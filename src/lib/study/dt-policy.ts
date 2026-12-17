// Ported from HKUDS/DeepTutor v1.7.5 `core/deeptutor/learning/policy.py`
// (Apache License 2.0, full text in `third_party/deeptutor/LICENSE`):
// `gate_threshold` (:74), `is_assessed_mastered` (:82),
// `is_mastered` (:150), `due_reviews` (:194), `reviewable_tasks` (:179),
// `next_objective` (:281) and `NextStep` (:206). Adapted to the local
// progress model: there is no `LearningProgress` aggregate here, so the
// policy reads a plain `DtPolicyProgress` (mastery levels, qualitative
// passes, attempts, review queue) instead of the Python dataclasses.
// The gate is the cursor: advancement is computed from what is mastered,
// never tracked by a stage counter.

import { computeMastery } from "./dt-mastery";

export type KnowledgeType = "memory" | "procedure" | "concept" | "design";

export const QUANTITATIVE_GATE: Readonly<Record<KnowledgeType, number>> = {
  memory: 0.9,
  procedure: 0.9,
  concept: 1.0,
  design: 1.0,
};

export const QUALITATIVE_TYPES: ReadonlySet<KnowledgeType> = new Set(["concept", "design"]);

export function gateThreshold(type: KnowledgeType): number {
  return QUANTITATIVE_GATE[type] ?? 0.9;
}

export function gateKind(type: KnowledgeType): "qualitative" | "quantitative" {
  return QUALITATIVE_TYPES.has(type) ? "qualitative" : "quantitative";
}

export interface DtObjective {
  id: string;
  name: string;
  type: KnowledgeType;
  moduleId: string;
  moduleName: string;
  order: number;
}

export interface DtReviewTask {
  knowledgePointId: string;
  dueAt: number;
  forgettingRisk: number;
  priority: number;
  reason: string;
}

export interface DtPolicyProgress {
  masteryLevels: Record<string, number>;
  qualitativeMastery: Record<string, boolean>;
  /** Attempt history per objective, chronological (for the mastery cap). */
  attempts: Record<string, readonly boolean[]>;
  seen: Record<string, boolean>;
  reviewQueue: readonly DtReviewTask[];
}

export function isAssessedMastered(progress: DtPolicyProgress, objective: DtObjective): boolean {
  if (QUALITATIVE_TYPES.has(objective.type)) {
    return Boolean(progress.qualitativeMastery[objective.id]);
  }
  return (progress.masteryLevels[objective.id] ?? 0) >= gateThreshold(objective.type);
}

export function isMastered(progress: DtPolicyProgress, objective: DtObjective): boolean {
  return isAssessedMastered(progress, objective);
}

export function displayMastery(progress: DtPolicyProgress, objective: DtObjective): number {
  if (QUALITATIVE_TYPES.has(objective.type) && progress.qualitativeMastery[objective.id]) {
    return 1;
  }
  return progress.masteryLevels[objective.id] ?? 0;
}

export function objectiveStatus(progress: DtPolicyProgress, objective: DtObjective): "mastered" | "learning" | "new" {
  if (isMastered(progress, objective)) return "mastered";
  return progress.seen[objective.id] ? "learning" : "new";
}

/** Mastery from the attempt history, the way `LearningService.calculate_mastery`
 * derives it: only independent attempts count, a partial counts 0.5. */
export function masteryFromAttempts(attempts: readonly { correct: boolean; partial: boolean; independent: boolean }[]): number {
  return computeMastery(
    attempts.filter((a) => a.independent).map((a) => (a.partial ? 0.5 : a.correct)),
  );
}

export function dueReviews(
  progress: DtPolicyProgress,
  objectives: readonly DtObjective[],
  now = Date.now(),
): DtReviewTask[] {
  const masteredIds = new Set(
    objectives.filter((o) => isMastered(progress, o)).map((o) => o.id),
  );
  return progress.reviewQueue
    .filter((task) => masteredIds.has(task.knowledgePointId) && task.dueAt <= now)
    .slice()
    .sort((a, b) => b.forgettingRisk - a.forgettingRisk || b.dueAt - a.dueAt || a.priority - b.priority);
}

export type NextAction = "answer_pending" | "review" | "probe" | "teach" | "practice" | "assess" | "complete";

export interface NextStep {
  action: NextAction;
  moduleId: string;
  moduleName: string;
  knowledgePointId: string;
  knowledgePointName: string;
  knowledgePointType: KnowledgeType | "";
  status: "mastered" | "learning" | "new" | "";
  gate: "qualitative" | "quantitative" | "";
  mastery: number;
  threshold: number;
  reason: string;
  forgettingRisk: number;
  pendingPrompt: string;
}

export function nextObjective(
  progress: DtPolicyProgress,
  objectives: readonly DtObjective[],
  options: { pendingPrompt?: string; teachFirst?: boolean; now?: number } = {},
): NextStep {
  const ordered = [...objectives].sort((a, b) => a.order - b.order);
  if (options.pendingPrompt) {
    const first = ordered[0];
    return {
      action: "answer_pending",
      moduleId: first?.moduleId ?? "",
      moduleName: first?.moduleName ?? "",
      knowledgePointId: first?.id ?? "",
      knowledgePointName: first?.name ?? "",
      knowledgePointType: first?.type ?? "",
      status: first ? objectiveStatus(progress, first) : "",
      gate: first ? gateKind(first.type) : "",
      mastery: first ? displayMastery(progress, first) : 0,
      threshold: first ? gateThreshold(first.type) : 0,
      reason: "Une question posée attend ta réponse ; corrige-la avant de passer à la suite.",
      forgettingRisk: 0,
      pendingPrompt: options.pendingPrompt,
    };
  }
  const due = dueReviews(progress, ordered, options.now);
  if (due.length) {
    const task = due[0]!;
    const objective = ordered.find((o) => o.id === task.knowledgePointId);
    if (objective) {
      return {
        action: "review",
        moduleId: objective.moduleId,
        moduleName: objective.moduleName,
        knowledgePointId: objective.id,
        knowledgePointName: objective.name,
        knowledgePointType: objective.type,
        status: objectiveStatus(progress, objective),
        gate: gateKind(objective.type),
        mastery: displayMastery(progress, objective),
        threshold: gateThreshold(objective.type),
        reason: task.reason || "Cet objectif est dû en révision espacée.",
        forgettingRisk: task.forgettingRisk,
        pendingPrompt: "",
      };
    }
  }
  for (const objective of ordered) {
    if (isMastered(progress, objective)) continue;
    const status = objectiveStatus(progress, objective);
    const gate = gateKind(objective.type);
    const action: NextAction =
      status === "new" ? (options.teachFirst ? "teach" : "probe") : gate === "qualitative" ? "assess" : "practice";
    return {
      action,
      moduleId: objective.moduleId,
      moduleName: objective.moduleName,
      knowledgePointId: objective.id,
      knowledgePointName: objective.name,
      knowledgePointType: objective.type,
      status,
      gate,
      mastery: displayMastery(progress, objective),
      threshold: gateThreshold(objective.type),
      reason:
        status === "new"
          ? action === "teach"
            ? "Objectif jamais touché — enseigner avant d'évaluer, comme tu l'as demandé."
            : "Objectif jamais touché — teste d'abord pour voir ce que tu sais déjà."
          : "Objectif sous son seuil de maîtrise ; continue jusqu'à le franchir.",
      forgettingRisk: 0,
      pendingPrompt: "",
    };
  }
  return {
    action: "complete",
    moduleId: "",
    moduleName: "",
    knowledgePointId: "",
    knowledgePointName: "",
    knowledgePointType: "",
    status: "",
    gate: "",
    mastery: 0,
    threshold: 0,
    reason: "Tous les objectifs sont maîtrisés et aucune révision n'est due.",
    forgettingRisk: 0,
    pendingPrompt: "",
  };
}
