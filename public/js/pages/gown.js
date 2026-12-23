import { buyOrRent, choices, onChoose } from '../components/controls.js';
import { gownPhoto, startGallery } from '../components/gown.js';
import { saveButton } from '../components/save-button.js';
import { updateHeader } from '../components/header.js';
import { track } from '../lib/activity.js';
import { priceLabel } from '../lib/format.js';
import { html } from '../lib/html.js';
import { navigate } from '../lib/router.js';
import { setState, state } from '../lib/state.js';
import { accessories, findGown, sizes } from '../shared/catalogue.js';
import { paths } from '../shared/routes.js';
import { localDate } from '../shared/slots.js';
import { store } from '../shared/store.js';
import { notFoundPage } from './not-found.js';

const whatsappLink = (gown) =>
  `https://wa.me/${store.whatsapp}?${new URLSearchParams({ text: `Do you have other sizes for the ${gown.name}?` })}`;

export function gownPage({ id }) {
  const gown = findGown(id);
  if (!gown) return notFoundPage();
  let size = sizes[Math.floor(sizes.length / 2)];

  function mount(main) {
    const add = main.querySelector('[data-add]');
    const rentOnly = main.querySelector('[data-rent]');
    const eventDate = main.querySelector('[name="eventDate"]');

    function sync() {
      main.querySelector('.price').textContent = priceLabel(gown, state.mode);
      rentOnly.hidden = state.mode !== 'rent';
      add.textContent = state.mode === 'rent' ? 'Rent and book a fitting' : 'Add to bag and book a fitting';
      updateHeader('gown');
    }

    onChoose(main, 'mode', (mode) => {
      setState({ mode });
      sync();
    });
    onChoose(main, 'size', (value) => {
      size = Number(value);
    });
    eventDate.addEventListener('change', () => setState({ eventDate: eventDate.value }));
    add.addEventListener('click', () => {
      setState({ bag: { gown: gown.id, size } });
      navigate(paths.bag);
    });
    startGallery(main, gown);
    track('gown', gown.id);
    sync();
  }

  return {
    title: gown.name,
    content: html`
      <section class="split">
        ${gownPhoto(gown, { gallery: true })}
        <div class="details">
          <a class="link back" href="${paths.gowns}">Back to gowns</a>
          <div class="intro"><div class="name-row"><h1>${gown.name}</h1>${saveButton(gown)}</div><p class="price"></p></div>
          ${gown.note && html`<p>Why I chose it: ${gown.note}</p>`}
          ${buyOrRent(state.mode)}
          <div class="field expand" data-rent>
            <label>Event date<input type="date" name="eventDate" min="${localDate()}" value="${state.eventDate}"></label>
            <button class="link" data-dialog="rental-terms">View rental terms</button>
          </div>
          <div class="field">
            <div class="row"><span>Size</span><button class="link" data-dialog="size-guide">Size guide</button></div>
            ${choices({ name: 'size', label: 'Size', options: sizes, value: size })}
            <p class="small">Between sizes, or need one that is not listed? Ask us, and we will confirm your fit in person.</p>
          </div>
          <div class="actions">
            <button class="button button-green button-wide" data-add></button>
            ${store.whatsapp && html`<a class="button button-line button-wide" href="${whatsappLink(gown)}" target="_blank" rel="noopener">Ask about other sizes on WhatsApp</a>`}
          </div>
          <details><summary>Fabric, care and returns</summary><p>Ask us about this gown’s fabric, care and returns at your fitting.</p></details>
          <div class="block">
            <h2>Complete the look</h2>
            <div class="extras">${accessories.map((item) => html`
              <figure><img src="${item.image}" alt="${item.alt}"><figcaption>${item.name}</figcaption></figure>`)}</div>
          </div>
        </div>
      </section>`,
    mount,
  };
}
