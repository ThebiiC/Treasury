const FONT_WAIT_MS = 800;
const NAME_FONT = "700 40px 'Libre Caslon Text'";

/** The first time, waits briefly for the logo's font so the letters do not change as they appear. */
const fontReady = Promise.race([
  document.fonts.load(NAME_FONT).catch(() => {}),
  new Promise((resolve) => setTimeout(resolve, FONT_WAIT_MS)),
]);

/** The name at the top comes out of its line each time a page opens. */
export async function playHeaderName() {
  const name = document.getElementById('header-name');
  name.classList.add('is-closed');
  await fontReady;
  name.getBoundingClientRect(); // Settles the closed state, so that opening it is animated.
  name.classList.remove('is-closed');
}

/** The name in the footer does the same each time the visitor reaches it. */
export function startFooterName() {
  const name = document.getElementById('footer-name');
  new IntersectionObserver(([entry]) => {
    // Resets only once it is fully out of view, so nobody sees it close.
    if (!entry.isIntersecting) name.classList.add('is-closed');
    else if (entry.intersectionRatio >= 0.6) name.classList.remove('is-closed');
  }, { threshold: [0, 0.6] }).observe(name);
}
