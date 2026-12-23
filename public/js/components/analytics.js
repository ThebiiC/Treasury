import { html } from '../lib/html.js';
import { findGown } from '../shared/catalogue.js';
import { formatDate } from '../shared/slots.js';
import { onChoose, toggle } from './controls.js';

const shopNames = { treasury: 'Treasury', rentals: 'Treasury Rentals' };
const pageNames = {
  home: 'Home',
  gowns: 'Gowns list',
  gown: 'Gown pages',
  bag: 'Bag',
  fitting: 'Book a fitting',
  booked: 'Booking confirmation',
};

/** 48200 becomes "48 200". */
const number = (value) => String(value).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
const total = (items, key) => items.reduce((sum, item) => sum + item[key], 0);
const plural = (count, word) => `${number(count)} ${word}${count === 1 ? '' : 's'}`;

const ranking = (items) => (items.length
  ? html`<ul class="bars">${items.map(({ name, count }) => html`
      <li><span>${name}</span><b>${number(count)}</b><i style="width:${(count / items[0].count) * 100}%"></i></li>`)}</ul>`
  : html`<p>Nothing counted yet.</p>`);

const namedPages = (items) => items.map(({ name, count }) => ({ name: pageNames[name], count }));

function visitsChart(visits) {
  const most = Math.max(...visits.map(({ count }) => count));
  const sum = total(visits, 'count');
  if (!sum) return html`<p>No visits counted yet. They appear here as people open the store.</p>`;
  return html`
    <p class="chart-reading" data-reading>${plural(sum, 'visit')} in the last 30 days</p>
    <div class="chart" role="img" aria-label="Visits on each of the last 30 days. The busiest day had ${plural(most, 'visit')}.">
      <span class="chart-top">${number(most)}</span>
      <div class="columns" data-columns>${visits.map(({ date, count }) => html`
        <div data-reading-text="${formatDate(date)}: ${plural(count, 'visit')}"><i style="height:${(count / most) * 100}%"></i></div>`)}</div>
      <div class="chart-dates"><span>${formatDate(visits[0].date)}</span><span>Today</span></div>
    </div>
    <details><summary>See the numbers as a table</summary>
      <table>
        <thead><tr><th scope="col">Day</th><th scope="col">Visits</th></tr></thead>
        <tbody>${[...visits].reverse().map(({ date, count }) => html`<tr><td>${formatDate(date)}</td><td>${number(count)}</td></tr>`)}</tbody>
      </table>
    </details>`;
}

const website = (name, report) => html`
  <h2>${name} website</h2>
  <p class="small">${plural(report.pageViews, 'page view')} in the last 30 days</p>
  <div class="insight">
    <div><h3>Where visits start</h3>${ranking(namedPages(report.landings))}</div>
    <div><h3>Most opened pages</h3>${ranking(namedPages(report.pages))}</div>
    <div><h3>Most viewed gowns</h3>${ranking(report.gowns)}</div>
    <div><h3>Most used filters</h3>${ranking(report.filters)}</div>
  </div>`;

const instagram = (name, posts, sample) => html`
  <h2>${name} on Instagram</h2>
  ${sample && html`<p class="sample"><strong>Sample numbers.</strong> Instagram is not connected yet, so these are not real results.</p>`}
  <dl class="summary summary-large">
    <div><dt>Views on these photos</dt><dd>${number(total(posts, 'views'))}</dd></div>
    <div><dt>Likes on these photos</dt><dd>${number(total(posts, 'likes'))}</dd></div>
    <div><dt>Likes per 100 views</dt><dd>${((total(posts, 'likes') / total(posts, 'views')) * 100).toFixed(1)}</dd></div>
  </dl>
  <h3>Most viewed photos</h3>
  <ol class="posts">${posts.map(({ gown: id, views, likes }) => {
    const gown = findGown(id);
    return html`<li>
      <img src="${gown.photos[0].src}" alt="" loading="lazy">
      <div><span>${gown.name}</span><i style="width:${(views / posts[0].views) * 100}%"></i></div>
      <p><b>${number(views)}</b> views</p>
      <p><b>${number(likes)}</b> likes</p>
    </li>`;
  })}</ol>`;

const shopView = (shop, { shops, instagram: { accounts, sample } }) =>
  html`${website(shopNames[shop], shops[shop])}${instagram(shopNames[shop], accounts[shop], sample)}`;

/** Website and Instagram figures, with a switch between the two sides of the business. */
export const analytics = (summary) => html`
  <section class="analytics">
    <h2>Website visits</h2>
    ${visitsChart(summary.visits)}
    ${toggle({ name: 'shop', label: 'Show figures for', options: Object.entries(shopNames), value: 'treasury' })}
    <div data-shop aria-live="polite">${shopView('treasury', summary)}</div>
    <p class="small">Treasury Rentals counts pages opened with Rent chosen, and Treasury counts everything else. All website figures are anonymous totals for the last 30 days, and leave out visitors whose browser asks not to be tracked.</p>
  </section>`;

export function startAnalytics(root, summary) {
  onChoose(root, 'shop', (shop) => {
    root.querySelector('[data-shop]').innerHTML = shopView(shop, summary);
  });

  const reading = root.querySelector('[data-reading]');
  const columns = root.querySelector('[data-columns]');
  if (!columns) return;
  const resting = reading.textContent;
  columns.addEventListener('pointerover', (event) => {
    reading.textContent = event.target.closest('[data-reading-text]')?.dataset.readingText ?? resting;
  });
  columns.addEventListener('pointerleave', () => {
    reading.textContent = resting;
  });
}
