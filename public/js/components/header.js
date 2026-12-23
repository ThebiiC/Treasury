import { reducedMotion } from '../lib/motion.js';
import { state } from '../lib/state.js';

const STIFFNESS = 110;
const DAMPING = 21;
const STEP = 0.008;
const FORM_DISTANCE = 150;
const R_LEAVES_MS = 350;
const rentalPages = ['gowns', 'gown', 'bag'];

let onLogoChange = () => {};

/** Marks the current page in the menu, and changes the logo from T to TR on the rental pages. */
export function updateHeader(page) {
  const current = page === 'gowns' || page === 'gown' ? state.mode : page;
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  const header = document.getElementById('header');
  const renting = state.mode === 'rent' && rentalPages.includes(page);
  if (header.classList.contains('is-rent') === renting) return;
  header.classList.toggle('is-rent', renting);
  onLogoChange();
}

/**
 * The large name folds into the logo once the page is scrolled, and opens again at the top.
 * The rental pages always show the logo, so the change to TR can be seen.
 * --fold runs from 0 (name) to 1 (logo) on a soft spring, so it can turn back midway but
 * never stops halfway.
 * --island follows the scroll itself: 0 at the top, where there is no bar, to 1 once its outline
 * is drawn and filled in.
 */
export function startHeader() {
  const header = document.getElementById('header');
  let fold = 0;
  let speed = 0;
  let goal = 0;
  let last = 0;
  let island = 0;
  let islandGoal = 0;
  let frame = 0;
  let pause = 0;

  function animate(now) {
    for (let left = Math.min((now - last) / 1000, 0.1); left > 0; left -= STEP) {
      const step = Math.min(left, STEP);
      speed += ((goal - fold) * STIFFNESS - speed * DAMPING) * step;
      fold += speed * step;
      island += (islandGoal - island) * Math.min(step * 12, 1);
    }
    if (reducedMotion.matches || (Math.abs(goal - fold) < 0.002 && Math.abs(speed) < 0.02)) {
      fold = goal;
      speed = 0;
    }
    if (reducedMotion.matches || Math.abs(islandGoal - island) < 0.002) island = islandGoal;
    last = now;
    header.style.setProperty('--fold', fold.toFixed(4));
    header.classList.toggle('is-folded', fold > 0.5);
    header.classList.toggle('is-formed', island > 0.65);
    document.documentElement.style.setProperty('--island', island.toFixed(4));
    frame = fold === goal && island === islandGoal ? 0 : requestAnimationFrame(animate);
  }

  function onScroll() {
    // A page too short to scroll the whole distance still gets the full bar at its end.
    const distance = Math.min(FORM_DISTANCE, document.documentElement.scrollHeight - window.innerHeight);
    islandGoal = distance > 0 ? Math.min(Math.max(window.scrollY / distance, 0), 1) : 0;
    if (pause) {
      // The logo is still changing, so the name waits.
    } else if (window.scrollY > 60 || header.classList.contains('is-rent')) goal = 1;
    else if (window.scrollY < 20) goal = 0;
    if (frame || (fold === goal && island === islandGoal)) return;
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }

  // Leaving the rentals, the R slides back behind the T before the name opens.
  onLogoChange = () => {
    clearTimeout(pause);
    if (header.classList.contains('is-rent') || reducedMotion.matches) {
      pause = 0;
      onScroll();
    } else {
      pause = setTimeout(() => {
        pause = 0;
        onScroll();
      }, R_LEAVES_MS);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
