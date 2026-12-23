import assert from 'node:assert/strict';
import { connect, createServer } from 'node:net';
import { createInterface } from 'node:readline';
import { test } from 'node:test';
import { bookingEmails } from '../server/booking-emails.js';
import { sendMail } from '../server/mail.js';
import { fitting, startStore } from './helpers.js';

/** A practice mail server that remembers what it was sent. */
async function startMailServer(t, { acceptsPassword = true } = {}) {
  const received = [];
  const server = createServer((socket) => {
    let inMessage = false;
    socket.on('error', () => {});
    socket.write('220 ready\r\n');
    createInterface({ input: socket }).on('line', (line) => {
      received.push(line);
      if (inMessage && line !== '.') return;
      if (inMessage) inMessage = false;
      else if (line.startsWith('EHLO')) return socket.write('250-hello\r\n250 AUTH PLAIN\r\n');
      else if (line.startsWith('AUTH')) return socket.write(acceptsPassword ? '235 ok\r\n' : '535 wrong password\r\n');
      else if (line === 'DATA') {
        inMessage = true;
        return socket.write('354 go on\r\n');
      }
      socket.write(line === 'QUIT' ? '221 bye\r\n' : '250 ok\r\n');
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const account = { host: '127.0.0.1', port: server.address().port, address: 'store@example.com', password: 'secret-words', name: 'Treasury' };
  return { account, received };
}

const email = { to: 'customer@example.com', subject: 'Your fitting', text: 'See you at The Marc. Café.\n.\n' };

test('an email goes out from the company address', async (t) => {
  const { account, received } = await startMailServer(t);
  await sendMail(account, email, connect);
  assert.ok(received.includes('MAIL FROM:<store@example.com>'));
  assert.ok(received.includes('RCPT TO:<customer@example.com>'));
  const body = received.slice(received.indexOf('') + 1, received.indexOf('.')).join('');
  assert.equal(Buffer.from(body, 'base64').toString(), email.text);
});

test('a refused sign-in is reported without the password', async (t) => {
  const { account } = await startMailServer(t, { acceptsPassword: false });
  await assert.rejects(sendMail(account, email, connect), (error) => /sign-in/.test(error.message) && !error.message.includes('secret-words'));
});

test('an address cannot smuggle in mail commands', async (t) => {
  const { account } = await startMailServer(t);
  await assert.rejects(sendMail(account, { ...email, to: 'a@example.com>\r\nRCPT TO:<b@example.com' }, connect));
});

test('only the company email holds the customer contact details', () => {
  const booking = { ...fitting(), name: 'Thandi Example', reference: 'TR-ABC234', gown: 'red-velvet', size: 10 };
  const [customer, company] = bookingEmails(booking, 'store@example.com');
  assert.match(customer.text, /^Hello Thandi Example,[^]*Thu 7 Jan, 15:00[^]*Red velvet gown with gloves, size 10[^]*TR-ABC234/);
  assert.ok(!customer.text.includes(booking.phone));
  assert.equal(company.to, 'store@example.com');
  assert.ok(company.text.includes(booking.phone));
  assert.ok(company.text.includes('Thandi Example'));
});

test('a saved booking is passed on once, and a refused one never is', async (t) => {
  const notified = [];
  const { post } = await startStore(t, { notify: async (booking) => Boolean(notified.push(booking)) });
  const { booking } = await (await post('/api/bookings', fitting())).json();
  assert.equal(booking.emailed, true);
  await post('/api/bookings', fitting());
  assert.deepEqual(notified.map(({ reference }) => reference), [booking.reference]);
});
