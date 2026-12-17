import { describe, expect, it } from "vitest";
import {
  applyTeachingUpdates,
  parseTeachingUpdates,
  teachingGuidance,
  type LearnerTeachingProfile,
} from "./dt-teaching";

const empty: LearnerTeachingProfile = { preferences: {}, observations: {} };

describe("dt-teaching", () => {
  it("a preference needs an explicit learner request with evidence", () => {
    expect(() =>
      parseTeachingUpdates(
        [{ kind: "preference", op: "upsert", key: "rythme", text: "aller lentement", basis: "tentative", evidence: "" }],
        "aller lentement s'il te plaît",
      ),
    ).toThrow();
    const updates = parseTeachingUpdates(
      [{ kind: "preference", op: "upsert", key: "rythme", text: "aller lentement", basis: "learner_report", evidence: "aller lentement" }],
      "je veux aller lentement s'il te plaît",
    );
    expect(updates).toHaveLength(1);
  });
  it("evidence must be a literal quote from the current message", () => {
    expect(() =>
      parseTeachingUpdates(
        [{ kind: "observation", op: "upsert", key: "signe", text: "confond les signes", knowledgePointId: "t-deriv", basis: "learner_report", strategy: "vérifier les signes", outcome: "helped", evidence: "je confonds toujours les signes" }],
        "je ne comprends pas la dérivée",
      ),
    ).toThrow("literal quote");
  });
  it("at most 6 preferences and 12 observations", () => {
    const profile: LearnerTeachingProfile = {
      preferences: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`p${i}`, { text: "x", evidence: "x" }])),
      observations: {},
    };
    expect(() =>
      applyTeachingUpdates(
        profile,
        [{ kind: "preference", op: "upsert", key: "p7", text: "y", knowledgePointId: "", basis: "learner_report", strategy: "", outcome: "unknown", evidence: "y" }],
        new Set(),
      ),
    ).toThrow("6 preferences");
  });
  it("guidance shows at most 3 observations per objective, and never gives mastery credit", () => {
    const profile: LearnerTeachingProfile = {
      preferences: {},
      observations: Object.fromEntries(
        Array.from({ length: 5 }, (_, i) => [
          `o${i}`,
          { text: `note ${i}`, knowledgePointId: "t-deriv", basis: "tentative" as const, strategy: "", outcome: "unknown" as const, evidence: "", updatedAt: i },
        ]),
      ),
    };
    const guidance = teachingGuidance(profile, "t-deriv");
    expect(Object.keys(guidance.teachingObservations)).toHaveLength(3);
    expect(guidance.teachingGuidance).toContain("aucun crédit de maîtrise");
  });
});
