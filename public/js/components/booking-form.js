import { createBooking, fetchSlots } from '../lib/api.js';
import { html } from '../lib/html.js';
import { navigate } from '../lib/router.js';
import { setState } from '../lib/state.js';
import { paths } from '../shared/routes.js';
import { formatDate } from '../shared/slots.js';
import { onChoose } from './controls.js';
import { monthCalendar, startMonthCalendar } from './month-calendar.js';

/** The fields every booking needs: a date, a time and how to reach the customer. */
export function bookingFields() {
  return html`
    <div class="field">
      <span>Date and time</span>
      <div class="slots" data-slots><p class="small">Finding open times</p></div>
    </div>
    <label>Name<input name="name" required maxlength="80" autocomplete="name" placeholder="Your name"></label>
    <label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"></label>
    <label>WhatsApp number<input name="phone" type="tel" required maxlength="24" autocomplete="tel" placeholder="Your number"></label>`;
}

/** One day's times. Booked ones are crossed out and cannot be chosen. */
const dayTimes = (date, slots) => html`
  <p class="small">Times on ${formatDate(date)}</p>
  <div class="choices" role="group" aria-label="Fitting time" data-control="slot">${slots.map(({ id, isOpen }) => html`
    <button type="button" data-value="${id}" aria-pressed="false" ${!isOpen && html`disabled aria-label="${id.slice(11)}, booked"`}>${id.slice(11)}</button>`)}
  </div>`;

export function submitButton() {
  return html`
    <p class="error" role="alert" data-error hidden></p>
    <button class="button button-green button-wide" data-submit>Book a fitting</button>`;
}

/**
 * Loads the open times and sends the booking.
 * getDetails returns whatever the page adds to the shared fields.
 */
export function startBookingForm(form, getDetails) {
  const slotArea = form.querySelector('[data-slots]');
  const error = form.querySelector('[data-error]');
  const submit = form.querySelector('[data-submit]');
  let slot = null;
  let date = null;

  function showError(message) {
    error.textContent = message;
    error.hidden = !message;
  }

  function showDates(slots) {
    const onDate = (day) => slots.filter(({ id }) => id.startsWith(day));
    slotArea.innerHTML = html`${monthCalendar('Fitting date')}<div class="times" data-times aria-live="polite"></div>`;
    const times = slotArea.querySelector('[data-times]');

    function showTimes(day) {
      date = day;
      slot = null;
      times.innerHTML = dayTimes(day, onDate(day));
      onChoose(times, 'slot', (value) => {
        slot = value;
        showError('');
      });
    }

    const calendar = startMonthCalendar(slotArea, {
      first: slots[0].id.slice(0, 10),
      last: slots.at(-1).id.slice(0, 10),
      describe(day) {
        const all = onDate(day);
        const left = all.filter(({ isOpen }) => isOpen).length;
        if (!all.length) return null;
        return { full: !left, note: left ? `${left} of ${all.length} times open` : 'fully booked' };
      },
      onPick: showTimes,
    });
    // Start on the chosen date if there is one, or on the first date with an open time.
    const start = date && onDate(date).length ? date : slots.find(({ isOpen }) => isOpen).id.slice(0, 10);
    calendar.select(start);
    showTimes(start);
  }

  async function loadSlots() {
    slot = null;
    try {
      const { open, taken } = await fetchSlots();
      if (!open.length) {
        slotArea.innerHTML = html`<p>Every online time is booked for now. Visit us at The Marc and we will help you find one.</p>`;
        return;
      }
      showDates([...open.map((id) => ({ id, isOpen: true })), ...taken.map((id) => ({ id, isOpen: false }))]
        .sort((a, b) => a.id.localeCompare(b.id)));
    } catch (problem) {
      slotArea.innerHTML = html`<p>${problem.message}</p><button type="button" class="link" data-retry>Try again</button>`;
      slotArea.querySelector('[data-retry]').addEventListener('click', loadSlots);
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!slot) {
      showError('Choose a fitting date and time.');
      return;
    }
    showError('');
    submit.disabled = true;
    try {
      const { name, email, phone } = form.elements;
      const booking = await createBooking({ slot, name: name.value, email: email.value, phone: phone.value, ...getDetails() });
      setState({ booking, bag: null, eventDate: '' });
      if (form.isConnected) navigate(paths.booked, { replace: true });
    } catch (problem) {
      showError(problem.message);
      if (problem.fields?.slot) loadSlots();
    } finally {
      submit.disabled = false;
    }
  });

  loadSlots();
}
