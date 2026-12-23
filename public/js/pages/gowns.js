import { buyOrRent, choices, onChoose } from '../components/controls.js';
import { gownCard } from '../components/gown.js';
import { updateHeader } from '../components/header.js';
import { track } from '../lib/activity.js';
import { priceLabel } from '../lib/format.js';
import { isSaved } from '../lib/saved.js';
import { html } from '../lib/html.js';
import { transition } from '../lib/motion.js';
import { setState, state } from '../lib/state.js';
import { colours, findGown, gowns, occasions } from '../shared/catalogue.js';

const ALL = 'All';
const SAVED = 'Saved';
const heading = () => (state.mode === 'rent' ? 'Gowns to rent' : 'Gowns to buy');

const noMatches = () => html`
  <div class="empty">
    <p>No gowns in this selection are online yet. See all gowns, or book a fitting and we will help you find one.</p>
    <button class="button button-line" data-show-all>See all gowns</button>
  </div>`;

const nothingSaved = () => html`
  <div class="empty">
    <p>You have not saved any gowns yet. Open a gown you like and tap the heart beside its name to keep it here, on this device.</p>
    <button class="button button-line" data-show-all>See all gowns</button>
  </div>`;

export function gownsPage({ query }) {
  if (['buy', 'rent'].includes(query.get('mode'))) setState({ mode: query.get('mode') });
  let occasion = occasions.includes(query.get('occasion')) ? query.get('occasion') : ALL;
  if (query.has('saved')) occasion = SAVED;
  let colour = Object.hasOwn(colours, query.get('colour') ?? '') ? query.get('colour') : null;

  function mount(main) {
    const rail = main.querySelector('.rail');
    const picked = main.querySelector('[data-picked]');

    function draw() {
      const matches = gowns.filter((gown) =>
        (occasion === ALL || (occasion === SAVED ? isSaved(gown.id) : gown.occasions.includes(occasion))) && (!colour || gown.colour === colour));
      picked.hidden = !colour;
      rail.innerHTML = matches.length ? html`${matches.map((gown) => gownCard(gown, state.mode))}` : occasion === SAVED && !colour ? nothingSaved() : noMatches();
    }

    onChoose(main, 'occasion', (value) => {
      occasion = value;
      if (![ALL, SAVED].includes(value)) track('filter', value);
      transition(draw);
    });
    onChoose(main, 'mode', (mode) => {
      setState({ mode });
      main.querySelector('h1').textContent = heading();
      rail.querySelectorAll('[data-gown]').forEach((card) => {
        card.querySelector('p').textContent = priceLabel(findGown(card.dataset.gown), mode);
      });
      updateHeader('gowns');
    });
    picked.querySelector('button').addEventListener('click', () => {
      colour = null;
      transition(draw);
    });
    rail.addEventListener('click', (event) => {
      if (!event.target.closest('[data-show-all]')) return;
      colour = null;
      main.querySelector(`[data-control="occasion"] [data-value="${ALL}"]`).click();
    });

    for (const value of [occasion, colour]) if (value && ![ALL, SAVED].includes(value)) track('filter', value);
    draw();
  }

  return {
    title: heading(),
    content: html`
      <section class="page">
        <h1>${heading()}</h1>
        <div class="filters">
          ${choices({ name: 'occasion', label: 'Occasion', options: [ALL, SAVED, ...occasions], value: occasion })}
          ${buyOrRent(state.mode)}
        </div>
        <p class="picked" data-picked><span>Colour: ${colour}</span><button class="link">Show all colours</button></p>
        <div class="rail"></div>
      </section>`,
    mount,
  };
}
