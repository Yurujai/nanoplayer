// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Player, type Manifest } from '@sweetamp/core';
import { attachControls, type ControlBarOptions } from '../src/control-bar.js';
import { applyLayout } from '../src/layouts.js';
import { pipCorner } from '../src/pip-corner.js';
import '../src/strings.js';

const stream = (role: string, audio: boolean) => ({
  id: role, role, audio, sources: [{ src: `${role}.mp4`, type: 'video/mp4' }],
});
const TWO: Manifest = { id: 'x', streams: [stream('presenter', true), stream('presentation', false)] };
const ONE: Manifest = { id: 'y', streams: [stream('presenter', true)] };
const KEY = 'sweetamp:pip-corner';

const mounted: Player[] = [];

async function mount(options: ControlBarOptions = {}, manifest = TWO) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const player = new Player({ container: host, manifest, lang: 'en' });
  const controls = attachControls(player, options);
  await player.resolve();
  mounted.push(player);
  const entry = () => host.querySelector<HTMLElement>('[role="menuitem"][data-panel="pip-corner"]');
  const choose = (panel: string, option: string) => {
    if (!controls.settings.isOpen) controls.settings.open();
    host.querySelector<HTMLElement>(`[data-panel="${panel}"]`)!.click();
    [...host.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
      .find((el) => el.textContent?.includes(option))!.click();
  };
  return { host, player, menu: controls.settings, entry, choose };
}

beforeEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  pipCorner.reload();
});

afterEach(() => {
  for (const player of mounted.splice(0)) player.destroy();
  vi.restoreAllMocks();
});

describe('small video position', () => {
  it('starts bottom right, or where the integrator says', async () => {
    expect((await mount()).host.dataset['pipCorner']).toBe('bottom-right');
    expect((await mount({ pipCorner: 'top-left' })).host.dataset['pipCorner']).toBe('top-left');
  });

  it('is offered only while picture in picture is the layout', async () => {
    const { menu, entry, choose } = await mount();
    menu.open();
    expect(entry()).toBeNull();
    choose('layout', 'Picture in picture');
    expect(entry()?.getAttribute('aria-label')).toBe('Small video position: Bottom right');
    choose('layout', 'Side by side');
    expect(entry()).toBeNull();
  });

  it('is offered when the page itself applied the layout', async () => {
    const { host, menu, entry } = await mount();
    applyLayout(host, 'pip');
    menu.open();
    expect(entry()).not.toBeNull();
    expect(host.querySelector('[data-panel="layout"]')?.getAttribute('aria-label'))
      .toBe('Layout: Picture in picture');
  });

  it('does not exist with a single video', async () => {
    const { host, menu, entry } = await mount({}, ONE);
    applyLayout(host, 'pip');
    menu.open();
    expect(entry()).toBeNull();
    expect(host.dataset['pipCorner']).toBeUndefined();
  });

  it('what the viewer chooses is kept, reaches every player and beats the integrator', async () => {
    const first = await mount();
    const second = await mount({ pipCorner: 'top-left' });
    first.choose('layout', 'Picture in picture');
    first.choose('pip-corner', 'Top right');
    expect(first.host.dataset['pipCorner']).toBe('top-right');
    expect(second.host.dataset['pipCorner']).toBe('top-right');

    pipCorner.reload();
    expect((await mount({ pipCorner: 'bottom-left' })).host.dataset['pipCorner']).toBe('top-right');
  });

  it('ignores a stored value it does not know', async () => {
    localStorage.setItem(KEY, 'middle');
    expect((await mount({ pipCorner: 'top-left' })).host.dataset['pipCorner']).toBe('top-left');
  });

  it('works without storage, for as long as the page lasts', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
    const { host, choose } = await mount();
    choose('layout', 'Picture in picture');
    choose('pip-corner', 'Bottom left');
    expect(host.dataset['pipCorner']).toBe('bottom-left');
  });

  it('leaves nothing behind when the player goes', async () => {
    const { host, player } = await mount();
    player.destroy();
    pipCorner.set('top-left');
    expect(host.dataset['pipCorner']).toBeUndefined();
  });
});
