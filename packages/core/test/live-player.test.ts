// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EngineCallbacks, EngineFactory, MediaEngine } from '../src/engine.js';
import { playerError } from '../src/errors.js';
import type { Stream } from '../src/manifest.js';
import { Player } from '../src/player.js';

type Fake = MediaEngine & { stream: string; destroyed: boolean; cb: EngineCallbacks };

/** `gate` decides what happens to each attach: throw, wait or go on. */
function fakeFactory(gate: (stream: Stream) => void | Promise<void> = () => {}) {
  const created: Fake[] = [];
  const factory: EngineFactory = {
    name: 'fake',
    canPlay: () => 'probably',
    create() {
      let paused = true;
      let video: HTMLElement | null = null;
      const e = {
        stream: '', destroyed: false, cb: {} as EngineCallbacks,
        element: { seeking: false },
        async attach(box: HTMLElement, stream: Stream, options: { callbacks?: EngineCallbacks }) {
          e.stream = stream.id;
          e.cb = options.callbacks ?? {};
          video = box.appendChild(document.createElement('video'));
          await gate(stream);
        },
        async play() { paused = false; e.cb.onPlay?.(); e.cb.onPlaying?.(); },
        pause() { if (!paused) { paused = true; e.cb.onPause?.(); } },
        seek() {}, setVolume() {}, setMuted() {}, setPlaybackRate() {},
        getPlaybackRate: () => 1,
        currentTime: 0, duration: 0, seekable: null,
        get paused() { return paused; },
        destroy() { e.destroyed = true; e.cb = {}; paused = true; video?.remove(); },
      };
      created.push(e as never);
      return e as never;
    },
  };
  const alive = (id: string) => created.filter((e) => e.stream === id && !e.destroyed);
  return { factory, created, alive };
}

const stream = (id: string, audio: boolean) => ({
  id, role: audio ? 'presenter' : 'presentation', audio,
  sources: [{ src: `${id}.mp4`, type: 'video/mp4' }],
});
const SOLO = { id: 's', live: true, streams: [stream('cam', true)] };
const DUAL = { id: 'd', live: true, streams: [stream('cam', true), stream('slides', false)] };
const NETWORK = playerError('media/network', 'gone');

let container: HTMLElement;
beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '';
  container = document.body.appendChild(document.createElement('div'));
});
afterEach(() => { vi.useRealTimers(); });

const live = (manifest: unknown, factory: EngineFactory) => {
  const p = new Player({ container, manifest: manifest as never, engines: [factory], liveRetry: { initialMs: 1000 } });
  const events: string[] = [];
  p.on('live:status', ({ stream: id, status }) => events.push(`${id} ${status}`));
  p.on('play', () => events.push('play'));
  p.on('pause', () => events.push('pause'));
  return { p, events };
};

describe('Player · a live stream that drops', () => {
  it('is interrupted, retried, and goes on playing when it comes back', async () => {
    const { factory, alive } = fakeFactory();
    const { p, events } = live(SOLO, factory);
    await p.play();
    alive('cam')[0]!.cb.onError!(NETWORK);
    expect(p.liveStatus).toBe('interrupted');
    expect(p.paused, 'the viewer paused nothing').toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(alive('cam')).toHaveLength(1);
    expect(alive('cam')[0]!.paused).toBe(false);
    expect(events).toEqual(['cam live', 'play', 'cam interrupted', 'cam live']);
    p.destroy();
  });

  it('paused while it is away, comes back paused', async () => {
    const { factory, alive } = fakeFactory();
    const { p, events } = live(SOLO, factory);
    await p.play();
    alive('cam')[0]!.cb.onError!(NETWORK);
    p.pause();
    expect(p.paused).toBe(true);
    expect(events.at(-1)).toBe('pause');
    await vi.advanceTimersByTimeAsync(1000);
    expect(alive('cam')[0]!.paused).toBe(true);
    p.destroy();
  });

  it('without an error either, does not hold the others for ever', async () => {
    const { factory, alive } = fakeFactory();
    const { p } = live(DUAL, factory);
    const ended: string[] = [];
    p.on('stall:end', ({ stream: id }) => ended.push(id));
    await p.play();
    alive('slides')[0]!.cb.onStallStart!();
    expect(alive('cam')[0]!.paused, 'a short wait keeps them together').toBe(true);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(alive('cam')[0]!.paused).toBe(false);
    expect(p.liveStatusOf('slides')).toBe('interrupted');
    expect(ended, 'the spinner goes').toEqual(['slides']);

    // Back, with a playlist that still has nothing new: the sound is not held again.
    await vi.advanceTimersByTimeAsync(1000);
    alive('slides')[0]!.cb.onStallStart!();
    expect(alive('cam')[0]!.paused).toBe(false);
    p.destroy();
  });

  it('a wait that ends in time drops nothing', async () => {
    const { factory, alive } = fakeFactory();
    const { p } = live(DUAL, factory);
    await p.play();
    alive('slides')[0]!.cb.onStallStart!();
    await vi.advanceTimersByTimeAsync(5000);
    alive('slides')[0]!.cb.onStallEnd!(5000);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(p.liveStatusOf('slides')).toBe('live');
    p.destroy();
  });

  it('a pause is not a wait', async () => {
    const { factory, alive } = fakeFactory();
    const { p } = live(SOLO, factory);
    await p.play();
    alive('cam')[0]!.cb.onStallStart!();
    p.pause();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(p.liveStatus).toBe('live');
    p.destroy();
  });

  it('when it is the one with the sound, the others can still be paused and played', async () => {
    let down = false;
    const { factory, alive } = fakeFactory((s) => { if (down && s.audio) throw new Error('404'); });
    const { p, events } = live(DUAL, factory);
    await p.play();
    down = true;
    alive('cam')[0]!.cb.onError!(NETWORK);
    const slides = alive('slides')[0]!;
    expect(slides.paused).toBe(false);
    expect(p.paused).toBe(false);
    p.pause();
    expect([slides.paused, p.paused, p.state]).toEqual([true, true, 'attached']);
    await p.play();
    expect([slides.paused, p.paused, p.state]).toEqual([false, false, 'active']);
    expect(events.filter((e) => e === 'play' || e === 'pause')).toEqual(['play', 'pause', 'play']);
    p.destroy();
  });

  it('one that cannot be decoded does not stop the one with the sound', async () => {
    const { factory, alive } = fakeFactory();
    const { p } = live(DUAL, factory);
    const errors = vi.fn();
    p.on('error', errors);
    await p.play();
    alive('slides')[0]!.cb.onError!(playerError('media/decode', 'broken'));
    expect(errors).not.toHaveBeenCalled();
    expect(alive('cam')[0]!.paused).toBe(false);
    expect(p.liveStatusOf('slides')).toBe('interrupted');
    p.destroy();
  });
});

