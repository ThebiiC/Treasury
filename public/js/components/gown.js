import { html } from '../lib/html.js';
import { priceLabel } from '../lib/format.js';
import { transition } from '../lib/motion.js';
import { paths } from '../shared/routes.js';

/** Sharing a transition name lets the photo travel from one page to the next. */
const photoStyle = (gown) => `aspect-ratio:${gown.photos[0].ratio};view-transition-name:gown-${gown.id}`;

/** A gown hanging on the rail. */
export function gownCard(gown, mode) {
  return html`<article class="hang" data-gown="${gown.id}">
    <a href="${paths.gown(gown.id)}">
      <img src="${gown.photos[0].src}" alt="" loading="lazy" style="${photoStyle(gown)}">
      <h3>${gown.name}</h3>
      <p>${priceLabel(gown, mode)}</p>
    </a>
  </article>`;
}

const thumbnail = (gown, photo, index) => html`
  <button type="button" data-photo="${index}" aria-pressed="${String(index === 0)}" aria-label="Photo ${index + 1} of ${gown.photos.length}">
    <img src="${photo.src}" alt="">
  </button>`;

/** The large photo beside a gown's details. With gallery, small photos below it show the other angles. */
export function gownPhoto(gown, { gallery = false } = {}) {
  return html`
    <figure class="photo photo-mounted">
      <img data-main-photo src="${gown.photos[0].src}" alt="${gown.name}" style="${photoStyle(gown)}">
      ${gallery && gown.photos.length > 1 && html`
        <div class="thumbnails" role="group" aria-label="More photos">${gown.photos.map((photo, index) => thumbnail(gown, photo, index))}</div>`}
    </figure>`;
}

/** Makes the small photos change the large one. */
export function startGallery(root, gown) {
  const main = root.querySelector('[data-main-photo]');
  const thumbnails = root.querySelector('.thumbnails');
  thumbnails?.addEventListener('click', (event) => {
    const chosen = event.target.closest('[data-photo]');
    if (!chosen || chosen.getAttribute('aria-pressed') === 'true') return;
    const { src, ratio } = gown.photos[chosen.dataset.photo];
    transition(() => {
      main.src = src;
      main.style.aspectRatio = ratio;
      thumbnails.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', button === chosen));
    });
  });
}
