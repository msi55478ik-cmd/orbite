// View Transitions API (natif navigateur, aucune dépendance) : transitions
// entre écrans/onglets là où c'est sûr. Repli propre : mise à jour directe si
// l'API est absente (WebView anciennes) ou si l'utilisateur réduit les animations.

export function shouldUseViewTransition(env: {
  hasApi: boolean;
  reducedMotion: boolean;
}): boolean {
  return env.hasApi && !env.reducedMotion;
}

export function runViewTransition(update: () => void): void {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => unknown;
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!shouldUseViewTransition({ hasApi: typeof doc.startViewTransition === "function", reducedMotion })) {
    update();
    return;
  }
  doc.startViewTransition!(update);
}

/** Glissement directionnel tiroir → conversation : l'écran touché devient le suivant. */
export function runSlideTransition(update: () => void): void {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!shouldUseViewTransition({ hasApi: typeof doc.startViewTransition === "function", reducedMotion })) {
    update();
    return;
  }
  document.documentElement.dataset.vtSlide = "forward";
  const transition = doc.startViewTransition!(update);
  void transition.finished.finally(() => { delete document.documentElement.dataset.vtSlide; });
}
