import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { matchRoute } from '../public/js/shared/routes.js';
import { RedisStorage } from '../server/redis-storage.js';
import { SECURITY_HEADERS } from '../server/security-headers.js';
import { createVercelHandler } from '../server/vercel.js';
import { fitting, OWNER_PASSWORD, startStore } from './helpers.js';

const TOKEN = 'practice-token';
const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));

async function listen(t, handler) {
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${server.address().port}`;
}

/** A practice database that understands the commands the store uses. */
async function startDatabase(t) {
  const keys = new Map();
  const hash = (key) => keys.get(key) ?? keys.set(key, new Map()).get(key);
  const commands = {
    HVALS: (key) => [...hash(key).values()],
    HKEYS: (key) => [...hash(key).keys()],
    HSETNX: (key, name, value) => (hash(key).has(name) ? 0 : (hash(key).set(name, value), 1)),
    HINCRBY: (key, name, by) => hash(key).set(name, Number(hash(key).get(name) ?? 0) + by).get(name),
    HGETALL: (key) => [...hash(key)].flatMap(([name, value]) => [name, String(value)]),
    EXPIRE: () => 1,
    SET: (key, value) => (keys.has(key) ? null : (keys.set(key, value), 'OK')),
    INCR: (key) => keys.set(key, Number(keys.get(key)) + 1).get(key),
  };
  const url = await listen(t, async (request, response) => {
    if (request.headers.authorization !== `Bearer ${TOKEN}`) return response.writeHead(401).end('{}');
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const answers = JSON.parse(Buffer.concat(chunks)).map(([name, ...rest]) => ({ result: commands[name](...rest) }));
    return response.end(JSON.stringify(answers));
  });
  return { url, keys };
}

test('the online database keeps bookings, counts and the owner view', async (t) => {
  const { url } = await startDatabase(t);
  const { post, get, summary } = await startStore(t, { createStorage: () => new RedisStorage({ url, token: TOKEN }) });
  const booked = await Promise.all([1, 2, 3].map((n) => post('/api/bookings', fitting({ email: `c${n}@example.com` }))));
  assert.deepEqual(booked.map(({ status }) => status).sort(), [201, 409, 409]);
  assert.deepEqual((await (await get('/api/slots')).json()).taken, ['2027-01-07T15:00']);

  await post('/api/activity', { type: 'visit', value: 'home', shop: 'rentals' });
  await post('/api/activity', { type: 'gown', value: 'red-velvet', shop: 'rentals' });
  const report = await (await summary(OWNER_PASSWORD)).json();
  assert.deepEqual(report.today, { visitors: 1, fittings: 1, buying: 1, renting: 0 });
  assert.equal(report.upcoming[0].name, 'Thandi Example');
  assert.deepEqual(report.shops.rentals.gowns, [{ name: 'Red velvet gown with gloves', count: 1 }]);
});

test('visitors on Vercel have their own limits, and their addresses are not stored', async (t) => {
  const { url, keys } = await startDatabase(t);
  const base = await listen(t, createVercelHandler({ KV_REST_API_URL: url, KV_REST_API_TOKEN: TOKEN, OWNER_PASSWORD: 'practice' }));
  const guess = (ip) => fetch(`${base}/api/owner/summary`, { headers: { 'x-real-ip': ip, Authorization: 'Bearer wrong' } });
  for (let attempt = 0; attempt < 30; attempt += 1) assert.equal((await guess('203.0.113.1')).status, 401);
  assert.equal((await guess('203.0.113.1')).status, 429);
  assert.equal((await guess('203.0.113.2')).status, 401);
  assert.ok(![...keys.keys()].some((key) => key.includes('203.0.113')));
});

test('without a database the store says booking is not open, and nothing crashes', async (t) => {
  t.mock.method(console, 'error', () => {});
  const base = await listen(t, createVercelHandler({}));
  const response = await fetch(`${base}/api/slots`);
  assert.equal(response.status, 503);
  assert.match((await response.json()).message, /not open yet/);
});

test('a broken database never shows its details to a visitor', async (t) => {
  t.mock.method(console, 'error', () => {});
  const { url } = await startDatabase(t);
  const base = await listen(t, createVercelHandler({ KV_REST_API_URL: url, KV_REST_API_TOKEN: 'wrong' }));
  const response = await fetch(`${base}/api/slots`);
  assert.equal(response.status, 500);
  assert.doesNotMatch(await response.text(), /401|database/i);
});

test('vercel.json matches the store', async () => {
  const everywhere = config.headers.find(({ source }) => source === '/(.*)').headers;
  assert.deepEqual(Object.fromEntries(everywhere.map(({ key, value }) => [key, value])), SECURITY_HEADERS);

  const page = new RegExp(`^${config.rewrites[0].source}$`);
  for (const path of ['/gowns', '/gowns/red-velvet', '/bag', '/book-a-fitting', '/fitting-booked', '/owner']) {
    assert.ok(matchRoute(path) && page.test(path), path);
  }
  for (const path of ['/api/slots', '/api/owner/summary', '/js/missing.js', '/.env']) assert.ok(!page.test(path), path);

  for (const path of ['slots', 'bookings', 'activity', 'owner/summary']) {
    assert.ok(existsSync(new URL(`../api/${path}.js`, import.meta.url)), path);
    assert.equal(typeof (await import(`../api/${path}.js`)).default, 'function');
  }
});
