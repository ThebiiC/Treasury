import { fetchOwnerSummary } from '../lib/api.js';
import { html } from '../lib/html.js';
import { transition } from '../lib/motion.js';
import { findGown } from '../shared/catalogue.js';
import { formatDate, formatSlot } from '../shared/slots.js';

const signIn = () => html`
  <section class="message">
    <h1>Owner view</h1>
    <form class="sign-in">
      <label>Password<input name="password" type="password" required autocomplete="current-password"></label>
      <p class="error" role="alert" data-error hidden></p>
      <button class="button button-green">Open owner view</button>
    </form>
  </section>`;

function describe(booking) {
  const gown = findGown(booking.gown);
  return [
    booking.reason === 'rent' ? 'Rental fitting' : 'Try on to buy',
    gown && `${gown.name}, size ${booking.size}`,
    booking.eventDate && `event ${formatDate(booking.eventDate)}`,
    booking.receive && (booking.receive === 'delivery' ? 'delivery' : 'collect'),
    booking.payment && (booking.payment === 'card' ? 'card' : 'instant EFT'),
  ].filter(Boolean).join(', ');
}

const fittings = (upcoming) => (upcoming.length
  ? html`<ul class="fittings">${upcoming.map((booking) => html`
      <li>
        <h3>${formatSlot(booking.slot)}</h3>
        <p>${describe(booking)}<br><span class="small">${booking.reference}</span></p>
        <p><a href="mailto:${booking.email}">${booking.email}</a><br><a href="tel:${booking.phone}">${booking.phone}</a></p>
      </li>`)}</ul>`
  : html`<p>No fittings are booked yet. New bookings appear here.</p>`);

const ranking = (items) => (items.length
  ? html`<ul class="bars">${items.map(({ name, count }) => html`
      <li><span>${name}</span><b>${count}</b><i style="width:${Math.round((count / items[0].count) * 100)}%"></i></li>`)}</ul>`
  : html`<p>Nothing counted yet.</p>`);

const dashboard = ({ today, upcoming, topGowns, topFilters }) => html`
  <section class="page owner">
    <h1 tabindex="-1">Today</h1>
    <dl class="summary summary-large">
      <div><dt>Visitors</dt><dd>${today.visitors}</dd></div>
      <div><dt>Fittings booked</dt><dd>${today.fittings}</dd></div>
      <div><dt>To buy</dt><dd>${today.buying}</dd></div>
      <div><dt>To rent</dt><dd>${today.renting}</dd></div>
    </dl>
    <h2>Upcoming fittings</h2>
    ${fittings(upcoming)}
    <div class="insight">
      <div><h2>Most viewed gowns</h2>${ranking(topGowns)}</div>
      <div><h2>Most used filters</h2>${ranking(topFilters)}</div>
    </div>
    <p class="small">Views and filters cover the last 30 days, and only visitors who agreed to be counted.</p>
  </section>`;

export function ownerPage() {
  function mount(main) {
    const form = main.querySelector('form');
    const error = main.querySelector('[data-error]');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      error.hidden = true;
      try {
        const summary = await fetchOwnerSummary(form.elements.password.value);
        if (!form.isConnected) return;
        transition(() => {
          main.innerHTML = dashboard(summary);
          main.querySelector('h1').focus();
        });
      } catch (problem) {
        error.textContent = problem.message;
        error.hidden = false;
      }
    });
  }

  return { title: 'Owner view', content: signIn(), mount };
}
