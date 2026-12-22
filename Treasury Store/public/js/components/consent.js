import { getConsent, setConsent, trackVisit } from '../lib/activity.js';

/** Asks once whether visits may be counted, and remembers the answer on this device. */
export function startConsent() {
  const bar = document.getElementById('consent');
  bar.hidden = getConsent() !== null;
  bar.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-consent]')?.dataset.consent;
    if (!choice) return;
    bar.hidden = true;
    setConsent(choice);
  });
  trackVisit();
}
