import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FileStorage } from '../server/file-storage.js';
import { fitting, startStore } from './helpers.js';

test('a fitting is saved, survives a restart and closes its time', async (t) => {
  const { file, get, post } = await startStore(t);
  const response = await post('/api/bookings', fitting({ surprise: 'ignored' }));
  assert.equal(response.status, 201);
  const { booking } = await response.json();
  assert.match(booking.reference, /^TR-[A-Z2-9]{6}$/);
  assert.equal(booking.email, undefined);

  const [saved] = await new FileStorage(file).bookings();
  assert.equal(saved.reference, booking.reference);
  assert.equal(saved.name, 'Thandi Example');
  assert.equal(saved.email, 'customer@example.com');
  assert.equal(saved.phone, '+27820000000');
  assert.equal(saved.surprise, undefined);

  const { open, taken } = await (await get('/api/slots')).json();
  assert.ok(open.length > 0);
  assert.ok(!open.includes(booking.slot));
  assert.deepEqual(taken, [booking.slot]);
});

test('two people cannot book the same time', async (t) => {
  const { post, storage } = await startStore(t);
  const responses = await Promise.all([post('/api/bookings', fitting()), post('/api/bookings', fitting({ email: 'other@example.com' }))]);
  assert.deepEqual(responses.map(({ status }) => status).sort(), [201, 409]);
  assert.equal((await storage.bookings()).length, 1);
});

test('a rental needs an event on or after the fitting', async (t) => {
  const { post } = await startStore(t);
  const rental = { reason: 'rent', gown: 'crystal-collar', size: 12, payment: 'card' };
  for (const eventDate of [undefined, 'soon', '2026-12-01', '2027-01-06']) {
    const response = await post('/api/bookings', fitting({ ...rental, eventDate }));
    assert.equal(response.status, 422, `event date ${eventDate}`);
    assert.ok((await response.json()).fields.eventDate);
  }
  const response = await post('/api/bookings', fitting({ ...rental, eventDate: '2027-01-07' }));
  assert.equal(response.status, 201);
});

test('incomplete or unknown details are refused', async (t) => {
  const { post, storage } = await startStore(t);
  const gown = { gown: 'crystal-collar', size: 10, payment: 'eft', receive: 'collect' };
  const cases = [
    ['name', { name: ' ' }],
    ['name', { name: 'Visit prize.example' }],
    ['name', { name: 'Thandi\nhttp://example.com' }],
    ['email', { email: 'nobody' }],
    ['phone', { phone: '123' }],
    ['reason', { reason: 'borrow' }],
    ['gown', { ...gown, gown: 'missing' }],
    ['size', { ...gown, size: 99 }],
    ['payment', { ...gown, payment: 'cash' }],
    ['receive', { ...gown, receive: undefined }],
  ];
  for (const [field, changes] of cases) {
    const response = await post('/api/bookings', fitting(changes));
    assert.equal(response.status, 422, field);
    assert.deepEqual(Object.keys((await response.json()).fields), [field]);
  }
  assert.equal((await post('/api/bookings', null)).status, 409);
  assert.equal((await storage.bookings()).length, 0);
});
