import { colours, findGown, occasions } from '../public/js/shared/catalogue.js';
import { localDate, slotStart } from '../public/js/shared/slots.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const KEEP_DAYS = 30;

const allowed = {
  visit: () => true,
  gown: (value) => Boolean(findGown(value)),
  filter: (value) => occasions.includes(value) || Object.hasOwn(colours, value),
};

export function isActivity(event) {
  return Boolean(event) && Object.hasOwn(allowed, event.type) && allowed[event.type](event.value);
}

/** Adds one to a daily count. No personal details are kept. */
export function countActivity(data, { type, value }, now) {
  const oldest = localDate(now - KEEP_DAYS * DAY_MS);
  for (const date of Object.keys(data.activity)) if (date < oldest) delete data.activity[date];

  const day = (data.activity[localDate(now)] ??= { visits: 0, gowns: {}, filters: {} });
  if (type === 'visit') day.visits += 1;
  if (type === 'gown') day.gowns[value] = (day.gowns[value] ?? 0) + 1;
  if (type === 'filter') day.filters[value] = (day.filters[value] ?? 0) + 1;
}

function ranked(days, key) {
  const totals = {};
  for (const day of days) {
    for (const [name, count] of Object.entries(day[key])) totals[name] = (totals[name] ?? 0) + count;
  }
  return Object.entries(totals).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 5);
}

/** Everything the owner view shows. */
export function ownerSummary({ bookings, activity }, now) {
  const today = localDate(now);
  const bookedToday = bookings.filter((booking) => localDate(Date.parse(booking.createdAt)) === today);
  const days = Object.values(activity);
  return {
    today: {
      visitors: activity[today]?.visits ?? 0,
      fittings: bookedToday.length,
      buying: bookedToday.filter((booking) => booking.reason === 'buy').length,
      renting: bookedToday.filter((booking) => booking.reason === 'rent').length,
    },
    upcoming: bookings.filter((booking) => slotStart(booking.slot) > now).sort((a, b) => a.slot.localeCompare(b.slot)),
    topGowns: ranked(days, 'gowns').map(({ name, count }) => ({ name: findGown(name)?.name ?? name, count })),
    topFilters: ranked(days, 'filters'),
  };
}
