import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server/app.js';
import { FileStorage } from '../server/file-storage.js';
import { serveStatic } from '../server/static.js';

/** Tuesday 5 January 2027, 10:00 in South Africa. */
export const NOW = Date.parse('2027-01-05T08:00:00Z');
export const OWNER_PASSWORD = 'test pässword';

/** Starts a real server on a free port, with its own temporary storage. */
export async function startStore(t, { ownerPassword = OWNER_PASSWORD, notify, createStorage = (file) => new FileStorage(file) } = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'treasury-'));
  const file = join(folder, 'nested', 'store.json');
  const storage = createStorage(file);
  const server = createServer(createApp({ storage, ownerPassword, notify, serveFile: serveStatic, now: () => NOW }));
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    rmSync(folder, { recursive: true, force: true });
  });

  const base = `http://127.0.0.1:${server.address().port}`;
  const get = (path, options) => fetch(base + path, options);
  const post = (path, body) =>
    get(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const summary = (password) => get('/api/owner/summary', { headers: { Authorization: `Bearer ${encodeURIComponent(password)}` } });
  return { file, storage, get, post, summary };
}

export const fitting = (changes) => ({
  slot: '2027-01-07T15:00',
  reason: 'buy',
  name: '  Thandi   Example ',
  email: 'Customer@Example.com',
  phone: '+27 (82) 000-0000',
  ...changes,
});
