/**
 * Fitting times. A slot id is its local start time, such as "2027-01-07T15:00".
 * South Africa keeps UTC+2 all year, so a fixed offset is safe.
 */
const OFFSET_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Today's date in South Africa, as YYYY-MM-DD. */
export function localDate(now = Date.now()) {
  return new Date(now + OFFSET_MS).toISOString().slice(0, 10);
}

/** The moment a slot starts, in milliseconds. */
export function slotStart(id) {
  return Date.parse(`${id}:00Z`) - OFFSET_MS;
}

/** "Thu 7 Jan" */
export function formatDate(date) {
  const day = new Date(`${date}T00:00:00Z`);
  return `${DAYS[day.getUTCDay()]} ${day.getUTCDate()} ${MONTHS[day.getUTCMonth()].slice(0, 3)}`;
}

/** "January 2027", from "2027-01" */
export function formatMonth(month) {
  return `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
}

/** The dates in a month, and how many days of its first week, from Monday, come before it. */
export function monthDates(month) {
  const [year, number] = month.split('-').map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return {
    blanks: (new Date(Date.UTC(year, number - 1, 1)).getUTCDay() + 6) % 7,
    days: Array.from({ length }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`),
  };
}

/** "Thu 7 Jan, 15:00" */
export function formatSlot(id) {
  const [date, time] = id.split('T');
  return `${formatDate(date)}, ${time}`;
}

/** Every bookable slot id from now on, soonest first. */
export function upcomingSlots({ times, weeksAhead, closedDates }, now = Date.now()) {
  const slots = [];
  for (let day = 0; day < weeksAhead * 7; day += 1) {
    const date = localDate(now + day * DAY_MS);
    if (closedDates.includes(date)) continue;
    const weekday = DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];
    for (const time of times[weekday] ?? []) slots.push(`${date}T${time}`);
  }
  return slots.filter((id) => slotStart(id) > now).sort();
}
