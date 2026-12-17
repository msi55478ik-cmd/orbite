// Célébrations Duolingo brillantes (Sam 17/12) : confettis aux couleurs des
// agents, jamais en reduced-motion, jamais en boucle — un éclat par réussite.
import confetti from "canvas-confetti";

const COLORS = ["#58cc02", "#1F8BF3", "#ff9600", "#EC4899", "#0FA14E", "#3D63F2"];

export function celebrate(intensity: "small" | "big" = "small"): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const base = { colors: COLORS, disableForReducedMotion: true, zIndex: 80 };
  if (intensity === "small") {
    void confetti({ ...base, particleCount: 42, spread: 62, startVelocity: 26, origin: { y: 0.72 }, scalar: 0.9 });
    return;
  }
  void confetti({ ...base, particleCount: 90, spread: 78, startVelocity: 34, origin: { y: 0.7 } });
  window.setTimeout(() => {
    void confetti({ ...base, particleCount: 55, angle: 60, spread: 60, origin: { x: 0, y: 0.75 } });
    void confetti({ ...base, particleCount: 55, angle: 120, spread: 60, origin: { x: 1, y: 0.75 } });
  }, 160);
}
