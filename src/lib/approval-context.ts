// Contexte d'une carte d'approbation inline (référence Dots/Espresso :
// la carte dit quoi, combien, pour qui, avant le geste). Extraction pure
// depuis l'outil et le détail de la demande — jamais inventée : ce qui
// n'est pas dans la demande n'est pas affiché.

export interface ApprovalContext {
  /** Montant lisible trouvé dans la demande (« 429 kr », « 12,50 € »), sinon null. */
  amount: string | null;
  /** Hôte visé par la demande (connexion, envoi), sinon null. */
  host: string | null;
  /** Demande de paiement : la carte le dit et rien n'est débité avant l'approbation. */
  payment: boolean;
  /** Demande de connexion à un service. */
  signIn: boolean;
  /** Moyen de paiement nommé dans la demande (« MobilePay »), sinon null. */
  method: string | null;
}

const PAYMENT_TOOL = /(pay|payment|purchase|buy|checkout|transfer|virement|paiement)/i;
const PAYMENT_WORDS = /(paiement|payer|payment|pay\b|mobilepay|vipps|checkout|purchase|acheter|virement|débit|debit)/i;
const SIGN_IN_WORDS = /(sign[ -]?in|log[ -]?in|connexion|connecter|se connecter|login|auth)/i;
const AMOUNT = /(\d{1,3}(?:[ .]\d{3})*(?:[,.]\d{1,2})?|\d+(?:[,.]\d{1,2})?)\s*(€|eur|kr|dkk|nok|sek|\$|usd|fcfa|xof|£|gbp)/i;
const AMOUNT_BEFORE = /(€|\$|£)\s*(\d{1,3}(?:[ .]\d{3})*(?:[,.]\d{1,2})?|\d+(?:[,.]\d{1,2})?)/i;
const URL_HOST = /https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/i;
const METHOD = /(mobilepay|vipps|apple pay|google pay|paypal|visa|mastercard|amex|carte bancaire|bank card)/i;
const BARE_HOST = /\b((?:www\.)?[a-z0-9-]+\.(?:dk|com|fr|net|org|io|app|co|be|ch|ca|de|es|it|nl|no|se|fi|uk))\b/i;

export function approvalContext(tool: string, detail: string): ApprovalContext {
  const text = `${tool} ${detail}`;
  const amountMatch = detail.match(AMOUNT) ?? detail.match(AMOUNT_BEFORE);
  const amount = amountMatch ? amountMatch[0].replace(/\s+/g, " ").trim() : null;
  const hostMatch = detail.match(URL_HOST) ?? detail.match(BARE_HOST);
  const host = hostMatch ? hostMatch[1]!.toLowerCase() : null;
  const methodMatch = detail.match(METHOD);
  return {
    amount,
    host,
    method: methodMatch ? methodMatch[0].replace(/\s+/g, " ").trim() : null,
    payment: PAYMENT_TOOL.test(tool) || PAYMENT_WORDS.test(text),
    signIn: SIGN_IN_WORDS.test(text),
  };
}
