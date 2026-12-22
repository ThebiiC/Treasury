import { sendActivity } from './api.js';

const CONSENT_KEY = 'treasury-activity';
const VISIT_KEY = 'treasury-visit';

/** 'accepted', 'declined', or null when the visitor has not chosen yet. */
export function getConsent() {
  try {
    return localStorage.getItem(CONSENT_KEY);
  } catch {
    return null;
  }
}

export function setConsent(choice) {
  try {
    localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    // Storage is blocked: ask again on the next visit.
  }
  trackVisit();
}

/** Counts something, only with permission. A failed count never disturbs the visitor. */
export function track(type, value) {
  if (getConsent() === 'accepted') sendActivity({ type, value }).catch(() => {});
}

/** Counts one visit for each browser session. */
export function trackVisit() {
  if (getConsent() !== 'accepted' || sessionStorage.getItem(VISIT_KEY)) return;
  sessionStorage.setItem(VISIT_KEY, '1');
  track('visit');
}
