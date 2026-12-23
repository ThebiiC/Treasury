import { startDialogs } from './components/dialog.js';
import { startHeader, updateHeader } from './components/header.js';
import { playHeaderName, startFooterName } from './components/name.js';
import { trackPage } from './lib/activity.js';
import { startSaving } from './components/save-button.js';
import { startRouter } from './lib/router.js';
import { bagPage } from './pages/bag.js';
import { bookedPage } from './pages/booked.js';
import { fittingPage } from './pages/fitting.js';
import { gownPage } from './pages/gown.js';
import { gownsPage } from './pages/gowns.js';
import { homePage } from './pages/home.js';
import { notFoundPage } from './pages/not-found.js';
import { ownerPage } from './pages/owner.js';

/** Each page returns { title, content, mount }. mount adds behaviour once the content is on screen. */
const pages = {
  home: homePage,
  gowns: gownsPage,
  gown: gownPage,
  bag: bagPage,
  fitting: fittingPage,
  booked: bookedPage,
  owner: ownerPage,
};

const main = document.getElementById('main');

function render({ url, route, scrollTo, first = false }) {
  const createPage = pages[route?.page] ?? notFoundPage;
  const page = createPage({ id: route?.id, query: url.searchParams });
  document.title = `${page.title} | Treasury`;
  // A new wrapper for each page drops the previous page's event listeners with it.
  const view = document.createElement('div');
  view.innerHTML = page.content;
  main.replaceChildren(view);
  page.mount?.(view);
  updateHeader(route?.page);
  playHeaderName();
  if (route && route.page !== 'owner') trackPage(route.page);
  window.scrollTo(0, scrollTo);
  if (!first) main.focus({ preventScroll: true });
}

document.querySelector('.skip').addEventListener('click', (event) => {
  event.preventDefault();
  main.focus();
});

startDialogs();
startSaving();
startRouter(render);
startHeader();
startFooterName();
