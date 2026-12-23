import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Keeps the store's records in one JSON file, for running the store on a single computer.
 * RedisStorage has the same methods and is used on Vercel.
 * Writes are synchronous and go through a temporary file, so two bookings can never
 * interleave and a crash cannot leave a half-written file behind.
 */
export class FileStorage {
  #file;
  #data;
  #hits = new Map();

  constructor(file) {
    this.#file = file;
    this.#data = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { bookings: [], activity: {} };
  }

  async bookings() {
    return this.#data.bookings;
  }

  async takenSlots() {
    return this.#data.bookings.map(({ slot }) => slot);
  }

  /** Saves a booking and returns true, or returns false when its time has just been taken. */
  async addBooking(booking) {
    if (this.#data.bookings.some(({ slot }) => slot === booking.slot)) return false;
    this.#update((data) => data.bookings.push(booking));
    return true;
  }

  /** Adds one to each named count for a date, and forgets dates older than keepDays. */
  async count(date, names, keepDays) {
    const oldest = new Date(Date.parse(date) - keepDays * DAY_MS).toISOString().slice(0, 10);
    this.#update(({ activity }) => {
      for (const saved of Object.keys(activity)) if (saved < oldest) delete activity[saved];
      const day = (activity[date] ??= {});
      for (const name of names) day[name] = (day[name] ?? 0) + 1;
    });
  }

  /** The counts for each date, in the same order. */
  async activity(dates) {
    return dates.map((date) => this.#data.activity[date] ?? {});
  }

  /** Counts attempts under a key and returns how many there were within the time window. */
  async hit(key, windowMs, now) {
    for (const [saved, { until }] of this.#hits) if (until <= now) this.#hits.delete(saved);
    const entry = this.#hits.get(key) ?? { count: 0, until: now + windowMs };
    entry.count += 1;
    this.#hits.set(key, entry);
    return entry.count;
  }

  /** Applies a change to a copy, and keeps it only once it is safely on disk. */
  #update(change) {
    const next = structuredClone(this.#data);
    change(next);
    mkdirSync(dirname(this.#file), { recursive: true });
    const temporary = `${this.#file}.tmp`;
    writeFileSync(temporary, JSON.stringify(next, null, 2));
    renameSync(temporary, this.#file);
    this.#data = next;
  }
}
