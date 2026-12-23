import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fitting, OWNER_PASSWORD, startStore } from './helpers.js';

test('store pages load, and unknown addresses answer 404', async (t) => {
  const { get } = await startStore(t);
  for (const path of ['/', '/gowns?mode=rent', '/gowns/crystal-collar', '/bag', '/book-a-fitting', '/owner']) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
  }
  for (const path of ['/nowhere', '/js/missing.js', '/api/missing', '/%']) assert.equal((await get(path)).status, 404, path);
});

test('files outside the public folder are never served', async (t) => {
  const { get } = await startStore(t);
  for (const path of ['/..%2fpackage.json', '/..%5cpackage.json', '/..%2fserver%2fapp.js', '/data/store.json', '/.env']) {
    const response = await get(path);
    assert.equal(response.status, 404, path);
    assert.doesNotMatch(await response.text(), /treasury-store|createApp/);
  }
});

test('the owner view needs the right password', async (t) => {
  const { post, summary } = await startStore(t);
  await post('/api/bookings', fitting());
  assert.equal((await summary('wrong')).status, 401);
  const response = await summary(OWNER_PASSWORD);
  assert.equal(response.status, 200);
  const { today, upcoming } = await response.json();
  assert.deepEqual(today, { visitors: 0, fittings: 1, buying: 1, renting: 0 });
  assert.equal(upcoming[0].email, 'customer@example.com');
});

test('the owner view stays closed until a password is set', async (t) => {
  const { summary } = await startStore(t, { ownerPassword: '' });
  assert.equal((await summary('')).status, 503);
});

test('password guessing is slowed down', async (t) => {
  const { summary } = await startStore(t);
  for (let attempt = 0; attempt < 30; attempt += 1) await summary('wrong');
  assert.equal((await summary(OWNER_PASSWORD)).status, 429);
});

test('only known activity is counted', async (t) => {
  const { post, summary } = await startStore(t);
  const events = [
    { type: 'visit', value: 'gowns', shop: 'rentals' },
    { type: 'page', value: 'gowns', shop: 'rentals' },
    { type: 'gown', value: 'crystal-collar', shop: 'treasury' },
    { type: 'filter', value: 'Gala', shop: 'treasury' },
  ];
  for (const event of events) assert.equal((await post('/api/activity', event)).status, 202);
  const unknown = [
    { type: 'gown', value: '__proto__', shop: 'treasury' },
    { type: 'constructor', shop: 'treasury' },
    { type: 'page', value: 'owner', shop: 'treasury' },
    { type: 'page', value: 'home', shop: '__proto__' },
    null,
  ];
  for (const event of unknown) assert.equal((await post('/api/activity', event)).status, 422);

  const { today, visits, shops, instagram } = await (await summary(OWNER_PASSWORD)).json();
  assert.equal(today.visitors, 1);
  assert.equal(visits.length, 30);
  assert.deepEqual(visits.at(-1), { date: '2027-01-05', count: 1 });
  assert.deepEqual(shops.rentals.landings, [{ name: 'gowns', count: 1 }]);
  assert.equal(shops.rentals.pageViews, 1);
  assert.equal(shops.treasury.pageViews, 0);
  assert.deepEqual(shops.treasury.gowns, [{ name: 'Crystal collar gown', count: 1 }]);
  assert.deepEqual(shops.treasury.filters, [{ name: 'Gala', count: 1 }]);
  assert.equal(instagram.sample, true);
});

test('requests must be small and sent as JSON', async (t) => {
  const { get, post } = await startStore(t);
  assert.equal((await get('/api/bookings', { method: 'POST', body: 'slot=1' })).status, 415);
  assert.equal((await post('/api/bookings', { email: 'x'.repeat(20_000) })).status, 413);
});

test('video is sent in parts, so it plays on iPhones', async (t) => {
  const { get } = await startStore(t);
  const part = (range) => get('/assets/salon.mp4', { headers: { Range: range } });
  const whole = await get('/assets/salon.mp4');
  const size = Number(whole.headers.get('content-length'));
  assert.equal(whole.status, 200);
  assert.equal((await whole.arrayBuffer()).byteLength, size);

  const first = await part('bytes=0-1');
  assert.equal(first.status, 206);
  assert.equal(first.headers.get('content-range'), `bytes 0-1/${size}`);
  assert.equal((await first.arrayBuffer()).byteLength, 2);

  const last = await part('bytes=-100');
  assert.equal(last.headers.get('content-range'), `bytes ${size - 100}-${size - 1}/${size}`);
  assert.equal((await part(`bytes=${size}-`)).status, 416);
});
