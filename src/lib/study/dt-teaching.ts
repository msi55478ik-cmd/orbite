// Ported from HKUDS/DeepTutor v1.7.5 `core/deeptutor/learning/teaching.py`
// (Apache License 2.0, full text in `third_party/deeptutor/LICENSE`):
// `parse_teaching_updates` (:85), `apply_teaching_updates` (:98),
// `teaching_guidance` (:172), `TEACHING_GUIDANCE` and
// `TEACHING_FOCUS_INSTRUCTION`. The guidance texts are translated to
// French; the structure and the limits are kept: at most 6 preferences
// and 12 observations, at most 3 observations per knowledge point, and
// evidence must be a literal quote from the learner's current message.
// Teaching feedback gives no mastery credit, ever.

export type TeachingUpdateKind = "preference" | "observation";
export type TeachingUpdateOp = "upsert" | "remove";
export type TeachingBasis = "learner_report" | "tentative";
export type TeachingOutcome = "unknown" | "helped" | "not_helped";

export interface TeachingUpdate {
  kind: TeachingUpdateKind;
  op: TeachingUpdateOp;
  key: string;
  text: string;
  knowledgePointId: string;
  basis: TeachingBasis;
  strategy: string;
  outcome: TeachingOutcome;
  evidence: string;
}

export interface TeachingPreference {
  text: string;
  evidence: string;
}

export interface TeachingObservation {
  text: string;
  knowledgePointId: string;
  basis: TeachingBasis;
  strategy: string;
  outcome: TeachingOutcome;
  evidence: string;
  updatedAt: number;
}

export interface LearnerTeachingProfile {
  preferences: Record<string, TeachingPreference>;
  observations: Record<string, TeachingObservation>;
}

const KEY_PATTERN = /^[A-Za-z0-9_-]+$/;
const MAX_PREFERENCES = 6;
const MAX_OBSERVATIONS = 12;
const MAX_PER_POINT = 3;

function evidenceMatches(evidence: string, learnerMessage: string): boolean {
  if (!evidence) return false;
  if (evidence && learnerMessage.includes(evidence)) return true;
  const normalized = evidence.normalize("NFC").split(/\s+/).join(" ");
  return Boolean(normalized) && learnerMessage.normalize("NFC").split(/\s+/).join(" ").includes(normalized);
}

export function parseTeachingUpdates(raw: readonly unknown[], learnerMessage: string): TeachingUpdate[] {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 6) {
    throw new Error("teaching_updates limit is 1 to 6 operations");
  }
  const updates = raw.map((item) => {
    if (!item || typeof item !== "object") throw new Error("teaching update must be an object");
    const update = item as Partial<TeachingUpdate>;
    if (update.kind !== "preference" && update.kind !== "observation") {
      throw new Error("teaching update kind must be preference or observation");
    }
    if (update.op !== "upsert" && update.op !== "remove") {
      throw new Error("teaching update op must be upsert or remove");
    }
    const key = String(update.key ?? "");
    if (!key || key.length > 64 || !KEY_PATTERN.test(key)) {
      throw new Error("teaching update key must be 1-64 characters [A-Za-z0-9_-]");
    }
    const text = String(update.text ?? "").trim().slice(0, 400);
    const knowledgePointId = String(update.knowledgePointId ?? "").trim().slice(0, 200);
    const basis: TeachingBasis = update.basis === "learner_report" ? "learner_report" : "tentative";
    const strategy = String(update.strategy ?? "").trim().slice(0, 300);
    const outcome: TeachingOutcome =
      update.outcome === "helped" || update.outcome === "not_helped" ? update.outcome : "unknown";
    const evidence = String(update.evidence ?? "").trim().slice(0, 300);
    if (update.op === "remove") {
      if (text || knowledgePointId || strategy || evidence || basis !== "tentative" || outcome !== "unknown") {
        throw new Error("remove accepts only kind, op and key");
      }
    } else {
      if (!text) throw new Error("upsert needs text");
      if (basis === "learner_report" && !evidence) {
        throw new Error("learner_report needs a specific learner statement or response");
      }
      if (update.kind === "preference") {
        if (basis !== "learner_report") throw new Error("a preference requires an explicit learner request");
        if (knowledgePointId || outcome !== "unknown") {
          throw new Error("concepts and strategy outcomes belong in observations");
        }
      } else {
        if (!knowledgePointId) throw new Error("an observation needs a knowledge_point_id");
        if (outcome !== "unknown" && (basis !== "learner_report" || !strategy)) {
          throw new Error("a strategy result requires the strategy and learner evidence");
        }
      }
    }
    return { kind: update.kind, op: update.op, key, text, knowledgePointId, basis, strategy, outcome, evidence };
  });
  for (const item of updates) {
    if (item.evidence && !evidenceMatches(item.evidence, learnerMessage)) {
      throw new Error("evidence must be a literal quote from the current learner message");
    }
  }
  const keys = updates.map((u) => `${u.kind}:${u.key}`);
  if (new Set(keys).size !== keys.length) {
    throw new Error("update each teaching key only once per batch");
  }
  return updates;
}

