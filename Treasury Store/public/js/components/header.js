import { reducedMotion } from '../lib/motion.js';
import { state } from '../lib/state.js';

const STIFFNESS = 110;
const DAMPING = 21;
const STEP = 0.008;

/** Marks the current page in the menu and shows whether the bag holds a gown. */
export function updateHeader(page) {
  const current = page === 'gowns' || page === 'gown' ? state.mode : page;
  document.querySelectorAll('[data-nav]').forEach((link) => {
    if (link.dataset.nav === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  document.getElementById('bag-count').textContent = state.bag ? ' (1)' : '';
}

/**
 * The large name folds into the logo once the page is scrolled, and opens again at the top.
 * --fold runs from 0 (name) to 1 (logo) on a soft spring, so it can turn back midway but
 * never stops halfway.
 */
export function startHeader() {
  const header = document.getElementById('header');
  let fold = 0;
  let speed = 0;
  let goal = 0;
  let last = 0;
  let frame = 0;

  function animate(now) {
    for (let left = Math.min((now - last) / 1000, 0.1); left > 0; left -= STEP) {
      const step = Math.min(left, STEP);
      speed += ((goal - fold) * STIFFNESS - speed * DAMPING) * step;
      fold += speed * step;
    }
    if (reducedMotion.matches || (Math.abs(goal - fold) < 0.002 && Math.abs(speed) < 0.02)) {
      fold = goal;
      speed = 0;
    }
    last = now;
    header.style.setProperty('--fold', fold.toFixed(4));
    header.classList.toggle('is-folded', fold > 0.5);
    frame = fold === goal ? 0 : requestAnimationFrame(animate);
  }

  function onScroll() {
    if (window.scrollY > 60) goal = 1;
    else if (window.scrollY < 20) goal = 0;
    if (frame || fold === goal) return;
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}
