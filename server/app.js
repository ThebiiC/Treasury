import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { store } from '../public/js/shared/store.js';
import { localDate, upcomingSlots } from '../public/js/shared/slots.js';
import { activityNames, isActivity, KEEP_DAYS, ownerSummary, summaryDates } from './activity.js';
import { checkBooking, SLOT_TAKEN } from './booking-rules.js';
import { HttpError, readJson, sendJson } from './http.js';
import { SECURITY_HEADERS } from './security-headers.js';

const HOUR_MS = 60 * 60 * 1000;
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
 * Builds the store's request handler. Everything it depends on is passed in:
 * - storage keeps the records: FileStorage or RedisStorage
 * - notify(booking), if given, sends the booking emails and returns whether the customer's was accepted
 * - serveFile answers everything outside /api/. On Vercel that never reaches this handler
 * - callerOf(request) tells visitors apart for the request limits
 */
export function createApp({
  storage, ownerPassword = '', notify = null, serveFile = null, now = Date.now,
  callerOf = (request) => request.socket.remoteAddress,
}) {
  /** Stops a caller who goes over the limit within the time window. Their address is never stored as it is. */
  const createLimiter = (name, limit, windowMs) => async (caller) => {
    const key = `${name}:${digest(caller).toString('hex').slice(0, 24)}`;
    if (await storage.hit(key, windowMs, now()) > limit) throw new HttpError(429, 'Too many attempts. Please try again later.');
  };
  const limitBookings = createLimiter('bookings', 10, HOUR_MS);
  const limitActivity = createLimiter('activity', 300, HOUR_MS);
  const limitOwner = createLimiter('owner', 30, HOUR_MS / 4);

  /** Upcoming fitting times, split into those still open and those already booked. */
  async function fittingSlots() {
    const booked = new Set(await storage.takenSlots());
    const upcoming = upcomingSlots(store.fitting, now());
    return { open: upcoming.filter((slot) => !booked.has(slot)), taken: upcoming.filter((slot) => booked.has(slot)) };
  }

  async function requireOwner(request, caller) {
    if (!ownerPassword) throw new HttpError(503, 'The owner view is not set up yet. Add OWNER_PASSWORD to the .env file and restart the store.');
    await limitOwner(caller);
    const given = request.headers.authorization?.replace(/^Bearer /, '') ?? '';
    if (!timingSafeEqual(digest(given), digest(encodeURIComponent(ownerPassword)))) throw new HttpError(401, 'That password is not right. Check it and try again.');
  }

  const api = {
    'GET /api/slots': async () => [200, await fittingSlots()],

    'POST /api/bookings': async (request, caller) => {
      const input = await readJson(request);
      const { booking, errors } = checkBooking(input, { openSlots: (await fittingSlots()).open, now: now() });
      if (Object.keys(errors).length) {
        throw new HttpError(errors.slot ? 409 : 422, Object.values(errors).join(' '), errors);
      }
      await limitBookings(caller);
      const reference = createReference(new Set((await storage.bookings()).map((saved) => saved.reference)));
      const saved = { reference, createdAt: new Date(now()).toISOString(), ...booking };
      if (!(await storage.addBooking(saved))) throw new HttpError(409, SLOT_TAKEN, { slot: SLOT_TAKEN });
      // Waits for the emails, because Vercel stops the function as soon as it has answered.
      const emailed = Boolean(await notify?.(saved));
      const { name, email, phone, ...confirmation } = saved;
      return [201, { booking: { ...confirmation, emailed } }];
    },

    'POST /api/activity': async (request, caller) => {
      const event = await readJson(request);
      if (!isActivity(event)) throw new HttpError(422, 'Unknown activity.');
      await limitActivity(caller);
      await storage.count(localDate(now()), activityNames(event), KEEP_DAYS);
      return [202, {}];
    },

    'GET /api/owner/summary': async (request, caller) => {
      await requireOwner(request, caller);
      const dates = summaryDates(now());
      const [bookings, days] = await Promise.all([storage.bookings(), storage.activity(dates)]);
      return [200, ownerSummary({ bookings, dates, days }, now())];
    },
  };

  return async function handle(request, response) {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) response.setHeader(name, value);
    try {
      const { pathname } = new URL(request.url, 'http://store');
      if (pathname.startsWith('/api/')) {
        const route = api[`${request.method} ${pathname}`];
        if (!route) throw new HttpError(404, 'Not found.');
        sendJson(response, ...(await route(request, callerOf(request))));
      } else if (!serveFile) {
        throw new HttpError(404, 'Not found.');
      } else if (request.method === 'GET' || request.method === 'HEAD') {
        await serveFile(request, response, pathname);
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
