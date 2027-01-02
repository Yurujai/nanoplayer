// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Stream } from '@sweetamp/core';

type Fake = {
  startLoad: ReturnType<typeof vi.fn>; stopLoad: ReturnType<typeof vi.fn>;
  destroy: ReturnType<typeof vi.fn>; recoverMediaError: ReturnType<typeof vi.fn>;
  levels: Array<{ details?: { live: boolean } }>; emit(ev: string, data?: unknown): void;
};
const instances: Fake[] = [];
vi.mock('hls.js', () => {
  class FakeHls {
    static Events = { MANIFEST_PARSED: 'manifestParsed', ERROR: 'error' };
    static ErrorTypes = { NETWORK_ERROR: 'networkError', MEDIA_ERROR: 'mediaError' };
    static isSupported = () => true;
    #listeners = new Map<string, Array<(ev: string, data?: unknown) => void>>();
    startLoad = vi.fn();
    stopLoad = vi.fn();
    levels = [{ details: { live: false } }];
    constructor() { instances.push(this); }
    on(ev: string, fn: () => void) { this.#listeners.set(ev, [...(this.#listeners.get(ev) ?? []), fn]); }
    emit(ev: string, data?: unknown) { this.#listeners.get(ev)?.forEach((f) => f(ev, data)); }
    off() {}
    attachMedia() {}
    loadSource() { queueMicrotask(() => this.emit('manifestParsed')); }
    destroy = vi.fn();
    recoverMediaError = vi.fn();
  }
  return { default: FakeHls };
});

const { HlsEngine } = await import('../src/index.js');

const stream: Stream = {
  id: 'cam', role: 'presenter', audio: true,
  sources: [{ src: 'v.m3u8', type: 'application/vnd.apple.mpegurl' }],
};

let now = 0;
beforeEach(() => {
  instances.length = 0;
  now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  (globalThis as { MediaSource?: unknown }).MediaSource = function () {};
});
afterEach(() => { vi.restoreAllMocks(); });

async function attached() {
  const onError = vi.fn();
  const e = new HlsEngine(async () => (await import('hls.js')).default);
  await e.attach(document.createElement('div'), stream, { callbacks: { onError } });
  const hls = instances[0]!;
  const media = { readyState: 2, currentTime: 10 };
  for (const key of ['readyState', 'currentTime'] as const) {
    Object.defineProperty(e.element!, key, { configurable: true, get: () => media[key] });
  }
  const fails = (after: number, code: number, fatal = false) => {
    now += after;
    hls.emit('error', { type: 'networkError', details: 'fragLoadError', fatal, response: { code } });
  };
  return { hls, media, onError, fails };
}

describe('HlsEngine · a piece that does not arrive', () => {
  it('is reported when it does not exist, and can be tried again', async () => {
    const { hls, onError, fails } = await attached();
    fails(0, 404);
    fails(2000, 404);
    expect(onError).not.toHaveBeenCalled();
    fails(4000, 404);
    expect(onError).toHaveBeenCalledOnce();
    expect(onError.mock.calls[0]![0]).toMatchObject({ code: 'media/network', retryable: true });
    expect(hls.stopLoad).toHaveBeenCalled();
  });

  it('counts from when the picture stops, not from the next attempt', async () => {
    const { hls, media, onError, fails } = await attached();
    media.readyState = 4;
    fails(0, 404);
    now += 2000;
    media.readyState = 2;
    hls.emit('error', { type: 'mediaError', details: 'bufferStalledError', fatal: false });
    fails(5500, 404);
    expect(onError).toHaveBeenCalledOnce();
  });

  it('a network that is down gets longer, and hls.js is started again', async () => {
    const { hls, onError, fails } = await attached();
    fails(0, 0);
    fails(10000, 0, true);
    expect(hls.startLoad).toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    fails(25000, 0, true);
    expect(onError).toHaveBeenCalledOnce();
  });

  it('while there is still something to play, nothing is said', async () => {
    const { media, onError, fails } = await attached();
    media.readyState = 4;
    fails(0, 404);
    fails(20000, 404);
    expect(onError).not.toHaveBeenCalled();
  });

  it('live goes on trying: it may come back', async () => {
    const { hls, onError, fails } = await attached();
    hls.levels = [{ details: { live: true } }];
    fails(0, 404);
    fails(60000, 404, true);
    expect(onError).not.toHaveBeenCalled();
    expect(hls.startLoad).toHaveBeenCalled();
  });
});

describe('HlsEngine · a picture that cannot be decoded', () => {
  const broken = (hls: Fake) => hls.emit('error', { type: 'mediaError', details: 'bufferAppendError', fatal: true });

  it('is recovered a few times, then reported', async () => {
    const { hls, onError } = await attached();
    for (let i = 0; i < 3; i++) { now += 1000; broken(hls); }
    expect(hls.recoverMediaError).toHaveBeenCalledTimes(3);
    expect(onError).not.toHaveBeenCalled();
    broken(hls);
    expect(hls.recoverMediaError).toHaveBeenCalledTimes(3);
    expect(onError.mock.calls[0]![0]).toMatchObject({ code: 'media/decode' });
  });

  it('now and then over a long video, is always recovered', async () => {
    const { hls, onError } = await attached();
    for (let i = 0; i < 10; i++) { now += 30_000; broken(hls); }
    expect(onError).not.toHaveBeenCalled();
  });
});

describe('HlsEngine · released while it loads', () => {
  it('hls.js itself: no instance is made', async () => {
    let arrive = () => {};
    const e = new HlsEngine(() => new Promise((resolve) => {
      arrive = () => { void import('hls.js').then((m) => resolve(m.default)); };
    }));
    const attaching = e.attach(document.createElement('div'), stream).catch((error) => error);
    e.destroy();
    arrive();
    expect((await attaching).message).toMatch(/released/);
    expect(instances).toHaveLength(0);
  });

  it('the playlist: whoever waits for it is told', async () => {
    const e = new HlsEngine(async () => (await import('hls.js')).default);
    const attaching = e.attach(document.createElement('div'), stream).catch((error) => error);
    await vi.waitFor(() => expect(instances).toHaveLength(1));
    e.destroy();
    expect(instances[0]!.destroy).toHaveBeenCalled();
    await attaching;
  });
});
