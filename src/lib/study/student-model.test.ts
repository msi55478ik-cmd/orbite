import { describe, expect, it } from "vitest";
import {
  correctSkill,
  diagnosticGaps,
  diagnosticQuestions,
  DIAGNOSTIC_SKILLS,
  dueErrorCards,
  emptyStudentModel,
  EXERCISE_SKILLS,
  exportStudentModelJson,
  openRemediations,
  recordDiagnosticAnswer,
  recordQuizAnswer,
  recordSolutionRequest,
  recordTutorAttempt,
  skillForCardId,
  skillForExerciseId,
  skillMasteryAt,
} from "./student-model";

const NOW = Date.now();
const DAY = 86400000;

describe("student-model attempts", () => {
  it("a wrong tutor answer creates an error card and a remediation", () => {
    const model = emptyStudentModel();
    const result = recordTutorAttempt(model, "t-deriv", false, "application", "Soit f(x) = x³ − 3x. Calcule f'(2).", "Refais sans regarder : dérive terme à terme.", NOW);
    expect(result.remediationCreated).toBe(true);
    const skill = model.skills["maths-l03"]!;
    expect(skill.bkt.pLearned).toBeCloseTo(0.111, 3);
    expect(skill.attempts).toBe(1);
    expect(model.errorCards.length).toBe(1);
    expect(dueErrorCards(model, {}).length).toBe(1);
    const remediation = openRemediations(model);
    expect(remediation.length).toBe(1);
    expect(remediation[0]!.steps.length).toBe(3);
  });
  it("a second wrong answer on the same exercise does not duplicate the remediation", () => {
    const model = emptyStudentModel();
    recordTutorAttempt(model, "t-deriv", false, "application", "énoncé", "aide", NOW);
    recordTutorAttempt(model, "t-deriv", false, "application", "énoncé", "aide", NOW);
    expect(openRemediations(model).length).toBe(1);
    expect(model.errorCards.length).toBe(2);
  });
  it("a correct answer closes the open remediation and raises BKT", () => {
    const model = emptyStudentModel();
    recordTutorAttempt(model, "t-deriv", false, "application", "énoncé", "aide", NOW);
    recordTutorAttempt(model, "t-deriv", true, null, "énoncé", "aide", NOW);
    expect(openRemediations(model).length).toBe(0);
    expect(model.skills["maths-l03"]!.bkt.pLearned).toBeCloseTo(0.5762, 3);
  });
  it("a quiz miss is recorded under its chapter skill", () => {
    const model = emptyStudentModel();
    recordQuizAnswer(model, "maths-l01-q1", false, "Que vaut lim… ?", "On factorise par x²…", NOW);
    expect(model.skills["maths-l01"]!.attempts).toBe(1);
    expect(model.errorCards.length).toBe(1);
    expect(dueErrorCards(model, {}).length).toBe(1);
  });
  it("a graded error card stops being due", () => {
    const model = emptyStudentModel();
    recordTutorAttempt(model, "t-deriv", false, "application", "énoncé", "aide", NOW);
    const card = model.errorCards[0]!;
    expect(dueErrorCards(model, { [card.id]: { stability: 2.3, difficulty: 2.1, lastReview: NOW, nextReview: NOW + 2 * DAY, reviews: 1 } }, NOW).length).toBe(0);
  });
});

describe("student-model M1", () => {
  it("a solution request is counted and never updates BKT", () => {
    const model = emptyStudentModel();
    recordSolutionRequest(model, "maths-l03", NOW);
    recordSolutionRequest(model, "maths-l03", NOW);
    const skill = model.skills["maths-l03"]!;
    expect(skill.solutionRequests).toBe(2);
    expect(skill.bkt.pLearned).toBe(0.1);
    expect(skill.attempts).toBe(0);
  });
});

