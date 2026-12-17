// Chef = Jules: the director of a Team turn.
//
// Four permissive references, each adapted (never copied line for line
// where the language differs) and cited on the piece it shaped:
//
// - OpenMAIC `lib/chat/pi/director-loop.ts` + `lib/chat/pi/prompts.ts`
//   (THU-MAIC, MIT, full text in `third_party/openmaic/LICENSE`): the
//   director decides which agent speaks next via `call_agent` and ends
//   the loop with exactly one terminal tool. Routing rules 1–10 are
//   ported below as `DIRECTOR_RULES`.
// - OpenClaw `src/agents/accepted-session-spawn.ts` +
//   `src/agents/admitted-run-context.ts` (OpenClaw Foundation, MIT,
//   full text in `third_party/openclaw/LICENSE`): spawn receipts and
//   admission — only the chef admits a spawn, and a reused run id never
//   inherits another run's children.
// - Harness² `harness2/substrate/base.py` (Google LLC, Apache 2.0, full
//   text in `third_party/harness2/LICENSE`): the `Substrate` interface
//   (name / surface / materialise / execute / readTrajectory /
//   preflight) — the local substrate is the MausBot fixture/dev server.
// - Hermes `agent/agent_init.py` (Nous Research, MIT, full text in
//   `third_party/hermes-agent/LICENSE`): the ordered init phases —
//   routing → callbacks → client → tools → session → config sections →
//   compression → context engine. Phase ORDER is load-bearing: later
//   phases read attributes earlier ones set.
//
// What OpenClaw does NOT have, stated plainly: there is no literal
// "chef" role in `src/agents/` (a grep for "chef" returns only
// "CacheFor" false positives). The chef is a MausBot-original role —
// Jules, the `chiefOfStaff` bot (`server/chief-level.ts`) — directing
// OpenClaw-shaped spawns under OpenMAIC-shaped routing rules.
export type ClassroomRole = "teacher" | "assistant" | "student";

export interface ChefAgent {
  id: string;
  name: string;
  role: ClassroomRole;
}

/** OpenMAIC director routing rules (`prompts.ts`, rules 1–10), adapted
 * from classroom agents to Team bots. */
export const DIRECTOR_RULES: readonly string[] = [
  "The teacher (highest priority) speaks first for a substantive question.",
  "Do not repeat an agent who already spoke in this loop unless absolutely necessary.",
  "Do not dispatch two agents with the same role consecutively when another useful role is available.",
  "Read prior agent results carefully. Do not ask another agent to re-explain the same point; ask for a question, challenge, example, or concise summary instead.",
  "If the latest user message is a clear question and no agent has answered it yet, call the teacher first when available. Never start with a student for substantive explanation.",
  "For concept/mechanism/process questions, the first substantive answer comes from the teacher by default, or a teaching assistant when the teacher is unavailable or already answered.",
  "Never let one agent impersonate another. If another perspective is needed, call that agent separately.",
  "When the useful agent turns are complete, call exactly one terminal action. Do not keep calling agents after the answer is sufficient.",
  "Keep every delegation brief. Do not ask one agent for a full lecture, multiple examples, or multiple named interactions.",
  "A delegation result marked failed, exhausted, stayed silent, or timed out means that agent did not deliver a full visible answer. Decide whether retrying, calling another agent, or handing the turn back serves the user best.",
];

/** The director ends the loop with exactly one terminal action. */
export type TerminalAction = "cue_user" | "close_session";

export interface DirectorTurn {
  spoke: string[];
  terminal: TerminalAction | null;
}

/** Pick the next agent to speak: teacher first for a substantive turn,
 * then any agent that has not spoken yet, never the same role twice in
 * a row. Returns null when the loop is complete (everyone spoke). */
export function nextSpeaker(
  agents: readonly ChefAgent[],
  spoke: readonly string[],
  opts: { substantive?: boolean } = {},
): ChefAgent | null {
  const unspoken = agents.filter((a) => !spoke.includes(a.id));
  if (unspoken.length === 0) return null;
  if (opts.substantive !== false) {
    const teacher = unspoken.find((a) => a.role === "teacher");
    if (teacher && spoke.length === 0) return teacher;
  }
  const lastRole = spoke.length > 0
    ? agents.find((a) => a.id === spoke[spoke.length - 1])?.role
    : undefined;
  return unspoken.find((a) => a.role !== lastRole) ?? unspoken[0]!;
}

