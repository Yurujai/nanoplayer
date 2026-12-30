// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Outbox, StatementRejected } from '../src/outbox.js';
import type { Statement } from '../src/index.js';

const statement = (id: string, timestamp = '2026-10-12T10:00:00.000Z'): Statement => ({ id, timestamp });
const ids = (list: readonly Statement[]) => list.map((s) => s['id']);
const flush = () => vi.advanceTimersByTimeAsync(0);

/** A destination that answers each delivery as told, in order. */
function lrs(...answers: Array<'ok' | 'down' | 'refuse'>) {
  const got: Statement[] = [];
  const deliver = vi.fn(async (s: Statement) => {
    got.push(s);
    const answer = answers.shift() ?? 'ok';
    if (answer === 'down') throw new Error('LRS down');
    if (answer === 'refuse') throw new StatementRejected('bad statement');
  });
  return { deliver, got };
}

/** Node 25 defines its own `localStorage`, undefined without a file, hiding happy-dom's. */
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    key: (i) => [...data.keys()][i] ?? null,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
    clear: () => data.clear(),
  };
}

const outboxes: Outbox[] = [];
function open(deliver: (s: Statement) => Promise<void>, owner: string | null = 'ana', id = 'a') {
  const outbox = new Outbox(deliver, owner, id);
  outboxes.push(outbox);
  return outbox;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('localStorage', memoryStorage());
});
afterEach(() => {
  for (const outbox of outboxes.splice(0)) outbox.close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('xAPI outbox', () => {
  it('sends one at a time, in order, and forgets what was delivered', async () => {
    const { deliver, got } = lrs();
    const outbox = open(deliver);
    outbox.push(statement('1'));
    outbox.push(statement('2'));
    expect(ids(got)).toEqual(['1']);
    await flush();
    expect(ids(got)).toEqual(['1', '2']);
    expect(outbox.pending).toEqual([]);
    expect(localStorage.length).toBe(0);
  });

  it('retries after a failure, waiting longer each time, without losing order', async () => {
    const { deliver, got } = lrs('down', 'down', 'ok', 'ok');
    const outbox = open(deliver);
    outbox.push(statement('1'));
    outbox.push(statement('2'));
    await flush();
    expect(ids(got)).toEqual(['1']);
    await vi.advanceTimersByTimeAsync(1000);
    expect(ids(got)).toEqual(['1', '1']);
    await vi.advanceTimersByTimeAsync(1999);
    expect(ids(got)).toEqual(['1', '1']);
    await vi.advanceTimersByTimeAsync(1);
    expect(ids(got)).toEqual(['1', '1', '1', '2']);
    expect(outbox.pending).toEqual([]);
  });

  it('keeps what is not delivered, and the same owner\'s next player sends it', async () => {
    const down = lrs('down');
    const first = open(down.deliver, undefined, 'first');
    first.push(statement('1'));
    await flush();
    first.close();

    const up = lrs();
    open(up.deliver, undefined, 'second');
    await flush();
    expect(ids(up.got)).toEqual(['1']);
    expect(localStorage.length).toBe(0);
  });

  it('does not take what belongs to another owner', async () => {
    const down = lrs('down');
    const first = open(down.deliver, 'ana', 'first');
    first.push(statement('1'));
    await flush();
    first.close();

    const other = lrs();
    open(other.deliver, 'luis', 'second');
    await flush();
    expect(other.got).toEqual([]);
    expect(localStorage.length).toBe(1);
  });

  it('without an owner retries, but leaves nothing for the next viewer', async () => {
    const { deliver, got } = lrs('down');
    const outbox = open(deliver, null);
    outbox.push(statement('1'));
    await flush();
    expect(localStorage.length).toBe(0);
    await vi.advanceTimersByTimeAsync(1000);
    expect(ids(got)).toEqual(['1', '1']);
  });

  it('a corrupt entry does not hide the others', async () => {
    const down = lrs('down');
    const first = open(down.deliver, 'ana', 'first');
    first.push(statement('1'));
    await flush();
    first.close();
    localStorage.setItem('nanoplayer:xapi:broken', '{');

    const up = lrs();
    open(up.deliver, 'ana', 'second');
    await flush();
    expect(ids(up.got)).toEqual(['1']);
  });

  it('drops a statement the destination refuses, and goes on with the rest', async () => {
    const { deliver, got } = lrs('refuse', 'ok');
    const outbox = open(deliver);
    outbox.push(statement('bad'));
    outbox.push(statement('2'));
    await flush();
    expect(ids(got)).toEqual(['bad', '2']);
    expect(outbox.pending).toEqual([]);
  });

  it('sends everything at once when the page goes, even while waiting to retry', async () => {
    const { deliver, got } = lrs('down');
    const outbox = open(deliver);
    outbox.push(statement('1'));
    await flush();
    outbox.push(statement('2'));
    expect(ids(got)).toEqual(['1']);
    outbox.leave();
    expect(ids(got)).toEqual(['1', '1', '2']);
  });

  it('retries as soon as the connection comes back', async () => {
    const { deliver, got } = lrs('down');
    const outbox = open(deliver);
    outbox.push(statement('1'));
    await flush();
    window.dispatchEvent(new Event('online'));
    await flush();
    expect(ids(got)).toEqual(['1', '1']);
    expect(outbox.pending).toEqual([]);
  });

  it('a delivery that throws instead of rejecting is retried too', async () => {
    let calls = 0;
    const outbox = open(((s: Statement) => {
      calls++;
      if (calls === 1) throw new Error('sync failure');
      return Promise.resolve();
    }) as (s: Statement) => Promise<void>);
    outbox.push(statement('1'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(calls).toBe(2);
    expect(outbox.pending).toEqual([]);
  });

  it('keeps at most the newest 500', async () => {
    const outbox = open(lrs('down').deliver);
    for (let i = 0; i < 510; i++) outbox.push(statement(String(i)));
    expect(outbox.pending).toHaveLength(500);
    expect(outbox.pending[0]!['id']).toBe('10');
  });
});
