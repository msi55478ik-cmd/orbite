// Variabilized exercise generator (audit §9.4, M7/M8; OATutor pattern).
// Each tutor exercise in `bank.ts` is a template: the same structure,
// new numbers drawn from a seeded generator, the answer recomputed by
// executing the formula — never copied from the template. A variant id
// is `<base>-v<seed>`; `skillForExerciseId` strips the suffix so BKT
// still credits the base skill. Levels (M9) follow BKT: weak skills
// draw easy numbers, mastered skills draw hard ones. Glows/Grows (M8)
// summarize one finished attempt from its own trace — no invented data.
import type { LocaleKey } from "@/locales";
import type { TutorExercise } from "./bank";

export type VariantLevel = "easy" | "medium" | "hard";

/** BKT mastery → level: below OATutor's low flag (0.5) easy, below the
 * 0.90 mastery gate medium, at/above it hard. */
export function levelForMastery(mastery: number): VariantLevel {
  if (mastery < 0.5) return "easy";
  if (mastery < 0.9) return "medium";
  return "hard";
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rand: () => number, values: readonly T[]): T {
  return values[Math.floor(rand() * values.length)]!;
}

const derivAnswer = (a: number, b: number): number => 3 * b * b - a;
const arithAnswer = (u0: number, r: number, n: number): number => u0 + n * r;
const kineticAnswer = (m: number, v: number): number => 0.5 * m * v * v;

interface VariantTemplate {
  build: (base: TutorExercise, rand: () => number, level: VariantLevel) => TutorExercise;
}

function derivBuild(base: TutorExercise, rand: () => number, level: VariantLevel): TutorExercise {
    const a = level === "easy" ? pick(rand, [2, 3] as const) : level === "medium" ? pick(rand, [2, 3, 4, 5] as const) : pick(rand, [4, 5, 6, 7, 8, 9] as const);
    const b = level === "easy" ? 2 : level === "medium" ? pick(rand, [2, 3] as const) : pick(rand, [3, 4, 5] as const);
    return {
      ...base,
      statement: `Soit f(x) = x³ − ${a}x. Calcule f'(${b}).`,
      answer: derivAnswer(a, b),
      questions: [
        `Que cherche-t-on quand on dérive f en ${b} ? Dis-le avec tes mots.`,
        `Quelle est la dérivée de x³ ? Et celle de −${a}x ?`,
        `Tu as f'(x). Que vaut-elle pour x = ${b} ?`,
        `Ton résultat est-il cohérent avec la pente de la tangente en ${b} ?`,
      ],
      hints: [
        "La dérivée de x^n est n·x^(n−1).",
        `Dérive terme à terme : f'(x) = 3x² − ${a}.`,
        `Remplace x par ${b} dans f'(x).`,
      ],
    };
}

function arithBuild(base: TutorExercise, rand: () => number, level: VariantLevel): TutorExercise {
    const u0 = level === "easy" ? pick(rand, [1, 2, 3] as const) : level === "medium" ? pick(rand, [2, 3, 4, 5] as const) : pick(rand, [5, 8, 12] as const);
    const r = level === "easy" ? pick(rand, [2, 3] as const) : level === "medium" ? pick(rand, [2, 3, 4, 5] as const) : pick(rand, [4, 6, 9] as const);
    const n = level === "easy" ? 5 : level === "medium" ? 10 : 15;
    return {
      ...base,
      statement: `Une suite arithmétique a pour premier terme u_0 = ${u0} et pour raison r = ${r}. Calcule u_${n}.`,
      answer: arithAnswer(u0, r, n),
      questions: [
        "Que valent u_1 et u_2 ? Compte de proche en proche.",
        "Quelle formule relie u_n à u_0, n et r ?",
        `Applique-la pour n = ${n}.`,
        `Vérifie : en ajoutant ${r} ${n} fois à ${u0}, retombes-tu sur ton résultat ?`,
      ],
      hints: [
        "u_n = u_0 + n·r.",
        `u_${n} = ${u0} + ${n} × ${r}.`,
        `${n} × ${r} = ${n * r} : il ne reste qu'à ajouter ${u0}.`,
      ],
    };
}

function kineticBuild(base: TutorExercise, rand: () => number, level: VariantLevel): TutorExercise {
    const m = level === "easy" ? pick(rand, [2, 4] as const) : level === "medium" ? pick(rand, [2, 4, 6] as const) : pick(rand, [3, 5, 7, 9] as const);
    const v = level === "easy" ? pick(rand, [2, 3] as const) : level === "medium" ? pick(rand, [4, 5, 6] as const) : pick(rand, [7, 8, 10] as const);
    return {
      ...base,
      statement: `Calcule l'énergie cinétique d'un solide de masse ${m} kg qui se déplace à ${v} m/s.`,
      answer: kineticAnswer(m, v),
      questions: [
        "Quelle grandeur mesure l'énergie du mouvement ?",
        "Quelle formule relie Ec, la masse et la vitesse ?",
        "Calcule v² d'abord, puis multiplie.",
        "Ton résultat est-il en joules ?",
      ],
      hints: [
        "Ec = ½ · m · v².",
        `v² = ${v * v}.`,
        `½ × ${m} × ${v * v} : fais le produit.`,
      ],
    };
}

const BUILDERS: Record<string, VariantTemplate["build"]> = {
  "t-deriv": derivBuild,
  "t-arith": arithBuild,
  "t-kinetic": kineticBuild,
};

/** A deterministic variant of a tutor exercise: same seed + level always
 * yields the same numbers; a new seed draws new ones. */
export function variantOf(base: TutorExercise, seed: number, level: VariantLevel): TutorExercise {
  const build = BUILDERS[base.id];
  if (!build) return base;
  const built = build(base, mulberry32(seed), level);
  return { ...built, id: `${base.id}-v${seed}` };
}

/** The three formula functions, exported so tests recompute answers
 * independently of the templates. */
export const variantAnswers = { derivAnswer, arithAnswer, kineticAnswer };

export interface AttemptSummary {
  attempts: number;
  correct: boolean;
  hintsUsed: number;
  /** dt-grading error class of the last wrong attempt, if any. */
  errorClass: string | null;
  solutionRequested: boolean;
}

export interface GlowsGrows {
  glows: LocaleKey[];
  grows: LocaleKey[];
}

/** M8 bilan after one exercise: what went well (glows) and what to
 * work on (grows), derived only from the attempt trace. */
export function glowsGrows(summary: AttemptSummary): GlowsGrows {
  const glows: LocaleKey[] = [];
  const grows: LocaleKey[] = [];
  if (summary.correct && summary.attempts <= 1) glows.push("study.variant.glowFirstTry");
  if (summary.correct && summary.attempts > 1) glows.push("study.variant.glowPersisted");
  if (summary.hintsUsed === 0) glows.push("study.variant.glowNoHint");
  if (summary.correct && summary.errorClass !== null) glows.push("study.variant.glowCorrected");
  if (summary.hintsUsed > 0) grows.push("study.variant.growHints");
  if (summary.errorClass === "application") grows.push("study.variant.growDigit");
  if (summary.errorClass === "metacognitive") grows.push("study.variant.growWhy");
  if (summary.solutionRequested) grows.push("study.variant.growSolution");
  if (glows.length === 0 && summary.correct) glows.push("study.variant.glowPersisted");
  return { glows, grows };
}
