const TIMEOUT_MS = 8000;
const BOOKINGS = 'treasury:bookings';
const activityKey = (date) => `treasury:activity:${date}`;

/** Redis answers a hash as [name, value, name, value]. */
function toCounts(list) {
  const counts = {};
  for (let index = 0; index < list.length; index += 2) counts[list[index]] = Number(list[index + 1]);
  return counts;
}

/**
 * Keeps the store's records in an Upstash Redis database, reached over HTTPS.
 * Has the same methods as FileStorage. Used on Vercel, where files are not kept.
 */
export class RedisStorage {
  #url;
  #token;

  constructor({ url, token }) {
    this.#url = url.replace(/\/$/, '');
    this.#token = token;
  }

  /** Runs commands in order, in one request. */
  async #run(...commands) {
    const response = await fetch(`${this.#url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.#token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`The database answered ${response.status}.`);
    return (await response.json()).map(({ result, error }) => {
      if (error) throw new Error(`The database refused a command: ${error}`);
      return result;
    });
  }

  async bookings() {
    const [saved] = await this.#run(['HVALS', BOOKINGS]);
    return saved.map((booking) => JSON.parse(booking));
  }

  async takenSlots() {
    const [slots] = await this.#run(['HKEYS', BOOKINGS]);
    return slots;
  }

  /** The database only saves the first booking for a time, even if two arrive at the same moment. */
  async addBooking(booking) {
    const [added] = await this.#run(['HSETNX', BOOKINGS, booking.slot, JSON.stringify(booking)]);
    return added === 1;
  }

  async count(date, names, keepDays) {
    const key = activityKey(date);
    await this.#run(...names.map((name) => ['HINCRBY', key, name, 1]), ['EXPIRE', key, (keepDays + 1) * 24 * 60 * 60]);
  }

  async activity(dates) {
    const days = await this.#run(...dates.map((date) => ['HGETALL', activityKey(date)]));
    return days.map(toCounts);
  }

  async hit(key, windowMs) {
    const name = `treasury:limit:${key}`;
    const [, count] = await this.#run(['SET', name, 0, 'PX', windowMs, 'NX'], ['INCR', name]);
    return count;
  }
}