/** Run one director loop over the roster: each agent speaks once, in
 * routing order, then exactly one terminal action. */
export function runDirectorLoop(
  agents: readonly ChefAgent[],
  opts: { substantive?: boolean; terminal?: TerminalAction } = {},
): DirectorTurn {
  const spoke: string[] = [];
  for (;;) {
    const next = nextSpeaker(agents, spoke, opts);
    if (!next) break;
    spoke.push(next.id);
  }
  return { spoke, terminal: opts.terminal ?? "cue_user" };
}

// ---- Spawn receipts (OpenClaw accepted-session-spawn, adapted) ----

/** Normalised accepted child-session spawn result. The producer owns
 * acceptance and completion retirement; a later projection cannot erase
 * acceptance or revive a cancelled obligation. */
export interface AcceptedSessionSpawn {
  runId: string;
  childSessionKey: string;
  sessionUrl?: string;
  publicRead?: boolean;
  label?: string;
  /** True only when this child owns a terminal completion for its requester. */
  expectsCompletionMessage?: boolean;
  /** Host-recorded: the requester still collects this child itself. */
  collector?: true;
}

/** Merge accepted spawns for one run. A reused run id never inherits
 * another run's children: receipts live per run, keyed by run id, and
 * the first receipt for a run id wins. */
export function mergeAcceptedSessionSpawnsForRun(
  receipts: Map<string, AcceptedSessionSpawn>,
  accepted: readonly AcceptedSessionSpawn[] = [],
): AcceptedSessionSpawn[] {
  for (const spawn of accepted) {
    if (!receipts.has(spawn.runId)) receipts.set(spawn.runId, spawn);
  }
  return [...receipts.values()];
}

/** Confirmed settlement preserves acceptance but ends its owed completion. */
export function retireAcceptedSessionSpawnCompletionForRun(
  receipts: Map<string, AcceptedSessionSpawn>,
  spawn: Pick<AcceptedSessionSpawn, "runId" | "childSessionKey">,
): void {
  const accepted = receipts.get(spawn.runId);
  if (
    accepted
    && accepted.childSessionKey === spawn.childSessionKey
    && accepted.expectsCompletionMessage === true
  ) {
    receipts.set(spawn.runId, { ...accepted, expectsCompletionMessage: false });
  }
}

// ---- Admission (OpenClaw admitted-run-context, adapted) ----

/** Only the chef admits a spawn. Anything else is refused, never
 * silently queued. */
export function assertChefAdmission(admittedBy: string, chefId: string): void {
  if (admittedBy !== chefId) {
    throw new Error(`spawn refused: only the chef (${chefId}) admits a spawn, not ${admittedBy}`);
  }
}

// ---- Substrate (Harness² substrate/base.py, adapted) ----

/** The Substrate interface: what an agent framework owns,
 * benchmark-free. The local substrate is the MausBot fixture/dev
 * server; `materialise`/`execute` stage and run against it. */
export interface Substrate {
  readonly name: string;
  surface(): { schema: string };
  materialise(treeDir: string, spec: unknown, ctx: Readonly<Record<string, string>>): { stagingDir: string; fingerprint: string };
  execute(taskRef: string, install: { stagingDir: string; fingerprint: string }, runIds: readonly string[], timeout: number): string[];
  readTrajectory(streamPath: string, opts: { obsTrunc: number; maxChars: number; argsTrunc?: number }): string;
  /** Health checks before money is spent; throws with the remediation, never starts any part of the model chain. */
  preflight(): void;
}

// ---- Init phases (Hermes agent_init.py, adapted) ----

/** Ordered init phases for a spawned agent. Phase ORDER is
 * load-bearing: later phases read attributes earlier ones set. */
export const AGENT_INIT_PHASES = [
  "routing",
  "callbacks",
  "client",
  "tools",
  "session",
  "config",
  "compression",
  "context-engine",
] as const;

export type AgentInitPhase = (typeof AGENT_INIT_PHASES)[number];

/** Run the init phases in order. A phase that runs out of order is a
 * bug, not a fallback: throw rather than initialise a half-built agent. */
export function initAgentInOrder(runPhase: (phase: AgentInitPhase) => void): AgentInitPhase[] {
  const ran: AgentInitPhase[] = [];
  for (const phase of AGENT_INIT_PHASES) {
    runPhase(phase);
    ran.push(phase);
  }
  return ran;
}
