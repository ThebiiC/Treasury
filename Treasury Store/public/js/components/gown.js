import { html } from '../lib/html.js';
import { priceLabel } from '../lib/format.js';
import { paths } from '../shared/routes.js';

/** Sharing a transition name lets the photo travel from one page to the next. */
const photoStyle = (gown) => `aspect-ratio:${gown.ratio};view-transition-name:gown-${gown.id}`;

/** A gown hanging on the rail. */
export function gownCard(gown, mode) {
  return html`<a class="hang" href="${paths.gown(gown.id)}" data-gown="${gown.id}">
    <img src="${gown.image}" alt="" style="${photoStyle(gown)}">
    <h3>${gown.name}</h3>
    <p>${priceLabel(gown, mode)}</p>
  </a>`;
}

/** The large photo beside a gown's details. */
export function gownPhoto(gown) {
  return html`<figure class="photo photo-mounted"><img src="${gown.image}" alt="${gown.name}" style="${photoStyle(gown)}"></figure>`;
}
