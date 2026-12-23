import { createApp } from './app.js';
import { notifierFrom } from './booking-emails.js';
import { sendJson } from './http.js';
import { RedisStorage } from './redis-storage.js';

/** Vercel's database connection sets KV_REST_API_*. Upstash itself uses the other names. */
function storageFrom(env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? new RedisStorage({ url, token }) : null;
}

/**
 * Answers the store's API on Vercel, which sends the files in public/ by itself.
 * Each file in api/ passes its address to this handler.
 */
export function createVercelHandler(env) {
  const storage = storageFrom(env);
  if (!storage) {
    return (request, response) => {
      console.error('No database is connected. Add Upstash Redis to this project in Vercel, then deploy again.');
      sendJson(response, 503, { message: 'Online booking is not open yet. Please visit us at The Marc.' });
    };
  }
  return createApp({
    storage,
    ownerPassword: env.OWNER_PASSWORD,
    notify: notifierFrom(env),
    // Vercel sets this header itself, so a visitor cannot pretend to be someone else.
    callerOf: (request) => request.headers['x-real-ip'] ?? 'unknown',
  });
}

export default createVercelHandler(process.env);
