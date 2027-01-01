// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Player, playerError, type EngineFactory, type ErrorCode, type Manifest } from '@sweetamp/core';
import { attachControls } from '../src/control-bar.js';
import '../src/strings.js';

const MANIFEST: Manifest = {
  id: 'x',
  streams: [
    { id: 'cam', role: 'presenter', audio: true, sources: [{ src: 'a.mp4', type: 'video/mp4' }] },
    { id: 'slides', role: 'presentation', label: 'Slides', audio: false, sources: [{ src: 'b.mp4', type: 'video/mp4' }] },
  ],
};

let host: HTMLElement;

beforeEach(() => {
  document.body.innerHTML = '';
  host = document.createElement('div');
  document.body.appendChild(host);
});

/** The slides are missing until `gone.slides` is cleared. */
function setup(code: ErrorCode = 'engine/failed') {
  const gone = { slides: true };
  const factory: EngineFactory = {
    name: 'fake', canPlay: () => 'probably',
    create: () => ({
      currentTime: 0, duration: 60, paused: true, element: null,
      async attach(box: HTMLElement, stream: { id: string }) {
        if (stream.id === 'slides' && gone.slides) throw playerError(code, '404');
        box.append(document.createElement('video'));
      },
      play: async () => {}, pause() {}, seek() {}, destroy() {}, setVolume() {}, setMuted() {},
      getPlaybackRate: () => 1, setPlaybackRate() {},
    }) as never,
  };
  const player = new Player({ container: host, manifest: MANIFEST, engines: [factory], lang: 'en' });
  return { player, gone };
}
const notice = () => host.querySelector<HTMLElement>('[data-stream="slides"] .sa__missing');
const retry = () => notice()?.querySelector('button') ?? null;
const settle = () => new Promise((r) => setTimeout(r));

describe('a recorded video that is missing', () => {
  it('says so in its own box, not over the whole player', async () => {
    const { player } = setup();
    attachControls(player);
    await player.attach();
    expect(notice()?.querySelector('p')?.textContent).toBe('Could not be loaded: Slides');
    expect(retry()?.getAttribute('aria-label')).toBe('Try again: Slides');
    expect(host.querySelector<HTMLElement>('.sa__error')!.hidden).toBe(true);
    expect(host.querySelector('[data-stream="cam"] .sa__missing')).toBeNull();
    player.destroy();
  });

  it('also when the controls arrive later', async () => {
    const { player } = setup();
    await player.attach();
    attachControls(player);
    expect(notice()).not.toBeNull();
    player.destroy();
  });

  it('retrying does not touch playback, and can be done again if it fails', async () => {
    const { player, gone } = setup();
    attachControls(player);
    await player.attach();
    const play = vi.spyOn(player, 'play');
    const button = retry()!;
    button.focus();
    button.click();
    expect(button.getAttribute('aria-disabled')).toBe('true');
    await settle();
    expect(button.hasAttribute('aria-disabled')).toBe(false);
    expect(document.activeElement).toBe(button);

    gone.slides = false;
    button.click();
    await settle();
    expect(notice()).toBeNull();
    expect(document.activeElement).toBe(host);
    expect(play).not.toHaveBeenCalled();
    player.destroy();
  });

  it('offers no retry where it cannot help', async () => {
    const { player } = setup('engine/unsupported');
    attachControls(player);
    await player.attach();
    expect(notice()).not.toBeNull();
    expect(retry()).toBeNull();
    player.destroy();
  });

  it('goes with the videos', async () => {
    const { player, gone } = setup();
    attachControls(player);
    await player.attach();
    player.detach();
    expect(host.querySelector('.sa__missing')).toBeNull();
    gone.slides = false;
    await player.attach();
    expect(notice()).toBeNull();
    player.destroy();
  });
});
