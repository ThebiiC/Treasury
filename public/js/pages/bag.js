import { bookingFields, startBookingForm, submitButton } from '../components/booking-form.js';
import { buyOrRent, onChoose, toggle } from '../components/controls.js';
import { gownPhoto } from '../components/gown.js';
import { updateHeader } from '../components/header.js';
import { depositLabel, priceLabel } from '../lib/format.js';
import { html } from '../lib/html.js';
import { setState, state } from '../lib/state.js';
import { findGown } from '../shared/catalogue.js';
import { paths } from '../shared/routes.js';
import { localDate } from '../shared/slots.js';

const emptyBag = () => ({
  title: 'Your bag',
  content: html`
    <section class="message">
      <h1>Your bag</h1>
      <p>Your bag is empty. Choose a gown to begin.</p>
      <a class="button button-green" href="${paths.gowns}">Explore gowns</a>
    </section>`,
});

export function bagPage() {
  const gown = state.bag && findGown(state.bag.gown);
  if (!gown) return emptyBag();
  const { size } = state.bag;
  let receive = 'collect';
  let payment = 'eft';

  function mount(main) {
    const form = main.querySelector('form');
    const { eventDate } = form.elements;

    function sync() {
      const renting = state.mode === 'rent';
      main.querySelector('.price').textContent = priceLabel(gown, state.mode);
      main.querySelector('[data-buy]').hidden = renting;
      main.querySelector('[data-rent]').hidden = !renting;
      eventDate.required = renting;
      updateHeader('bag');
    }

    onChoose(main, 'mode', (mode) => {
      setState({ mode });
      sync();
    });
    onChoose(main, 'receive', (value) => {
      receive = value;
    });
    onChoose(main, 'payment', (value) => {
      payment = value;
    });
    eventDate.addEventListener('change', () => setState({ eventDate: eventDate.value }));
    main.querySelector('[data-remove]').addEventListener('click', () => setState({ bag: null }));
    startBookingForm(form, () => ({
      reason: state.mode,
      gown: gown.id,
      size,
      payment,
      ...(state.mode === 'rent' ? { eventDate: eventDate.value } : { receive }),
    }));
    sync();
  }

  return {
    title: 'Your bag',
    content: html`
      <section class="split">
        ${gownPhoto(gown)}
        <form class="details">
          <a class="link back" href="${paths.gown(gown.id)}">Back to the gown</a>
          <div class="intro">
            <h1>Your bag</h1>
            <p>${gown.name}, size ${size}</p>
            <p class="price"></p>
            <a class="link" href="${paths.gowns}" data-remove>Remove from bag</a>
          </div>
          ${buyOrRent(state.mode)}
          <div class="field expand" data-buy>
            <span>Get it by</span>
            ${toggle({ name: 'receive', label: 'Get it by', options: [['collect', 'Collect'], ['delivery', 'Delivery']], value: receive })}
          </div>
          <div class="field expand" data-rent>
            <label>Event date<input type="date" name="eventDate" min="${localDate()}" value="${state.eventDate}"></label>
            <p class="small">${depositLabel()} Terms are confirmed before you pay.</p>
          </div>
          <div class="block"><h2>Book a fitting at The Marc</h2>${bookingFields()}</div>
          <div class="block">
            <h2>How you would like to pay</h2>
            ${toggle({ name: 'payment', label: 'How you would like to pay', options: [['eft', 'Instant EFT'], ['card', 'Card']], value: payment })}
            <p class="small">No payment is taken online. We confirm the price with you before you pay.</p>
            ${submitButton()}
          </div>
        </form>
      </section>`,
    mount,
  };
}
