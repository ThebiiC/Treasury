import { createBooking, fetchSlots } from '../lib/api.js';
import { html } from '../lib/html.js';
import { navigate } from '../lib/router.js';
import { setState } from '../lib/state.js';
import { paths } from '../shared/routes.js';
import { formatSlot } from '../shared/slots.js';
import { choices, onChoose } from './controls.js';

/** The fields every booking needs: a time and how to reach the customer. */
export function bookingFields() {
  return html`
    <div class="field">
      <span>Time</span>
      <div class="slots" data-slots aria-live="polite"><p class="small">Finding open times</p></div>
    </div>
    <label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"></label>
    <label>WhatsApp number<input name="phone" type="tel" required maxlength="24" autocomplete="tel" placeholder="Your number"></label>`;
}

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

  function showError(message) {
    error.textContent = message;
    error.hidden = !message;
  }

  async function loadSlots() {
    slot = null;
    try {
      const slots = await fetchSlots();
      if (!slots.length) {
        slotArea.innerHTML = html`<p>Every online time is booked for now. Visit us at The Marc and we will help you find one.</p>`;
        return;
      }
      slotArea.innerHTML = choices({ name: 'slot', label: 'Fitting time', options: slots.map((id) => [id, formatSlot(id)]) });
      onChoose(form, 'slot', (value) => {
        slot = value;
        showError('');
      });
    } catch (problem) {
      slotArea.innerHTML = html`<p>${problem.message}</p><button type="button" class="link" data-retry>Try again</button>`;
      slotArea.querySelector('[data-retry]').addEventListener('click', loadSlots);
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!slot) {
      showError('Choose a fitting time.');
      return;
    }
    showError('');
    submit.disabled = true;
    try {
      const { email, phone } = form.elements;
      const booking = await createBooking({ slot, email: email.value, phone: phone.value, ...getDetails() });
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
