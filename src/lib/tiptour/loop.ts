import {
  elementFingerprint,
  findElement,
  screenFingerprint,
  validateScreen,
  verifyTarget,
  type ScreenElement,
  type ScreenModel,
  type TipTourAction,
} from "./screen-model";
import { approvalBinding, checkApproval, classifyAction, LEVEL, type Approval } from "./policy";
import { THRESHOLDS, type Decider, type Decision } from "./decider";
import { createJournal, type Journal } from "./journal";

export const STOP = {
  DONE: "objectif atteint ou impossible selon le décideur",
  LOW_CONFIDENCE: "confiance trop basse",
  FORBIDDEN: "zone interdite",
  REFUSED: "refusé par l'utilisateur",
  MAX_STEPS: "nombre maximal d'étapes atteint",
  USER_STOP: "arrêt demandé par l'utilisateur",
  TARGET_LOST: "cible perdue à la re-détection",
  EFFECT_UNVERIFIED: "effet attendu non vérifié après l'action",
  INVALID_SCREEN: "modèle d'écran invalide",
} as const;

export interface TipTourProvider {
  snapshot(): Promise<ScreenModel> | ScreenModel;
  execute(action: TipTourAction, element: ScreenElement): Promise<{ screen: ScreenModel }> | { screen: ScreenModel };
  highlight?(element: ScreenElement | null): void;
}

export interface ApprovalRequest {
  action: TipTourAction;
  element: ScreenElement;
  classification: { level: string; reasons: string[] };
  decision: Decision;
  binding: string;
  step: number;
  maxSteps: number;
  screenTitle: string;
}

export interface TipTourResult {
  stop: string;
  executed: number;
  journal: Journal["entries"];
  journalText: string;
}

export async function runTipTour(opts: {
  goal: string;
  provider: TipTourProvider;
  decider: Decider;
  approve: (req: ApprovalRequest) => Promise<Approval | null> | Approval | null;
  maxSteps?: number;
  stopSignal?: { stopped: boolean };
  now?: () => number;
  journal?: Journal;
}): Promise<TipTourResult> {
  const maxSteps = Math.min(12, Math.max(1, opts.maxSteps ?? 8));
  const stopSignal = opts.stopSignal ?? { stopped: false };
  const now = opts.now ?? (() => Date.now());
  const journal = opts.journal ?? createJournal(now);
  const finish = (stop: string, executed: number): TipTourResult => {
    journal.log("fin", `Arrêt: ${stop}`, { executed });
    opts.provider.highlight?.(null);
    return { stop, executed, journal: journal.entries, journalText: journal.render() };
  };

  journal.log("début", `Objectif: « ${opts.goal} » (max ${maxSteps} étapes)`);
  let screen = await opts.provider.snapshot();
  let executed = 0;
  let lastExecutedId: string | null = null;

  for (let step = 1; step <= maxSteps; step++) {
    if (stopSignal.stopped) return finish(STOP.USER_STOP, executed);

    const errors = validateScreen(screen);
    if (errors.length) {
      journal.log("erreur", `Écran invalide: ${errors.join("; ")}`);
      return finish(STOP.INVALID_SCREEN, executed);
    }
    const screenFp = screenFingerprint(screen);
    journal.log("détection", `Étape ${step}: écran « ${screen.title ?? screen.id} » (${screen.elements.length} éléments)`);

    const decision = await opts.decider({ goal: opts.goal, screen, step });
    journal.log(
      "décision",
      `Proposition: ${decision.action}${decision.elementId ? ` sur ${decision.elementId}` : ""} — confiance ${decision.confidence.toFixed(2)} — ${decision.rationale}`,
      { confidence: decision.confidence },
    );

    if (decision.forbiddenHint) {
      journal.log("garde", "Le décideur signale une action sensible: blocage avant toute proposition à l'utilisateur.");
      return finish(STOP.FORBIDDEN, executed);
    }
    if (decision.action === "done" || !decision.elementId) {
      return finish(STOP.DONE, executed);
    }
    if (decision.elementId === lastExecutedId) {
      journal.log("re-détection", "La cible vient d'être atteinte: l'étape suivante serait une répétition.");
      return finish(STOP.DONE, executed);
    }
    if (decision.confidence < THRESHOLDS.surface) {
      journal.log("garde", `Confiance ${decision.confidence.toFixed(2)} < ${THRESHOLDS.surface}: on n'agit pas sur un doute.`);
      return finish(STOP.LOW_CONFIDENCE, executed);
    }

    const element = findElement(screen, decision.elementId);
    if (!element) {
      journal.log("garde", `Élément ${decision.elementId} absent de l'instantané courant.`);
      return finish(STOP.TARGET_LOST, executed);
    }

    const classification = classifyAction(screen, decision.action, element);
    journal.log("politique", `Classification: ${classification.level} (${classification.reasons.join("; ")})`);
    if (classification.level === LEVEL.FORBIDDEN) {
      return finish(STOP.FORBIDDEN, executed);
    }

    opts.provider.highlight?.(element);

    if (classification.level === LEVEL.APPROVAL) {
      const binding = approvalBinding(screenFp, decision.action, elementFingerprint(element));
      const approval = await opts.approve({
        action: decision.action,
        element,
        classification,
        decision,
        binding,
        step,
        maxSteps,
        screenTitle: screen.title ?? screen.id,
      });
      const check = checkApproval(approval, binding, now());
      if (!check.ok) {
        journal.log("approbation", `Non exécuté: ${check.reason}`);
        return finish(approval?.decision === "deny" ? STOP.REFUSED : STOP.USER_STOP, executed);
      }
      journal.log("approbation", `Autorisé par l'utilisateur: ${decision.action} sur « ${element.label} »`);
      if (approval) approval.used = true;
    } else if (decision.confidence < THRESHOLDS.act) {
      journal.log("garde", `Lecture seule à confiance ${decision.confidence.toFixed(2)} < ${THRESHOLDS.act}: surbrillance seule, sans exécution.`);
      return finish(STOP.DONE, executed);
    }

    if (stopSignal.stopped) return finish(STOP.USER_STOP, executed);

    const fresh = await opts.provider.snapshot();
    const verified = verifyTarget(element, fresh);
    if (!verified.ok) {
      journal.log("re-détection", `Cible non re-vérifiée: ${verified.reason} — rien n'a été touché.`);
      return finish(STOP.TARGET_LOST, executed);
    }

    const result = await opts.provider.execute(decision.action, element);
    executed++;
    lastExecutedId = element.id;
    journal.log("exécution", `${decision.action} sur « ${element.label} » exécuté`);
    screen = result.screen;

    if (decision.expect?.appears || decision.expect?.disappears) {
      const labels = screen.elements.map((el) => el.label);
      const appearsOk = !decision.expect.appears || labels.some((l) => l.includes(decision.expect!.appears!));
      const disappearsOk = !decision.expect.disappears || !labels.some((l) => l.includes(decision.expect!.disappears!));
      if (!appearsOk || !disappearsOk) {
        journal.log("re-détection", "Effet attendu non vérifié sur le nouvel écran.");
        return finish(STOP.EFFECT_UNVERIFIED, executed);
      }
      journal.log("re-détection", "Effet attendu vérifié.");
    }
  }
  return finish(STOP.MAX_STEPS, executed);
}
