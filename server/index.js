import { exec } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createNotifier } from './booking-emails.js';
import { sendMail } from './mail.js';
import { store } from '../public/js/shared/store.js';
import { Storage } from './storage.js';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const envFile = resolve(projectRoot, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const port = Number(process.env.PORT || 4173);
const host = process.env.HOST || '127.0.0.1';
const address = `http://localhost:${port}`;
const storage = new Storage(resolve(projectRoot, process.env.DATA_FILE || 'data/store.json'));

/** Booking emails stay off until the company's address and password are in .env. */
function bookingNotifier() {
  const { EMAIL_ADDRESS: address, EMAIL_PASSWORD: password, EMAIL_HOST: mailHost, EMAIL_PORT: mailPort } = process.env;
  if (!address || !password) return null;
  const account = { host: mailHost || 'smtp.gmail.com', port: Number(mailPort || 465), address, password, name: store.name };
  return createNotifier({ address, send: (email) => sendMail(account, email) });
}

const notify = bookingNotifier();
const server = createServer(createApp({ storage, ownerPassword: process.env.OWNER_PASSWORD, notify }));

/** "Start Treasury.cmd" passes --open to show the store in the browser. */
function openBrowser() {
  if (process.argv.includes('--open') && process.platform === 'win32') exec(`start "" "${address}"`);
}

server.on('error', (error) => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`Port ${port} is already in use. The store may already be running at ${address}`);
  openBrowser();
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log(`Treasury store is running at ${address}`);
  if (!process.env.OWNER_PASSWORD) console.log('Owner view is closed: set OWNER_PASSWORD in .env to open it.');
  if (!notify) console.log('Booking emails are off: set EMAIL_ADDRESS and EMAIL_PASSWORD in .env to send them.');
  openBrowser();
});
