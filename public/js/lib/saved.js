import { findGown } from '../shared/catalogue.js';

const KEY = 'treasury-saved';

/** The ids of the gowns saved on this device. Nothing is sent to the store. */
function load() {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY));
    return new Set(Array.isArray(ids) ? ids.filter(findGown) : []);
  } catch {
    return new Set();
  }
}

const saved = load();

export const isSaved = (id) => saved.has(id);
export const savedCount = () => saved.size;

/** Saves or removes a gown, and returns whether it is saved now. */
export function toggleSaved(id) {
  if (!saved.delete(id)) saved.add(id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...saved]));
  } catch {
    // Storage is blocked: the choice still works until the page is reloaded.
  }
  return saved.has(id);
}
