/**
 * Statements wait here until the LRS takes them. They go one at a time, in
 * order, retried with a growing wait. With an `owner` they are also kept in
 * `localStorage` until delivered, so an LRS that is down, or a tab closed
 * mid-send, loses nothing: the owner's next player sends them.
 */
import type { Statement } from './index.js';

const PREFIX = 'nanoplayer:xapi:';
const MAX_PENDING = 500;
const FIRST_RETRY = 1000;
const LAST_RETRY = 60_000;

/** The LRS refused the statement itself: sending it again cannot help. */
export class StatementRejected extends Error {}

type Entry = { owner: string; statements: Statement[] };

function read(key: string): Entry | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as Entry | null;
  } catch {
    return null;
  }
}

/** Takes over what earlier pages left for this owner. */
function adopt(owner: string): Statement[] {
  const found: Statement[] = [];
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      const entry = read(key);
      if (entry?.owner !== owner || !Array.isArray(entry.statements)) continue;
      found.push(...entry.statements);
      localStorage.removeItem(key);
    }
  } catch { /* nothing to recover */ }
  return found.sort((a, b) => String(a['timestamp']).localeCompare(String(b['timestamp'])));
}

export class Outbox {
  readonly #deliver: (statement: Statement) => void | Promise<void>;
  readonly #owner: string | null;
  readonly #key: string;
  #pending: Statement[];
  #sending = new Set<Statement>();
  #draining = false;
  #closed = false;
  #timer: ReturnType<typeof setTimeout> | null = null;
  #delay = FIRST_RETRY;

  /**
   * `owner` names the destination and the viewer: only their statements are
   * recovered. `null` when the viewer is unknown: nothing is stored, or on a
   * shared computer the next viewer would send them as their own.
   */
  constructor(deliver: (statement: Statement) => void | Promise<void>, owner: string | null, id: string) {
    this.#deliver = deliver;
    this.#owner = owner;
    this.#key = PREFIX + id;
    this.#pending = owner === null ? [] : adopt(owner);
    window.addEventListener('online', this.#retryNow);
    if (this.#pending.length) {
      this.#save();
      void this.#drain();
    }
  }

  get pending(): readonly Statement[] { return this.#pending; }

  push(statement: Statement): void {
    this.#pending.push(statement);
    if (this.#pending.length > MAX_PENDING) this.#pending.splice(0, this.#pending.length - MAX_PENDING);
    this.#save();
    void this.#drain();
  }

  /** The page is going: everything at once, since there is no time to wait in line. */
  leave(): void {
    for (const statement of this.#pending) {
      if (!this.#sending.has(statement)) void this.#send(statement);
    }
  }

  /** Stops retrying. What is left stays stored for the next player. */
  close(): void {
    this.#closed = true;
    if (this.#timer) clearTimeout(this.#timer);
    this.#timer = null;
    window.removeEventListener('online', this.#retryNow);
  }

  async #drain(): Promise<void> {
    if (this.#draining || this.#timer || this.#closed) return;
    this.#draining = true;
    let next: Statement | undefined;
    while (!this.#closed && (next = this.#pending.find((s) => !this.#sending.has(s)))) {
      if (await this.#send(next)) {
        this.#delay = FIRST_RETRY;
      } else {
        this.#retryLater();
        break;
      }
    }
    this.#draining = false;
  }

  /** True once the statement is settled, delivered or refused for good. */
  async #send(statement: Statement): Promise<boolean> {
    this.#sending.add(statement);
    try {
      await this.#deliver(statement);
    } catch (error) {
      if (!(error instanceof StatementRejected)) return false;
    } finally {
      this.#sending.delete(statement);
    }
    this.#pending = this.#pending.filter((s) => s !== statement);
    this.#save();
    return true;
  }

  #retryLater(): void {
    if (this.#closed) return;
    this.#timer = setTimeout(() => {
      this.#timer = null;
      void this.#drain();
    }, this.#delay);
    this.#delay = Math.min(this.#delay * 2, LAST_RETRY);
  }

  readonly #retryNow = () => {
    if (!this.#timer) return;
    clearTimeout(this.#timer);
    this.#timer = null;
    void this.#drain();
  };

  #save(): void {
    if (this.#owner === null) return;
    try {
      if (this.#pending.length) {
        const entry: Entry = { owner: this.#owner, statements: this.#pending };
        localStorage.setItem(this.#key, JSON.stringify(entry));
      } else {
        localStorage.removeItem(this.#key);
      }
    } catch { /* kept for this page only */ }
  }
}
