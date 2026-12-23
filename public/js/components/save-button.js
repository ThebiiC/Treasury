import { html } from '../lib/html.js';
import { isSaved, savedCount, toggleSaved } from '../lib/saved.js';

export const saveButton = (gown) => html`
  <button type="button" class="save" data-save="${gown.id}" aria-pressed="${String(isSaved(gown.id))}" aria-label="Save ${gown.name}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15.2 4 9.2A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 20 9.2C20 15.2 12 20 12 20z"/></svg>
  </button>`;

/** The heart in the header fills in while any gown is saved. */
function updateSavedLink() {
  const link = document.getElementById('saved-link');
  const count = savedCount();
  link.classList.toggle('has-saved', count > 0);
  link.setAttribute('aria-label', count ? `Saved gowns, ${count}` : 'Saved gowns');
}

/** Makes every save button work, on whichever page it appears. */
export function startSaving() {
  updateSavedLink();
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-save]');
    if (!button) return;
    button.setAttribute('aria-pressed', toggleSaved(button.dataset.save));
    updateSavedLink();
  });
}
