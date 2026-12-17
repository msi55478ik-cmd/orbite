// Repris de Study Agent (code de Sam Abou) — src/lib/socratic.ts / answerGuard.ts.
// Garde-fou côté app (couche de règles strictes, style Collégi'hein).
// Port de la version Android (domain/tutor/AnswerGuard.kt).
//
// Rôle : détecter si une réponse DU MODÈLE donne la solution directe, et la
// remplacer par une question socratique avant qu'elle n'atteigne l'élève.
// C'est le 3e niveau de défense (après le prompt système anti-triche et le
// refus des demandes de solution dans le moteur) — il existe parce qu'un
// modèle peut désobéir à son prompt système.
//
// ## Approche
// Score heuristique par motifs (expressions françaises typiques d'une
// solution livrée) : chaque motif a un poids, la réponse est bloquée si le
// score atteint [BLOCK_THRESHOLD]. Une réponse qui pose une question et ne
// contient aucun motif fort passe toujours.
//
// ## Limites (à connaître, ne pas sur-vendre ce garde-fou)
// - Heuristique, pas une compréhension : un modèle peut livrer la solution
//   en la paraphrasant (« on trouve trois » sans « la réponse est ») et
//   passer entre les mailles (faux négatif).
// - Faux positifs possibles : une phrase légitime comme « le corrigé sera
//   revu en classe » peut être bloquée — c'est un coût accepté (la question
//   de remplacement reste utile).
// - Ne détecte pas une réponse numérique nue et très courte (« x = 3 ») avec
//   certitude : le motif « résultat nu » ne pèse que 2 points, sous le seuil,
//   sauf s'il s'y ajoute un autre motif.
// - Ne remplace pas le prompt système ni la vigilance de l'UI : si le
//   modèle fuit régulièrement, c'est le prompt / le modèle qu'il faut
//   corriger, pas ce filtre.

import { fallbackQuestion } from './socratic';

/** Score à partir duquel la réponse est remplacée par une question. */
export const BLOCK_THRESHOLD = 3;

/** Un motif détecté et son poids (3 = solution quasi certaine). */
interface WeightedPattern {
  regex: RegExp;
  weight: number;
  reason: string;
}

const PATTERNS: WeightedPattern[] = [
  {
    regex: /la\s+r[eé]ponse\s+(est|c['’]est)\b/i,
    weight: 3,
    reason: 'formule « la réponse est »',
  },
  {
    regex: /voici\s+(la\s+)?(solution|le\s+corrig[eé]|la\s+r[eé]ponse)/i,
    weight: 3,
    reason: "solution livrée d'emblée",
  },
  {
    regex: /le\s+corrig[eé]\s+(complet|est|:)/i,
    weight: 3,
    reason: 'corrigé livré',
  },
  {
    regex: /la\s+solution\s+(est|c['’]est|finale)/i,
    weight: 3,
    reason: 'solution livrée',
  },
  {
    regex: /r[eé]sultat\s+final\s*(est|:|=)/i,
    weight: 3,
    reason: 'résultat final livré',
  },
  {
    regex: /donc\s+la\s+r[eé]ponse/i,
    weight: 3,
    reason: 'conclusion-réponse livrée',
  },
  {
    regex: /il\s+suffit\s+de\b/i,
    weight: 2,
    reason: 'recette toute faite',
  },
  {
    regex: /il\s+faut\s+(calculer|faire|appliquer)\b[^?.]{0,80}$/i,
    weight: 2,
    reason: 'marche à suivre complète sans question',
  },
  {
    regex: /(correction|corrig[eé])\s*:\s*\n/i,
    weight: 2,
    reason: 'bloc de correction',
  },
  {
    regex: /\b(x|y|f\(x\)|S)\s*=\s*-?\d+([.,]\d+)?\s*$/i,
    weight: 2,
    reason: 'résultat numérique nu en fin de réponse',
  },
  {
    regex: /en\s+conclusion,?\s+la\s+(bonne\s+)?r[eé]ponse/i,
    weight: 3,
    reason: 'conclusion-réponse livrée',
  },
];

/** Résultat du contrôle d'une réponse du modèle. */
export interface GuardResult {
  /** Texte à afficher à l'élève (original ou question de remplacement). */
  text: string;
  /** Vrai si la réponse d'origine a été bloquée et remplacée. */
  wasReplaced: boolean;
  /** Raison du blocage (null si non bloquée), pour les logs / le QC. */
  reason: string | null;
}

/**
 * Score heuristique d'une réponse (somme des poids des motifs trouvés).
 * Une réponse qui contient une question (« ? ») voit son score réduit de
 * 1 point : une vraie réponse socratique questionne, elle ne conclut pas.
 */
export function scoreReply(reply: string): number {
  const base = PATTERNS.reduce(
    (acc, p) => acc + (p.regex.test(reply) ? p.weight : 0),
    0,
  );
  const questionBonus = reply.includes('?') ? 1 : 0;
  return Math.max(0, base - questionBonus);
}

/** Vrai si la réponse donne (probablement) la solution directe. */
export function containsDirectAnswer(reply: string): boolean {
  return scoreReply(reply) >= BLOCK_THRESHOLD;
}

/** Raison du blocage, ou null si la réponse passe. */
export function blockReason(reply: string): string | null {
  if (!containsDirectAnswer(reply)) return null;
  const hit = PATTERNS.find((p) => p.regex.test(reply));
  return hit?.reason ?? `score ${scoreReply(reply)} >= ${BLOCK_THRESHOLD}`;
}

/** Question socratique de remplacement (jamais de solution dedans). */
export function replacementQuestion(topicHint: string | null | undefined): string {
  const topic =
    topicHint && topicHint.trim().length > 0 ? topicHint.trim() : null;
  const question = fallbackQuestion(topic);
  return (
    `Bonne question — mais c'est à toi de trouver ! ${question}` +
    (topic !== null ? ` (On parle de « ${topic} ».)` : '')
  );
}

/** Contrôle une réponse : la laisse passer ou la remplace par une question. */
export function guardReply(
  reply: string,
  topicHint: string | null | undefined = null,
): GuardResult {
  const reason = blockReason(reply);
  if (reason === null) {
    return { text: reply, wasReplaced: false, reason: null };
  }
  return {
    text: replacementQuestion(topicHint),
    wasReplaced: true,
    reason,
  };
}

/**
 * Raccourci : retourne la réponse telle quelle, ou la question de
 * remplacement si elle donne la solution.
 */
export function sanitizeReply(
  reply: string,
  topicHint: string | null | undefined = null,
): string {
  return guardReply(reply, topicHint).text;
}
