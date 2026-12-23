import { colours, findGown, occasions } from '../public/js/shared/catalogue.js';
import { localDate, slotStart } from '../public/js/shared/slots.js';
import { instagramReport } from './instagram.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const KEEP_DAYS = 30;
const SHOPS = ['treasury', 'rentals'];
const PAGES = ['home', 'gowns', 'gown', 'bag', 'fitting', 'booked'];

/** What may be counted, and where each count is kept. A visit is counted by the page it starts on. */
const kinds = {
  visit: { list: 'landings', accepts: (value) => PAGES.includes(value) },
  page: { list: 'pages', accepts: (value) => PAGES.includes(value) },
  gown: { list: 'gowns', accepts: (value) => Boolean(findGown(value)) },
  filter: { list: 'filters', accepts: (value) => occasions.includes(value) || Object.hasOwn(colours, value) },
};

export function isActivity(event) {
  return Boolean(event) && Object.hasOwn(kinds, event.type) && kinds[event.type].accepts(event.value) && SHOPS.includes(event.shop);
}

/** Adds one to a daily count. No personal details are kept. */
export function countActivity(data, { type, value, shop }, now) {
  const oldest = localDate(now - KEEP_DAYS * DAY_MS);
  for (const date of Object.keys(data.activity)) if (date < oldest) delete data.activity[date];

  const day = (data.activity[localDate(now)] ??= { visits: 0 });
  if (type === 'visit') day.visits += 1;
  const list = ((day[shop] ??= {})[kinds[type].list] ??= {});
  list[value] = (list[value] ?? 0) + 1;
}

function ranked(days, shop, list) {
  const totals = {};
  for (const day of days) {
    for (const [name, count] of Object.entries(day[shop]?.[list] ?? {})) totals[name] = (totals[name] ?? 0) + count;
  }
  return Object.entries(totals).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

function shopReport(days, shop) {
  const pages = ranked(days, shop, 'pages');
  return {
    pageViews: pages.reduce((total, { count }) => total + count, 0),
    pages,
    landings: ranked(days, shop, 'landings'),
    gowns: ranked(days, shop, 'gowns').slice(0, 5).map(({ name, count }) => ({ name: findGown(name)?.name ?? name, count })),
    filters: ranked(days, shop, 'filters').slice(0, 5),
  };
}

/** Everything the owner view shows. */
export function ownerSummary({ bookings, activity }, now) {
  const today = localDate(now);
  const bookedToday = bookings.filter((booking) => localDate(Date.parse(booking.createdAt)) === today);
  const dates = Array.from({ length: KEEP_DAYS }, (_, index) => localDate(now - (KEEP_DAYS - 1 - index) * DAY_MS));
  const days = dates.map((date) => activity[date]).filter(Boolean);
  return {
    today: {
      visitors: activity[today]?.visits ?? 0,
      fittings: bookedToday.length,
      buying: bookedToday.filter((booking) => booking.reason === 'buy').length,
      renting: bookedToday.filter((booking) => booking.reason === 'rent').length,
    },
    upcoming: bookings.filter((booking) => slotStart(booking.slot) > now).sort((a, b) => a.slot.localeCompare(b.slot)),
    visits: dates.map((date) => ({ date, count: activity[date]?.visits ?? 0 })),
    shops: Object.fromEntries(SHOPS.map((shop) => [shop, shopReport(days, shop)])),
    instagram: instagramReport(),
  };
}