describe('Player · a live retry and what happens meanwhile', () => {
  it('play while one is pending puts a single video', async () => {
    let onAir = false;
    const { factory, alive } = fakeFactory(() => { if (!onAir) throw NETWORK; });
    const { p } = live(SOLO, factory);
    await p.play();
    onAir = true;
    await p.play();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(alive('cam')).toHaveLength(1);
    expect(container.querySelectorAll('video')).toHaveLength(1);
    p.destroy();
    expect(alive('cam')).toHaveLength(0);
  });

  it('play while one is loading puts a single video', async () => {
    const waiting: Array<() => void> = [];
    let attempt = 0;
    const { factory, alive } = fakeFactory(() => {
      attempt++;
      if (attempt === 1) throw NETWORK;
      if (attempt === 2) return new Promise((resolve) => { waiting.push(resolve); });
    });
    const { p } = live(SOLO, factory);
    await p.play();
    await vi.advanceTimersByTimeAsync(1000);
    await p.play();
    waiting.forEach((go) => go());
    await vi.advanceTimersByTimeAsync(60_000);
    expect(alive('cam')).toHaveLength(1);
    expect(alive('cam')[0]!.paused).toBe(false);
    expect(p.liveStatus).toBe('live');
    p.destroy();
  });

  it('one still loading does not bring back a player released meanwhile', async () => {
    let attempt = 0;
    let fail = (_: unknown) => {};
    const { factory, created } = fakeFactory((s) => {
      if (s.audio) return;
      attempt++;
      if (attempt === 1) throw NETWORK;
      if (attempt === 2) return new Promise((_, reject) => { fail = reject; });
    });
    const { p } = live(DUAL, factory);
    await p.play();
    await vi.advanceTimersByTimeAsync(1000);
    p.detach();
    fail(NETWORK);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(p.state).toBe('resolved');
    expect(created.filter((e) => !e.destroyed)).toHaveLength(0);
    p.destroy();
  });
});

describe('Player · destroyed while it loads', () => {
  const INTRO = { id: 'v', intro: { sources: [{ src: 'i.mp4', type: 'video/mp4' }] }, streams: [stream('cam', true)] };

  it('its manifest: nothing is left on the page', async () => {
    let answer = (_: unknown) => {};
    const p = new Player({
      container, manifest: '/v.json', engines: [fakeFactory().factory],
      manifestResolver: () => new Promise((resolve) => { answer = resolve; }),
    });
    const playing = p.play().catch((e) => e);
    await vi.advanceTimersByTimeAsync(0);
    p.destroy();
    answer(INTRO);
    expect((await playing).message).toMatch(/destroyed/);
    expect(container.dataset['phase']).toBeUndefined();
  });

  it.each(['intro', 'cam'])('its media (%s): no engine is left', async (waitsFor) => {
    let go = () => {};
    const { factory, created } = fakeFactory((s) => (
      s.id === waitsFor ? new Promise((resolve) => { go = resolve; }) : undefined));
    const p = new Player({ container, manifest: INTRO as never, engines: [factory] });
    const playing = p.play().catch((e) => e);
    await vi.advanceTimersByTimeAsync(0);
    p.destroy();
    go();
    expect((await playing).message).not.toMatch(/Invalid transition/);
    expect(created.filter((e) => !e.destroyed)).toHaveLength(0);
    expect(container.querySelector('video')).toBeNull();
  });
});
