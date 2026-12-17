import { describe, expect, it } from "vitest";
import { approvalContext } from "./approval-context";

describe("approvalContext", () => {
  it("lit le montant et l'hôte d'une demande de paiement Dots/Espresso", () => {
    const ctx = approvalContext("payment_request", "MobilePay/Vipps 429 kr to DSB for the ticket");
    expect(ctx.amount).toBe("429 kr");
    expect(ctx.payment).toBe(true);
  });
  it("lit un montant en euros et un hôte de connexion", () => {
    const ctx = approvalContext("browser_sign_in", "Sign in to www.dsb.dk then pay 12,50 €");
    expect(ctx.amount).toBe("12,50 €");
    expect(ctx.host).toBe("www.dsb.dk");
    expect(ctx.signIn).toBe(true);
    expect(ctx.payment).toBe(true);
  });
  it("ne devine rien sur une commande shell", () => {
    const ctx = approvalContext("Bash", "ls -la /tmp");
    expect(ctx.amount).toBeNull();
    expect(ctx.host).toBeNull();
    expect(ctx.payment).toBe(false);
    expect(ctx.signIn).toBe(false);
  });
  it("lit un montant préfixé par le symbole", () => {
    expect(approvalContext("checkout", "Total $42.00").amount).toBe("$42.00");
  });
});
