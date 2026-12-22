import { findGown } from '../shared/catalogue.js';

const KEY = 'treasury';
const EMPTY = { mode: 'buy', bag: null, eventDate: '', booking: null };

function load() {
  try {
    const saved = { ...EMPTY, ...JSON.parse(sessionStorage.getItem(KEY)) };
    if (saved.bag && !findGown(saved.bag.gown)) saved.bag = null;
    return saved;
  } catch {
    return { ...EMPTY };
  }
}

/** What the visitor has chosen. It lasts until the browser tab closes. */
export const state = load();

export function setState(changes) {
  Object.assign(state, changes);
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage is blocked: the choices still work until the page is reloaded.
  }
}
