import { sendActivity } from './api.js';
import { state } from './state.js';

const VISIT_KEY = 'treasury-visit';

/** Visitors who said no when the store used to ask, or whose browser asks sites not to track, are left out. */
function isLeftOut() {
  try {
    return navigator.globalPrivacyControl === true || localStorage.getItem('treasury-activity') === 'declined';
  } catch {
    return true;
  }
}

/**
 * Adds one to an anonymous daily total, as described in the privacy notice. Nothing about the
 * visitor is sent. A failed count never disturbs them.
 */
export function track(type, value) {
  if (isLeftOut()) return;
  sendActivity({ type, value, shop: state.mode === 'rent' ? 'rentals' : 'treasury' }).catch(() => {});
}

/** Counts an opened page. The first page of a browser session also counts as a visit. */
export function trackPage(page) {
  track('page', page);
  if (isLeftOut() || sessionStorage.getItem(VISIT_KEY)) return;
  sessionStorage.setItem(VISIT_KEY, '1');
  track('visit', page);
}
