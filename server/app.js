import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { store } from '../public/js/shared/store.js';
import { upcomingSlots } from '../public/js/shared/slots.js';
import { countActivity, isActivity, ownerSummary } from './activity.js';
import { checkBooking } from './booking-rules.js';
import { createLimiter, HttpError, readJson, sendJson } from './http.js';
import { serveStatic } from './static.js';

const HOUR_MS = 60 * 60 * 1000;
const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

const digest = (value) => createHash('sha256').update(value).digest();

/** A short code that is easy to read aloud: no 0, O, 1, I or L. */
function createReference(taken) {
  const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let reference;
  do {
    reference = `TR-${Array.from({ length: 6 }, () => letters[randomInt(letters.length)]).join('')}`;
  } while (taken.has(reference));
  return reference;
}

/**
 * Builds the store's request handler. notify(booking), if given, sends the booking emails.
 * Everything it depends on is passed in, so tests can replace it.
 */
export function createApp({ storage, ownerPassword = '', notify = null, now = Date.now }) {
  const limitBookings = createLimiter(10, HOUR_MS, now);
  const limitActivity = createLimiter(300, HOUR_MS, now);
  const limitOwner = createLimiter(30, HOUR_MS / 4, now);

  /** Upcoming fitting times, split into those still open and those already booked. */
  function fittingSlots() {
    const booked = new Set(storage.data.bookings.map((booking) => booking.slot));
    const upcoming = upcomingSlots(store.fitting, now());
    return { open: upcoming.filter((slot) => !booked.has(slot)), taken: upcoming.filter((slot) => booked.has(slot)) };
  }

  function requireOwner(request, caller) {
    if (!ownerPassword) throw new HttpError(503, 'The owner view is not set up yet. Add OWNER_PASSWORD to the .env file and restart the store.');
    limitOwner(caller);
    const given = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
    if (!timingSafeEqual(digest(given), digest(encodeURIComponent(ownerPassword)))) throw new HttpError(401, 'That password is not right. Check it and try again.');
  }

  const api = {
    'GET /api/slots': () => [200, fittingSlots()],

    'POST /api/bookings': async (request, caller) => {
      const input = await readJson(request);
      // From here to the save there is no waiting, so a slot cannot be booked twice.
      const { booking, errors } = checkBooking(input, { openSlots: fittingSlots().open, now: now() });
      if (Object.keys(errors).length) {
        throw new HttpError(errors.slot ? 409 : 422, Object.values(errors).join(' '), errors);
      }
      limitBookings(caller);
      const reference = createReference(new Set(storage.data.bookings.map((saved) => saved.reference)));
      const saved = { reference, createdAt: new Date(now()).toISOString(), ...booking };
      storage.update((data) => data.bookings.push(saved));
      const { name, email, phone, ...confirmation } = saved;
      notify?.(saved); // Not awaited: a slow mail server must not hold up the customer.
      return [201, { booking: { ...confirmation, emailed: Boolean(notify) } }];
    },

    'POST /api/activity': async (request, caller) => {
      const event = await readJson(request);
      if (!isActivity(event)) throw new HttpError(422, 'Unknown activity.');
      limitActivity(caller);
      storage.update((data) => countActivity(data, event, now()));
      return [202, {}];
    },

    'GET /api/owner/summary': (request, caller) => {
      requireOwner(request, caller);
      return [200, ownerSummary(storage.data, now())];
    },
  };

  return async function handle(request, response) {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.setHeader(name, value);
    try {
      const { pathname } = new URL(request.url, 'http://store');
      if (pathname.startsWith('/api/')) {
        const route = api[`${request.method} ${pathname}`];
        if (!route) throw new HttpError(404, 'Not found.');
        sendJson(response, ...(await route(request, request.socket.remoteAddress)));
      } else if (request.method === 'GET' || request.method === 'HEAD') {
        await serveStatic(request, response, pathname);
      } else {
        throw new HttpError(405, 'Not allowed.');
      }
    } catch (error) {
      if (!(error instanceof HttpError)) console.error(error);
      if (response.headersSent) response.destroy();
      else if (error instanceof HttpError) sendJson(response, error.status, { message: error.message, fields: error.fields });
      else sendJson(response, 500, { message: 'Something went wrong on our side. Please try again.' });
    }
  };
}
