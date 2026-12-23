import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { fittingCalendar } from '../public/js/lib/calendar.js';
import { clientReviews } from '../public/js/components/reviews.js';
import { rand } from '../public/js/lib/format.js';
import { html } from '../public/js/lib/html.js';
import { accessories, colours, gowns, occasions } from '../public/js/shared/catalogue.js';
import { matchRoute } from '../public/js/shared/routes.js';
import { formatMonth, formatSlot, localDate, monthDates, upcomingSlots } from '../public/js/shared/slots.js';

const fittingTimes = {
  times: { Thu: ['15:00'], Fri: ['11:00'] },
  weeksAhead: 2,
  closedDates: ['2026-12-25'],
};

test('fitting times skip closed dates and times that have passed', () => {
  const thursdayAfternoon = Date.parse('2026-12-24T13:00:00Z');
  assert.deepEqual(upcomingSlots(fittingTimes, thursdayAfternoon), ['2026-12-31T15:00', '2027-01-01T11:00']);
  assert.equal(upcomingSlots(fittingTimes, thursdayAfternoon - 1)[0], '2026-12-24T15:00');
});

test('dates follow South African time', () => {
  assert.equal(localDate(Date.parse('2026-12-24T22:30:00Z')), '2026-12-25');
  assert.equal(formatSlot('2027-01-07T15:00'), 'Thu 7 Jan, 15:00');
});

test('months start on the right weekday and have every date', () => {
  const january = monthDates('2027-01');
  assert.equal(january.blanks, 4);
  assert.equal(january.days.length, 31);
  assert.equal(january.days[6], '2027-01-07');
  assert.equal(monthDates('2028-02').days.length, 29);
  assert.equal(formatMonth('2027-01'), 'January 2027');
});

test('client reviews stay hidden until there are some', () => {
  assert.equal(clientReviews([]), false);
  assert.match(String(clientReviews([{ quote: 'A & B', name: 'Test' }])), /A &amp; B.*Test</);
});

test('calendar entries use the right moment and escape text', () => {
  const calendar = fittingCalendar({ reference: 'TR-ABC234', slot: '2027-01-07T15:00' }, 'Gown, size 10', 0);
  assert.match(calendar, /DTSTART:20270107T130000Z\r\nDTEND:20270107T140000Z/);
  assert.match(calendar, /DESCRIPTION:Gown\\, size 10/);
});

test('markup escapes values but keeps nested markup', () => {
  assert.equal(String(html`<p title="${'"'}">${'<b>'}${html`<i>${1}</i>`}${[html`a`, '&']}${null}${false}</p>`), '<p title="&quot;">&lt;b&gt;<i>1</i>a&amp;</p>');
});

test('prices group thousands', () => {
  assert.equal(rand(950), 'R950');
  assert.equal(rand(12500), 'R12\u00a0500');
});

test('every gown is complete and its photo exists', () => {
  assert.equal(new Set(gowns.map(({ id }) => id)).size, gowns.length);
  for (const gown of gowns) {
    assert.deepEqual(matchRoute(`/gowns/${gown.id}`), { page: 'gown', id: gown.id });
    assert.ok(gown.occasions.length && gown.occasions.every((occasion) => occasions.includes(occasion)), gown.id);
    assert.ok(Object.hasOwn(colours, gown.colour), gown.id);
    assert.ok(gown.photos.length, gown.id);
    for (const { ratio } of gown.photos) assert.match(ratio, /^\d+\/\d+$/);
  }
  const images = [...gowns.flatMap(({ photos }) => photos.map(({ src }) => src)), ...accessories.map(({ image }) => image)];
  for (const image of images) assert.ok(existsSync(new URL(`../public${image}`, import.meta.url)), image);
});
