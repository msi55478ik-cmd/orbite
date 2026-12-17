// Gauntlet sweep — port of Harness² `harness2/core/schedule.py`
// (namespace + stream order, Google LLC, Apache License 2.0, full text in
// `third_party/harness2/LICENSE`) + the gauntlet loop itself (judge →
// fix → re-judge), which is this project's own process, formalised on
// top of the ported judge (`judge.ts`) and ledger (`ledger.ts`).
// Source: `references/harness2/harness2/core/schedule.py` (lines 48–199).
//
// Deviation, stated once: Python shuffles with
// `random.Random(f"{seed}:__domains__")` (Mersenne Twister). The TS port
// uses an FNV-1a hash + mulberry32, so a seeded shuffle lands on a
// different permutation than Python's. The invariants are preserved:
// the shuffle always starts from the SORTED order, so the result depends
// ONLY on (seed, domain, task set) — dropping one domain leaves every
// other domain's stream identical.
import { judgeOne, type ScoreAdapter, type Scored } from "./judge";

export const MODES = ["agg", "seq"] as const;
export type SweepMode = (typeof MODES)[number];
export const MODE_NAMES: Record<SweepMode, string> = { agg: "parallel", seq: "sequential" };

const MODE_ALIASES: Record<string, SweepMode> = {
  agg: "agg",
  seq: "seq",
  parallel: "agg",
  sequential: "seq",
};

/** The on-disk token for a mode name: parallel/agg -> "agg", sequential/seq -> "seq". */
export function modeToken(name: string): SweepMode {
  const key = (name || "").trim().toLowerCase();
  const token = MODE_ALIASES[key];
  if (!token) throw new Error(`unknown mode ${JSON.stringify(name)}; expected parallel | sequential (or the on-disk tokens agg, seq)`);
  return token;
}

/** Check a tag's shape: it becomes a path segment and must not spell a seed segment. */
export function validateTag(tag: string): void {
  if (!tag) return;
  if (!/^[A-Za-z0-9_.][A-Za-z0-9_.-]*$/.test(tag)) {
    throw new Error(`tag ${JSON.stringify(tag)} must be [A-Za-z0-9_.-] with no leading '-' and no '/': it becomes a path segment and a run-id segment`);
  }
  if (/^s\d+(-|$)/.test(tag)) {
    throw new Error(`tag ${JSON.stringify(tag)} spells a seed segment; pass --seed instead so seeded and tagged namespaces can never collide`);
  }
}

export function ns(
  benchmark: string,
  substrate: string,
  mode: string,
  k: number,
  opts: { seed?: number | null; tag?: string } = {},
): string {
  if (!(MODES as readonly string[]).includes(mode)) {
    throw new Error(`unknown mode ${JSON.stringify(mode)}; the method has exactly two: agg, seq`);
  }
  if (!substrate) {
    throw new Error(`namespace needs a substrate name ('oc' | 'cx'); an empty one would let the two substrates' caches collide on every label`);
  }
  validateTag(opts.tag ?? "");
  let out = `${benchmark}-${substrate}-${mode}${Math.trunc(k)}`;
  if (opts.seed !== null && opts.seed !== undefined) out += `-s${Math.trunc(opts.seed)}`;
  if (opts.tag) out += `-${opts.tag}`;
  return out;
}

/** Every name for one (benchmark, substrate, mode, k, seed, tag) setting. */
export class Namespace {
  constructor(
    readonly benchmark: string,
    readonly substrate: string,
    readonly mode: SweepMode,
    readonly k: number,
    readonly seed: number | null = null,
    readonly tag = "",
  ) {}

  toString(): string {
    return ns(this.benchmark, this.substrate, this.mode, this.k, { seed: this.seed, tag: this.tag });
  }

  runId(taskId: string, label: string): string {
    return `${this}/${taskId}/${label}`;
  }

  taskDir(root: string, taskId: string): string {
    return `${root}/${this}/${taskId.replace(/\//g, "__")}`;
  }

  static glob(benchmark: string, substrate: string, k: number, mode = "*"): [string, string] {
    const base = `${benchmark}-${substrate}-${mode}${Math.trunc(k)}`;
    return [base, `${base}-*`];
  }
}

