// Sonner (MIT) — toasts premium Papier vivant. Un seul point d'entrée pour
// les retours succès/erreur/info ; le Toaster vit dans AppToaster.
import { toast } from "sonner";

export function toastSucces(message: string): void {
  toast.success(message);
}

export function toastErreur(message: string): void {
  toast.error(message);
}

export function toastInfo(message: string): void {
  toast(message);
}
