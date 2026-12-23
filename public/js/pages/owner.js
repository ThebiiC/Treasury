import { analytics, startAnalytics } from '../components/analytics.js';
import { fetchOwnerSummary } from '../lib/api.js';
import { monthCalendar, startMonthCalendar } from '../components/month-calendar.js';
import { html } from '../lib/html.js';
import { transition } from '../lib/motion.js';
import { findGown } from '../shared/catalogue.js';
import { formatDate, formatSlot, localDate } from '../shared/slots.js';
import { store } from '../shared/store.js';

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

/** Opens WhatsApp with a confirmation already written. South African numbers may start with 0. */
function whatsappConfirmation({ name, phone, slot, reference }) {
  const text = `Hello${name ? ` ${name}` : ''}, this is ${store.name}. Your fitting is booked for ${formatSlot(slot)} at ${store.address}. Your reference is ${reference}. We look forward to seeing you.`;
  return `https://wa.me/${phone.replace(/^\+/, '').replace(/^0/, '27')}?text=${encodeURIComponent(text)}`;
}

const fittings = (upcoming) => (upcoming.length
  ? html`<ul class="fittings">${upcoming.map((booking) => html`
      <li>
        <h3>${formatSlot(booking.slot)}</h3>
        <p>${booking.name && html`${booking.name}<br>`}${describe(booking)}<br><span class="small">${booking.reference}</span></p>
        <p><a href="mailto:${booking.email}">${booking.email}</a><br><a href="tel:${booking.phone}">${booking.phone}</a></p>
        <a class="button button-line button-small" href="${whatsappConfirmation(booking)}" target="_blank" rel="noopener">Confirm on WhatsApp</a>
      </li>`)}</ul>`
  : html`<p>No fittings are booked yet. New bookings appear here.</p>`);

const diary = (upcoming) => html`
  <h2>Upcoming fittings</h2>
  <div class="diary" data-diary>
    ${upcoming.length > 0 && monthCalendar('Fittings by date')}
    <div data-fittings aria-live="polite">${fittings(upcoming)}</div>
  </div>`;

/** Choosing a date in the calendar shows only that day's fittings. */
function startDiary(root, upcoming) {
  if (!upcoming.length) return;
  const area = root.querySelector('[data-fittings]');
  const onDate = (date) => upcoming.filter(({ slot }) => slot.startsWith(date));
  const calendar = startMonthCalendar(root.querySelector('[data-diary]'), {
    first: localDate(),
    last: upcoming.at(-1).slot.slice(0, 10),
    describe(date) {
      const count = onDate(date).length;
      return count ? { count, note: `${count} fitting${count === 1 ? '' : 's'}` } : null;
    },
    onPick(date) {
      area.innerHTML = html`<button type="button" class="link" data-all>Show all fittings</button>${fittings(onDate(date))}`;
    },
  });
  area.addEventListener('click', (event) => {
    if (!event.target.closest('[data-all]')) return;
    calendar.select(null);
    area.innerHTML = fittings(upcoming);
  });
}

const dashboard = ({ today, upcoming, ...summary }) => html`
  <section class="page owner">
    <h1 tabindex="-1">Today</h1>
    <dl class="summary summary-large">
      <div><dt>Visitors</dt><dd>${today.visitors}</dd></div>
      <div><dt>Fittings booked</dt><dd>${today.fittings}</dd></div>
      <div><dt>To buy</dt><dd>${today.buying}</dd></div>
      <div><dt>To rent</dt><dd>${today.renting}</dd></div>
    </dl>
    ${diary(upcoming)}
    ${analytics(summary)}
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
          startDiary(main, summary.upcoming);
          startAnalytics(main, summary);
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
