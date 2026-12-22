import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Keeps the store's records in one JSON file.
 * Writes are synchronous and go through a temporary file, so two bookings can never
 * interleave and a crash cannot leave a half-written file behind.
 * Swap this class for a database when the store runs on more than one server.
 */
export class Storage {
  #file;
  #data;

  constructor(file) {
    this.#file = file;
    this.#data = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { bookings: [], activity: {} };
  }

  get data() {
    return this.#data;
  }

  /** Applies a change to a copy, and keeps it only once it is safely on disk. */
  update(change) {
    const next = structuredClone(this.#data);
    change(next);
    mkdirSync(dirname(this.#file), { recursive: true });
    const temporary = `${this.#file}.tmp`;
    writeFileSync(temporary, JSON.stringify(next, null, 2));
    renameSync(temporary, this.#file);
    this.#data = next;
  }
}
