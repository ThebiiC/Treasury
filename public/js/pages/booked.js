import { downloadCalendar, fittingCalendar } from '../lib/calendar.js';
import { html } from '../lib/html.js';
import { state } from '../lib/state.js';
import { findGown } from '../shared/catalogue.js';
import { paths } from '../shared/routes.js';
import { formatDate, formatSlot } from '../shared/slots.js';
import { store } from '../shared/store.js';

const noBooking = () => ({
  title: 'Your fitting',
  content: html`
    <section class="message">
      <h1>Your fitting</h1>
      <p>There is no recent booking in this browser tab. Choose a time and we will see you at The Marc.</p>
      <a class="button button-green" href="${paths.fitting}">Book a fitting</a>
    </section>`,
});

export function bookedPage() {
  const { booking } = state;
  if (!booking) return noBooking();
  const gown = findGown(booking.gown);
  const purpose = booking.reason === 'rent' ? 'Rental fitting' : 'Try on to buy';
  const details = [
    ['Time', formatSlot(booking.slot)],
    ['Place', store.address],
    ['Fitting', purpose],
    gown && ['Gown', `${gown.name}, size ${booking.size}`],
    booking.eventDate && ['Event date', formatDate(booking.eventDate)],
    ['Reference', booking.reference],
  ].filter(Boolean);

  function mount(main) {
    main.querySelector('[data-calendar]').addEventListener('click', () => {
      const description = [purpose, gown && `${gown.name}, size ${booking.size}`, `Reference ${booking.reference}`].filter(Boolean).join('. ');
      downloadCalendar(fittingCalendar(booking, description));
    });
  }

  return {
    title: 'Fitting booked',
    content: html`
      <section class="message">
        <svg class="tick" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg>
        <h1>Fitting booked</h1>
        <p>We look forward to seeing you. ${booking.emailed && 'We have emailed these details to you. '}Keep your reference in case you need to contact us.</p>
        <dl class="summary">${details.map(([term, value]) => html`<div><dt>${term}</dt><dd>${value}</dd></div>`)}</dl>
        <div class="actions-row">
          <button class="button button-green" data-calendar>Add to calendar</button>
          <a class="button button-line" href="${paths.home}">Back to the store</a>
        </div>
      </section>`,
    mount,
  };
}
