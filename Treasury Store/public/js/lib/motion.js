/** True when the visitor's device asks for less movement. */
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** Runs a page change as one smooth transition where the browser supports it. */
export function transition(change) {
  if (!document.startViewTransition || reducedMotion.matches) {
    change();
    return;
  }
  document.startViewTransition(change).ready.catch(() => {
    // The browser skipped the animation. The change itself still happened.
  });
}
