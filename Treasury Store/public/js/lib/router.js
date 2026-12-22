import { matchRoute, paths } from '../shared/routes.js';
import { transition } from './motion.js';

const scrollPositions = new Map();
let currentKey = null;
let render = () => {};

function remember() {
  if (currentKey) scrollPositions.set(currentKey, window.scrollY);
}

function show(options) {
  render({ url: new URL(location.href), route: matchRoute(location.pathname), ...options });
}

/** Opens an address inside the store. With replace, Back skips the page being left. */
export function navigate(address, { replace = false } = {}) {
  remember();
  currentKey = crypto.randomUUID?.() ?? String(Math.random());
  history[replace ? 'replaceState' : 'pushState']({ key: currentKey }, '', address);
  transition(() => show({ scrollTo: 0 }));
}

function onClick(event) {
  const link = event.target.closest('a[href^="/"]');
  if (!link || link.target || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigate(link.getAttribute('href'));
}

/** Back and Forward return to the same place on the page. */
function onPopState(event) {
  remember();
  upgradeOldAddress();
  currentKey = event.state?.key ?? null;
  transition(() => show({ scrollTo: scrollPositions.get(currentKey) ?? 0 }));
}

/** Keeps links from the first version of the store working, such as "/#/gown/black-feather". */
function upgradeOldAddress() {
  const [, page, id, query] = location.hash.match(/^#\/([a-z]*)(?:\/([a-z0-9-]+))?(\?.*)?$/) ?? [];
  if (page === undefined) return;
  const path = { shop: paths.gowns, gown: paths.gown(id), bag: paths.bag, fitting: paths.fitting, owner: paths.owner }[page] ?? paths.home;
  history.replaceState(history.state, '', path + (query ?? ''));
}

export function startRouter(renderPage) {
  render = renderPage;
  history.scrollRestoration = 'manual';
  upgradeOldAddress();
  currentKey = history.state?.key ?? 'start';
  history.replaceState({ key: currentKey }, '');
  document.addEventListener('click', onClick);
  window.addEventListener('popstate', onPopState);
  show({ scrollTo: 0, first: true });
}
