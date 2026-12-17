// Metacognitive dashboard (audit §9.4, M14): "how I learn", read only
// from the Student Model's own event journal — nothing is inferred
// beyond what the learner actually did. Counts by event kind, success
// rate, solution requests, error classes, most-worked skills and the
// recent activity streak; the insights name only patterns the numbers
// show. MausBot original.
import type { LocaleKey } from "@/locales";
import { CHAPTERS } from "./programme";
import type { StudentModel } from "./student-model";

export interface MetacognitionSummary {
  attempts: number;
  correct: number;
  correctRate: number | null;
  solutionRequests: number;
  corrections: number;
  reviews: number;
  errorCards: number;
  applicationErrors: number;
  metacognitiveErrors: number;
  openRemediations: number;
  mostWorked: { skillId: string; title: string; attempts: number }[];
  /** Distinct days with at least one event, over the last 7 days. */
  activeDaysLast7: number;
  insights: LocaleKey[];
}

const DAY_MS = 86400000;

export function summarizeLearning(model: StudentModel, now = Date.now()): MetacognitionSummary {
  let attempts = 0;
  let correct = 0;
  let solutionRequests = 0;
  let corrections = 0;
  let reviews = 0;
  const perSkill = new Map<string, number>();
  for (const event of model.events) {
    if (event.kind === "attempt") {
      attempts += 1;
      if (event.detail.endsWith(":correct")) correct += 1;
      perSkill.set(event.skillId, (perSkill.get(event.skillId) ?? 0) + 1);
    } else if (event.kind === "solution_request") {
      solutionRequests += 1;
    } else if (event.kind === "correction") {
      corrections += 1;
    } else if (event.kind === "review") {
      reviews += 1;
    }
  }
  const applicationErrors = model.errorCards.filter((card) => card.errorClass === "application").length;
  const metacognitiveErrors = model.errorCards.filter((card) => card.errorClass === "metacognitive").length;
  const days = new Set(
    model.events.filter((event) => now - event.at < 7 * DAY_MS).map((event) => new Date(event.at).toDateString()),
  );
  const mostWorked = [...perSkill.entries()]
    .map(([skillId, count]) => ({
      skillId,
      title: CHAPTERS.find((chapter) => chapter.id === skillId)?.title ?? skillId,
      attempts: count,
    }))
    .sort((a, b) => b.attempts - a.attempts)
    .slice(0, 3);
  const correctRate = attempts > 0 ? correct / attempts : null;
  const insights: LocaleKey[] = [];
  if (attempts === 0) {
    insights.push("study.meta.noData");
  } else {
    if (correctRate !== null && correctRate >= 0.7) insights.push("study.meta.strongRate");
    if (correctRate !== null && correctRate < 0.5) insights.push("study.meta.lowRate");
    if (solutionRequests > 0 && solutionRequests * 2 >= attempts) insights.push("study.meta.manySolutions");
    if (applicationErrors > metacognitiveErrors && applicationErrors > 0) insights.push("study.meta.digitErrors");
    if (metacognitiveErrors > applicationErrors) insights.push("study.meta.whyErrors");
    if (corrections > 0) insights.push("study.meta.selfCorrected");
    if (days.size >= 3) insights.push("study.meta.regular");
  }
  return {
    attempts,
    correct,
    correctRate,
    solutionRequests,
    corrections,
    reviews,
    errorCards: model.errorCards.length,
    applicationErrors,
    metacognitiveErrors,
    openRemediations: model.remediations.filter((item) => !item.done).length,
    mostWorked,
    activeDaysLast7: days.size,
    insights,
  };
}