function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: readonly T[], seedText: string): T[] {
  const out = [...items];
  const rand = mulberry32(fnv1a(seedText));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** The full (domain, task_id) stream, the one constructor of continual-learning order.
 * seed=null is the reference order: `referenceDomainOrder`, tasks sorted. */
export function streamOrder(
  tasksByDomain: Readonly<Record<string, readonly string[]>>,
  seed: number | null,
  referenceDomainOrder: readonly string[],
): [string, string][] {
  const domains = Object.keys(tasksByDomain).sort();
  let orderedDomains: string[];
  if (seed === null) {
    const missing = domains.filter((d) => !referenceDomainOrder.includes(d));
    if (missing.length > 0) {
      throw new Error(`reference_domain_order does not cover domain(s) ${missing.join(", ")}; the frozen order list is stale — regenerate it rather than letting an unlisted domain land in an arbitrary position`);
    }
    orderedDomains = referenceDomainOrder.filter((d) => d in tasksByDomain);
  } else {
    orderedDomains = seededShuffle(domains, `${seed}:__domains__`);
  }
  const out: [string, string][] = [];
  for (const d of orderedDomains) {
    const tasks = [...(tasksByDomain[d] ?? [])].sort();
    const ordered = seed === null ? tasks : seededShuffle(tasks, `${seed}:${d}`);
    for (const t of ordered) out.push([d, t]);
  }
  return out;
}

/** Descending task count, then name. */
export function defaultReferenceDomainOrder(byDomain: Readonly<Record<string, readonly string[]>>): string[] {
  return Object.keys(byDomain).sort((a, b) => byDomain[b]!.length - byDomain[a]!.length || (a < b ? -1 : a > b ? 1 : 0));
}

// ---- The gauntlet loop (this project's process, on the ported engine) ----

export interface GauntletTask {
  taskId: string;
  domain: string;
  label: string;
}

export interface GauntletRound {
  round: number;
  scores: Scored[];
  passed: number;
  failed: number;
}

export interface GauntletReport {
  namespace: string;
  rounds: GauntletRound[];
  verdict: "pass" | "fail";
  /** Screens that failed every round up to the round cap. */
  open: string[];
  /** A 10/10 needs two clean rounds: a screen that was fixed once must
   * pass a re-judge AND a second clean round before it counts as clean. */
  secondCleanRound: boolean;
}

export const GAUNTLET_MAX_ROUNDS = 3;

/** Judge → fix → re-judge. `fix` is called once per failing screen per
 * round; the loop stops early when a round is fully clean. Returns the
 * full round history so the UI can show the loop in action. */
export function runGauntlet(
  tasks: readonly GauntletTask[],
  adapter: ScoreAdapter,
  fix: (task: GauntletTask, scored: Scored) => void,
  opts: { namespace?: string; maxRounds?: number; k?: number } = {},
): GauntletReport {
  const maxRounds = opts.maxRounds ?? GAUNTLET_MAX_ROUNDS;
  const rounds: GauntletRound[] = [];
  let open: string[] = tasks.map((t) => t.taskId);
  let secondCleanRound = false;
  for (let round = 1; round <= maxRounds; round++) {
    const scores = tasks.map((task) => judgeOne(
      adapter,
      task.taskId,
      "seq",
      opts.k ?? 1,
      task.label,
      `${opts.namespace ?? "gauntlet"}-${task.taskId}-r${round}`,
      task.taskId,
    ));
    const failed = scores.filter((s) => !s.allPass);
    rounds.push({ round, scores, passed: scores.length - failed.length, failed: failed.length });
    if (failed.length === 0) {
      if (round > 1) secondCleanRound = true;
      open = [];
      break;
    }
    if (round === maxRounds) {
      open = failed.map((s) => s.taskId);
      break;
    }
    for (const scored of failed) {
      const task = tasks.find((t) => t.taskId === scored.taskId)!;
      fix(task, scored);
    }
  }
  return {
    namespace: opts.namespace ?? ns("gauntlet", "mausbot", "seq", opts.k ?? 1),
    rounds,
    verdict: open.length === 0 ? "pass" : "fail",
    open,
    secondCleanRound,
  };
}