describe("student-model correction", () => {
  it("the learner can correct an estimate both ways", () => {
    const model = emptyStudentModel();
    recordTutorAttempt(model, "t-deriv", true, null, "énoncé", "aide", NOW);
    correctSkill(model, "maths-l03", false, NOW);
    expect(model.skills["maths-l03"]!.bkt.pLearned).toBe(0.1);
    expect(model.skills["maths-l03"]!.correctedByLearner).toBe(true);
    correctSkill(model, "maths-l03", true, NOW);
    expect(model.skills["maths-l03"]!.bkt.pLearned).toBe(0.9);
  });
  it("mastery decays with time since the last attempt", () => {
    const model = emptyStudentModel();
    recordTutorAttempt(model, "t-deriv", true, null, "énoncé", "aide", NOW);
    const skill = model.skills["maths-l03"]!;
    expect(skillMasteryAt(skill, NOW)).toBeCloseTo(0.55, 6);
    expect(skillMasteryAt(skill, NOW + 30 * DAY)).toBeCloseTo(0.275, 6);
  });
});

describe("student-model diagnostic M4", () => {
  it("covers six prerequisite skills", () => {
    expect(DIAGNOSTIC_SKILLS.length).toBe(6);
    expect(diagnosticQuestions().length).toBe(6);
    expect(diagnosticQuestions()[0]!.skillId).toBe("maths-l01");
  });
  it("flags the missed prerequisites and closes when all six are answered", () => {
    const model = emptyStudentModel();
    for (const skillId of DIAGNOSTIC_SKILLS) {
      recordDiagnosticAnswer(model, skillId, skillId !== "maths-l08", NOW);
    }
    expect(model.diagnosticDoneAt).toBe(NOW);
    expect(diagnosticGaps(model)).toEqual(["maths-l08"]);
  });
});

describe("student-model skill mapping", () => {
  it("maps exercises and card ids to chapters", () => {
    expect(EXERCISE_SKILLS["t-deriv"]).toBe("maths-l03");
    expect(EXERCISE_SKILLS["t-arith"]).toBe("maths-l08");
    expect(EXERCISE_SKILLS["t-kinetic"]).toBe("pc-03");
    expect(skillForCardId("maths-l01-q1")).toBe("maths-l01");
    expect(skillForCardId("maths-l01-f1")).toBe("maths-l01");
    expect(skillForCardId("unknown-q1")).toBeNull();
  });
});

describe("student-model export (mini-RCT pre-launch)", () => {
  it("maps variant exercise ids back to their base skill", () => {
    expect(skillForExerciseId("t-deriv-v7")).toBe("maths-l03");
    expect(skillForExerciseId("t-arith-v12")).toBe("maths-l08");
    expect(skillForExerciseId("t-kinetic-v3")).toBe("pc-03");
    expect(skillForExerciseId("t-deriv")).toBe("maths-l03");
    const model = emptyStudentModel();
    recordTutorAttempt(model, "t-arith-v12", true, null, "front", "back", NOW);
    expect(model.skills["maths-l08"]!.attempts).toBe(1);
  });

  it("exports the full event log and per-skill state as JSON, on device only", () => {
    const model = emptyStudentModel();
    recordTutorAttempt(model, "t-deriv", false, "application", "Soit f(x) = x³ − 3x. Calcule f′(2).", "La dérivée de x^n est n·x^(n−1).", NOW);
    recordSolutionRequest(model, "maths-l03", NOW);
    const parsed = JSON.parse(exportStudentModelJson(model, new Date(NOW))) as {
      exportedAt: string;
      version: number;
      events: { kind: string; skillId: string }[];
      skills: Record<string, { attempts: number; solutionRequests: number }>;
    };
    expect(parsed.version).toBe(1);
    expect(parsed.exportedAt).toBe(new Date(NOW).toISOString());
    expect(parsed.events.map((e) => e.kind)).toContain("attempt");
    expect(parsed.events.map((e) => e.kind)).toContain("solution_request");
    expect(parsed.skills["maths-l03"]!.attempts).toBe(1);
    expect(parsed.skills["maths-l03"]!.solutionRequests).toBe(1);
  });
});
