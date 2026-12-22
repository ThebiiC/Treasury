import { store } from '../shared/store.js';
import { slotStart } from '../shared/slots.js';

const stamp = (time) => new Date(time).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escapeText = (value) => value.replace(/[\\;,]/g, '\\$&');

/** Builds an iCalendar file for a fitting. */
export function fittingCalendar({ reference, slot }, description, now = Date.now()) {
  const start = slotStart(slot);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Treasury//Fitting//EN',
    'BEGIN:VEVENT',
    `UID:${reference}@treasury`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(start + store.fitting.minutes * 60_000)}`,
    'SUMMARY:Treasury fitting',
    `DESCRIPTION:${escapeText(description)}`,
    `LOCATION:${escapeText(store.address)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadCalendar(content) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type: 'text/calendar' }));
  link.download = 'treasury-fitting.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
