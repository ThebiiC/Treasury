import { colours, findGown, occasions } from '../public/js/shared/catalogue.js';
import { localDate, slotStart } from '../public/js/shared/slots.js';
import { instagramReport } from './instagram.js';

const DAY_MS = 24 * 60 * 60 * 1000;
export const KEEP_DAYS = 30;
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

/** The daily counts an event adds one to, such as "rentals|gowns|red-velvet". No personal details are kept. */
export function activityNames({ type, value, shop }) {
  const name = `${shop}|${kinds[type].list}|${value}`;
  return type === 'visit' ? ['visits', name] : [name];
}

/** The dates the owner view covers, oldest first. */
export const summaryDates = (now) => Array.from({ length: KEEP_DAYS }, (_, index) => localDate(now - (KEEP_DAYS - 1 - index) * DAY_MS));

function ranked(days, shop, list) {
  const start = `${shop}|${list}|`;
  const totals = {};
  for (const day of days) {
    for (const [key, count] of Object.entries(day)) {
      if (!key.startsWith(start)) continue;
      const name = key.slice(start.length);
      totals[name] = (totals[name] ?? 0) + count;
    }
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

/** Everything the owner view shows. days holds the counts for each of the dates. */
export function ownerSummary({ bookings, dates, days }, now) {
  const today = localDate(now);
  const bookedToday = bookings.filter((booking) => localDate(Date.parse(booking.createdAt)) === today);
  return {
    today: {
      visitors: days.at(-1).visits ?? 0,
      fittings: bookedToday.length,
      buying: bookedToday.filter((booking) => booking.reason === 'buy').length,
      renting: bookedToday.filter((booking) => booking.reason === 'rent').length,
    },
    upcoming: bookings.filter((booking) => slotStart(booking.slot) > now).sort((a, b) => a.slot.localeCompare(b.slot)),
    visits: dates.map((date, index) => ({ date, count: days[index].visits ?? 0 })),
    shops: Object.fromEntries(SHOPS.map((shop) => [shop, shopReport(days, shop)])),
    instagram: instagramReport(),
  };
}
