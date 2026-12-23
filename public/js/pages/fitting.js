import { bookingFields, startBookingForm, submitButton } from '../components/booking-form.js';
import { onChoose, toggle } from '../components/controls.js';
import { html } from '../lib/html.js';
import { state } from '../lib/state.js';
import { store } from '../shared/store.js';

export function fittingPage() {
  let reason = state.mode;

  function mount(main) {
    onChoose(main, 'reason', (value) => {
      reason = value;
    });
    startBookingForm(main.querySelector('form'), () => ({ reason }));
  }

  return {
    title: 'Book a fitting',
    content: html`
      <section class="split">
        <figure class="photo"><img src="/assets/lounge.jpg" alt="The lounge at The Marc"></figure>
        <form class="details">
          <div class="intro"><h1>Book a fitting</h1><p>${store.address}.<br>${store.hours.join(', ')}.</p></div>
          ${toggle({ name: 'reason', label: 'Reason for your fitting', options: [['buy', 'Try on to buy'], ['rent', 'Rental fitting']], value: reason })}
          ${bookingFields()}
          ${submitButton()}
        </form>
      </section>`,
    mount,
  };
}
