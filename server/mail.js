import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline';
import { connect as connectTls } from 'node:tls';

const TIMEOUT_MS = 20_000;
const base64 = (text) => Buffer.from(text, 'utf8').toString('base64');
const encodeHeader = (text) => `=?UTF-8?B?${base64(text)}?=`;

function compose({ from, name, to, subject, text }) {
  return [
    `From: ${encodeHeader(name)} <${from}>`,
    `To: <${to}>`,
    `Subject: ${encodeHeader(subject)}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${randomUUID()}@${from.split('@')[1]}>`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    ...base64(text).match(/.{1,76}/g),
  ].join('\r\n');
}

/**
 * Sends one plain email from the company's own mailbox, over an encrypted connection.
 * account is { host, port, address, password, name }. Tests pass their own connect.
 */
export async function sendMail(account, { to, subject, text }, connect = connectTls) {
  const { host, port, address, password, name } = account;
  if (/[<>\s\p{Cc}]/u.test(to)) throw new Error('That email address cannot be used.');

  const socket = connect({ host, port, servername: host });
  const failed = new Promise((_, reject) => {
    socket.on('error', reject);
    socket.setTimeout(TIMEOUT_MS, () => reject(new Error('The mail server took too long to answer.')));
  });
  failed.catch(() => {});
  const lines = createInterface({ input: socket })[Symbol.asyncIterator]();

  /** Sends a command and waits for the answer. step names it in errors, so a password is never logged. */
  async function say(command, expected, step) {
    if (command) socket.write(`${command}\r\n`);
    let line;
    do {
      const next = await Promise.race([lines.next(), failed]);
      if (next.done) throw new Error(`The mail server closed the connection at: ${step}.`);
      line = next.value;
    } while (line[3] === '-');
    if (!line.startsWith(expected)) throw new Error(`The mail server refused the ${step}: ${line}`);
  }

  try {
    await say(null, '220', 'connection');
    await say('EHLO treasury-store', '250', 'greeting');
    await say(`AUTH PLAIN ${base64(`\0${address}\0${password}`)}`, '235', 'sign-in');
    await say(`MAIL FROM:<${address}>`, '250', 'sender');
    await say(`RCPT TO:<${to}>`, '250', 'recipient');
    await say('DATA', '354', 'message');
    await say(`${compose({ from: address, name, to, subject, text })}\r\n.`, '250', 'message');
    await say('QUIT', '221', 'goodbye').catch(() => {}); // The email is already accepted.
  } finally {
    socket.destroySoon();
  }
}