export function applyTeachingUpdates(
  profile: LearnerTeachingProfile,
  updates: readonly TeachingUpdate[],
  objectiveIds: ReadonlySet<string>,
  now = Date.now(),
): LearnerTeachingProfile {
  const preferences = { ...profile.preferences };
  const observations = { ...profile.observations };
  for (const item of updates) {
    if (item.op === "remove") {
      if (item.kind === "preference") delete preferences[item.key];
      else delete observations[item.key];
      continue;
    }
    if (item.kind === "observation" && !objectiveIds.has(item.knowledgePointId)) {
      throw new Error("teaching observation must belong to a current path objective");
    }
    if (item.kind === "preference") {
      preferences[item.key] = { text: item.text, evidence: item.evidence };
    } else {
      observations[item.key] = {
        text: item.text,
        knowledgePointId: item.knowledgePointId,
        basis: item.basis,
        strategy: item.strategy,
        outcome: item.outcome,
        evidence: item.evidence,
        updatedAt: now,
      };
    }
  }
  if (Object.keys(preferences).length > MAX_PREFERENCES || Object.keys(observations).length > MAX_OBSERVATIONS) {
    throw new Error("teaching state limit: 6 preferences and 12 observations; remove obsolete entries");
  }
  return { preferences, observations };
}

export const TEACHING_FOCUS_INSTRUCTION =
  "Choisis la prochaine explication utile à partir de la demande actuelle de l'élève et de ces notes " +
  "propres à l'objectif, pas à partir d'un script fixe. Pour un résultat « n'a pas aidé », change la " +
  "stratégie enregistrée et apporte la connexion ou le prérequis manquant avant une nouvelle évaluation. " +
  "Garde les stratégies qui ont aidé quand elles sont pertinentes ; « inconnu » ne veut pas dire « compris ». " +
  "Une explication donnée n'est pas la preuve qu'elle a été lue, ni que tout l'objectif a été enseigné. " +
  "Ne pose une brève question de clarification que si le lien manquant est vraiment flou. " +
  "N'invente pas de retour quand ces notes sont vides, et n'impose pas d'appel à la réflexion.";

export const TEACHING_GUIDANCE =
  "Honore la demande explicite actuelle de l'élève avant les anciennes préférences. " +
  "Utilise les préférences récentes du parcours avant les résumés historiques contradictoires ou les notes " +
  "de style héritées ; ne ressuscite pas les demandes corrigées ou supprimées. " +
  "Le rythme est une préférence, pas un compteur rigide de morceaux : choisis la prochaine explication ou " +
  "évaluation utile dans l'objectif et le mode actuels. " +
  "N'impose ni enseignement de remplissage, ni test de diagnostic, ni quiz immédiat au seul motif qu'une " +
  "explication a été enregistrée. " +
  "Une confusion répétée ou un « n'a pas aidé » exige un vrai changement d'explication, pas une autre " +
  "promesse ni la même formulation. Les notes provisoires sont des hypothèses ; « inconnu » ne veut pas " +
  "dire « compris ». N'enregistre un résultat qu'à partir d'une citation littérale du message actuel de " +
  "l'élève, jamais du fait d'avoir expliqué, d'un silence ou d'une question sans réponse. " +
  "Le retour pédagogique ne donne aucun crédit de maîtrise.";

export function teachingGuidance(
  profile: LearnerTeachingProfile,
  knowledgePointId: string,
  options: { includeHistory?: boolean } = {},
): {
  teachingPreferences: Record<string, TeachingPreference>;
  teachingObservations: Record<string, Omit<TeachingObservation, "updatedAt">>;
  teachingFocus: { knowledgePointId: string; observations: unknown[]; instruction: string };
  teachingGuidance: string;
} {
  const all = Object.entries(profile.observations)
    .filter(([, item]) => options.includeHistory || item.knowledgePointId === knowledgePointId)
    .sort(([, a], [, b]) => b.updatedAt - a.updatedAt);
  const shown = all.slice(0, options.includeHistory ? MAX_OBSERVATIONS : MAX_PER_POINT);
  const focus = all
    .filter(([, item]) => item.knowledgePointId === knowledgePointId)
    .slice(0, MAX_PER_POINT);
  return {
    teachingPreferences: profile.preferences,
    teachingObservations: Object.fromEntries(
      shown.map(([key, item]) => {
        const { updatedAt: _updatedAt, ...rest } = item;
        return [key, rest];
      }),
    ),
    teachingFocus: {
      knowledgePointId,
      observations: focus.map(([key, item]) => {
        const { updatedAt: _updatedAt, knowledgePointId: _kp, ...rest } = item;
        return { key, ...rest };
      }),
      instruction: TEACHING_FOCUS_INSTRUCTION,
    },
    teachingGuidance: TEACHING_GUIDANCE,
  };
}
