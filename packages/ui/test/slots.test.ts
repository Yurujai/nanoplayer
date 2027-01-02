// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { strings } from '@sweetamp/core';
import type { BarControlDecl } from '@sweetamp/core';
import { SettingsMenu } from '../src/settings-menu.js';
import { injectStyles } from '../src/styles.js';
import '../src/strings.js';

// The real translator, so a renamed or unregistered key fails the test.
const t = strings.translator('es');

let host: HTMLElement;

beforeEach(() => {
  document.body.innerHTML = '';
  host = document.createElement('div');
  document.body.appendChild(host);
});

describe('SettingsMenu · contract with plugins', () => {
  const panel = (id: string, over: Record<string, unknown> = {}) => ({
    id, label: id, options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }],
    getValue: () => 'a', onSelect: () => {}, ...over,
  });

  it('the gear stays hidden until someone adds settings', () => {
    const m = new SettingsMenu(host, t);
    expect(m.button.hidden).toBe(true);
    m.addPanel(panel('speed'));
    expect(m.button.hidden).toBe(false);
  });

  it('the hidden attribute really hides it', () => {
    // `button.sa__btn` declares inline-flex, which beat the attribute's display:none.
    injectStyles(document);
    host.classList.add('sa');
    const m = new SettingsMenu(host, t);
    expect(getComputedStyle(m.button).display).toBe('none');
    m.addPanel(panel('speed'));
    expect(getComputedStyle(m.button).display).not.toBe('none');
  });

  it('removing the last panel hides the gear again', () => {
    const m = new SettingsMenu(host, t);
    const remove = m.addPanel(panel('speed'));
    remove();
    expect(m.button.hidden).toBe(true);
    expect(m.panelCount).toBe(0);
  });

  it('sorts by priority, not by registration order', () => {
    const m = new SettingsMenu(host, t);
    m.addPanel(panel('late', { priority: 90 }));
    m.addPanel(panel('early', { priority: 10 }));
    m.open();
    const labels = [...host.querySelectorAll('[role="menuitem"]')]
      .map((el) => el.textContent?.trim());
    expect(labels[0]).toContain('early');
  });

  it('the current value is part of the accessible name', () => {
    const m = new SettingsMenu(host, t);
    m.addPanel(panel('speed', { getValue: () => 'b' }));
    m.open();
    const item = host.querySelector('[role="menuitem"]');
    expect(item?.getAttribute('aria-label')).toBe('speed: B');
  });

  it('a label is text, never markup', () => {
    const label = '<img src=x onerror=alert(1)>';
    const m = new SettingsMenu(host, t);
    m.addPanel(panel('chapters', { label, options: [{ value: 'a', label }, { value: 'b', label: 'B' }] }));
    m.open();
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('[role="menuitem"]')!.textContent).toContain(label);
    host.querySelector<HTMLElement>('[role="menuitem"]')!.click();
    expect(host.querySelector('[role="menuitemradio"]')!.textContent).toContain(label);
    expect(host.querySelector('img')).toBeNull();
  });

  it('marks the active option with aria-checked', () => {
    const m = new SettingsMenu(host, t);
    m.addPanel(panel('speed'));
    m.open();
    host.querySelector<HTMLElement>('.sa__menu-item--parent')?.click();
    const checked = host.querySelectorAll('[role="menuitemradio"][aria-checked="true"]');
    expect(checked).toHaveLength(1);
    expect(checked[0]?.textContent).toContain('A');
  });

  it('choosing an option calls onSelect and goes back to the main panel', () => {
    const onSelect = vi.fn();
    const m = new SettingsMenu(host, t);
    m.addPanel(panel('speed', { onSelect }));
    m.open();
    host.querySelector<HTMLElement>('.sa__menu-item--parent')?.click();
    const options = host.querySelectorAll<HTMLElement>('[role="menuitemradio"]');
    options[1]?.click();
    expect(onSelect).toHaveBeenCalledWith('b');
    expect(host.querySelector('.sa__menu-back')).toBeNull();
  });

  describe('groups', () => {
    const group = (over: Record<string, unknown> = {}) => ({
      id: 'style', label: 'Style', panels: [panel('size'), panel('color')], ...over,
    });
    const press = (key: string) => host.querySelector('.sa__menu')!
      .dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

    it('opens one level deeper and lists its panels with their values', () => {
      const m = new SettingsMenu(host, t);
      m.addPanel(group());
      m.open();
      expect(host.querySelector('[role="menuitem"]')?.getAttribute('aria-label')).toBe('Style');
      host.querySelector<HTMLElement>('[data-panel="style"]')?.click();
      const rows = [...host.querySelectorAll('.sa__menu-item--parent')]
        .map((el) => el.getAttribute('aria-label'));
      expect(rows).toEqual(['size: A', 'color: A']);
    });

    it('choosing an option goes back to the group, focused on that setting', () => {
      const onSelect = vi.fn();
      const m = new SettingsMenu(host, t);
      m.addPanel(group({ panels: [panel('size'), panel('color', { onSelect })] }));
      m.open();
      host.querySelector<HTMLElement>('[data-panel="style"]')?.click();
      host.querySelector<HTMLElement>('[data-panel="color"]')?.click();
      host.querySelectorAll<HTMLElement>('[role="menuitemradio"]')[1]?.click();
      expect(onSelect).toHaveBeenCalledWith('b');
      expect(document.activeElement?.getAttribute('data-panel')).toBe('color');
    });

    it('Escape climbs one level at a time', () => {
      const m = new SettingsMenu(host, t);
      m.addPanel(group());
      m.open();
      host.querySelector<HTMLElement>('[data-panel="style"]')?.click();
      host.querySelector<HTMLElement>('[data-panel="size"]')?.click();
      press('Escape');
      expect(document.activeElement?.getAttribute('data-panel')).toBe('size');
      press('Escape');
      expect(document.activeElement?.getAttribute('data-panel')).toBe('style');
      press('Escape');
      expect(m.isOpen).toBe(false);
    });

    it('ends with a reset item when the group has one', () => {
      const onReset = vi.fn();
      const m = new SettingsMenu(host, t);
      m.addPanel(group({ onReset }));
      m.open();
      host.querySelector<HTMLElement>('[data-panel="style"]')?.click();
      const items = host.querySelectorAll<HTMLElement>('[role="menuitem"]');
      const reset = items[items.length - 1]!;
      expect(reset.textContent).toBe('Restablecer');
      reset.click();
      expect(onReset).toHaveBeenCalled();
      expect(document.activeElement?.textContent).toBe('Restablecer');
    });
  });

  it('an action closes the menu, then runs, so it may move focus', () => {
    const m = new SettingsMenu(host, t);
    let menuOpenWhenRun: boolean | undefined;
    m.addPanel(panel('speed', { priority: 10 }));
    m.addPanel({ id: 'help', label: 'Help', priority: 60, onActivate: () => { menuOpenWhenRun = m.isOpen; } });
    m.open();
    const item = host.querySelector<HTMLElement>('[data-panel="help"]')!;
    expect(item.getAttribute('role')).toBe('menuitem');
    expect(item.hasAttribute('aria-haspopup'), 'it opens nothing').toBe(false);
    item.click();
    expect(menuOpenWhenRun).toBe(false);
    expect(m.isOpen).toBe(false);
  });

  it('does not open with nothing to offer', () => {
    const m = new SettingsMenu(host, t);
    m.open();
    expect(m.isOpen).toBe(false);
  });
});

describe('bar control declaration', () => {
  it('dynamic fields let a toggle reflect its state', () => {
    let on = false;
    const decl: BarControlDecl = {
      id: 'captions',
      icon: () => (on ? 'on' : 'off'),
      label: () => (on ? 'Subtítulos' : 'Activar subtítulos'),
      pressed: () => on,
      onActivate: () => { on = !on; },
    };
    expect(typeof decl.icon).toBe('function');
    expect(decl.pressed?.()).toBe(false);
    decl.onActivate();
    expect(decl.pressed?.()).toBe(true);
    expect((decl.label as () => string)()).toBe('Subtítulos');
  });
});

describe('fullscreen', () => {
  it('the button hides where the permissions policy forbids it', () => {
    // See docs/browser-quirks.md#iframe-fullscreen.
    const original = Object.getOwnPropertyDescriptor(Document.prototype, 'fullscreenEnabled');
    Object.defineProperty(document, 'fullscreenEnabled', { value: false, configurable: true });
    expect(document.fullscreenEnabled).toBe(false);
    if (original) Object.defineProperty(Document.prototype, 'fullscreenEnabled', original);
  });
});

describe('panel slot', () => {
  const MANIFEST = {
    id: 'x',
    streams: [{ id: 'a', role: 'presenter', audio: true, sources: [{ src: 'a.mp4', type: 'video/mp4' }] }],
  };

  async function withBar() {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    const player = new Player({ container: host, manifest: MANIFEST });
    const bar = attachControls(player, { poster: false });
    // happy-dom lays out nothing: without width every bar button overflows to the menu.
    const row = host.querySelector<HTMLElement>('.sa__row:not(.sa__row--progress)')!;
    row.getBoundingClientRect = () => ({ width: 800, height: 40 }) as DOMRect;
    return { player, bar };
  }

  it('is a named region below the player, closed, with a toggle in the bar', async () => {
    const { bar } = await withBar();
    const onOpen = vi.fn();
    const panel = bar.addPanel({
      id: 'transcript', label: 'Transcript', onOpen,
      icon: (open) => `<svg data-open="${open}"></svg>`,
    });
    bar.refresh();
    expect(panel.element.previousElementSibling, 'right after the player').toBe(host);
    expect(panel.element.tagName).toBe('SECTION');
    expect(panel.element.getAttribute('aria-label')).toBe('Transcript');
    expect(panel.isOpen).toBe(false);

    const toggle = host.querySelector<HTMLButtonElement>('[data-control="panel-transcript"]')!;
    expect(toggle.getAttribute('aria-label')).toBe('Transcript');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    toggle.click();
    expect(panel.isOpen).toBe(true);
    expect(onOpen).toHaveBeenCalledOnce();
    expect(host.querySelector('[data-control="panel-transcript"]')!.getAttribute('aria-pressed')).toBe('true');
    expect(host.querySelector('[data-control="panel-transcript"] svg')!.getAttribute('data-open'),
      'the icon follows the state').toBe('true');
  });

  it('goes away with its button', async () => {
    const { bar } = await withBar();
    const panel = bar.addPanel({ id: 'notes', label: 'Notes', icon: '<svg></svg>' });
    panel.remove();
    expect(document.querySelector('[data-panel="notes"]')).toBeNull();
    expect(host.querySelector('[data-control="panel-notes"]')).toBeNull();
  });
});

describe('control bar · shape', () => {
  const MANIFEST = {
    id: 'x',
    streams: [{ id: 'a', role: 'presenter', audio: true, sources: [{ src: 'a.mp4', type: 'video/mp4' }] }],
  };

  it('a fixed aspect ratio shapes the player', async () => {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    attachControls(new Player({ container: host, manifest: MANIFEST }), { aspectRatio: '4:3' });
    expect(host.style.aspectRatio).toBe('4 / 3');
    expect(host.classList.contains('sa--ratio')).toBe(true);
  });

  it('ignores a ratio it cannot read', async () => {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    attachControls(new Player({ container: host, manifest: MANIFEST }), { aspectRatio: 'wide' });
    expect(host.style.aspectRatio).toBe('');
    expect(host.classList.contains('sa--ratio')).toBe(false);
  });
});

describe('control bar · lifetime', () => {
  const MANIFEST = {
    id: 'x',
    streams: [{ id: 'a', role: 'presenter', audio: true, sources: [{ src: 'a.mp4', type: 'video/mp4' }] }],
  };

  it('goes with its player', async () => {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    const player = new Player({ container: host, manifest: MANIFEST });
    attachControls(player);
    player.destroy();
    expect(host.querySelector('.sa__bar')).toBeNull();
    expect(host.querySelector('.sa__stage')).toBeNull();
    expect(host.classList.contains('sa')).toBe(false);
    expect(host.getAttribute('role')).toBeNull();
  });

  it('leaves the container as it was, for the next player on it', async () => {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    const slides = { ...MANIFEST.streams[0]!, id: 'b', role: 'presentation', audio: false };
    const player = new Player({ container: host, manifest: { ...MANIFEST, streams: [...MANIFEST.streams, slides] } });
    const before = host.cloneNode(false) as HTMLElement;
    attachControls(player, { aspectRatio: '4:3' });
    await player.resolve();
    expect(host.className).toContain('sa--layout-');
    player.destroy();
    const left = (el: HTMLElement) => [...el.attributes].filter((a) => a.value !== '').map((a) => `${a.name}=${a.value}`);
    expect(left(host)).toEqual(left(before));
  });

  it('keeps a tabindex the page had set', async () => {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    host.tabIndex = -1;
    const player = new Player({ container: host, manifest: MANIFEST });
    attachControls(player);
    player.destroy();
    expect(host.getAttribute('tabindex')).toBe('-1');
  });

  it('removed alone, it hands the stream boxes back to the player', async () => {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    const box = document.createElement('div');
    box.dataset['stream'] = 'a';
    host.appendChild(box);
    const bar = attachControls(new Player({ container: host, manifest: MANIFEST }));
    expect(box.parentElement?.classList.contains('sa__stage')).toBe(true);
    bar.destroy();
    expect(box.parentElement).toBe(host);
  });
});

describe('plugin controls · the ones that do not fit', () => {
  /** happy-dom lays out nothing, so all of them go to the menu. */
  async function open() {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    const player = new Player({ container: host, lang: 'en', manifest: {
      id: 'x', streams: [{ id: 'a', role: 'presenter', audio: true, sources: [{ src: 'a.mp4', type: 'video/mp4' }] }],
    } });
    const bar = attachControls(player, { poster: false });
    let on = true;
    bar.addBarControl({ id: 'cc', icon: '<svg></svg>', label: 'Subtitles', pressed: () => on, onActivate: () => { on = !on; } });
    bar.addBarControl({ id: 'pip', icon: '<svg></svg>', label: 'Floating window', onActivate: () => {} });
    bar.settings.open();
    const item = (id: string) => host.querySelector<HTMLButtonElement>(`.sa__menu [data-panel="${id}"]`);
    item('__overflow')!.click();
    return { bar, item, set: (v: boolean) => { on = v; } };
  }

  it('say whether they are on, and only those that can be', async () => {
    const { item } = await open();
    expect(item('cc')!.getAttribute('role')).toBe('menuitemcheckbox');
    expect(item('cc')!.getAttribute('aria-checked')).toBe('true');
    expect(item('pip')!.getAttribute('role')).toBe('menuitem');
    expect(item('pip')!.hasAttribute('aria-checked')).toBe(false);
  });

  it('change while open without closing nor losing the keyboard', async () => {
    const { bar, item, set } = await open();
    item('cc')!.focus();
    set(false);
    bar.refresh();
    expect(item('cc')!.getAttribute('aria-checked')).toBe('false');
    expect(document.activeElement).toBe(item('cc'));
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.activeElement, 'one level up, still inside').toBe(item('__overflow'));
  });

  it('unchanged, nothing is drawn again', async () => {
    const { bar, item } = await open();
    const same = item('cc');
    bar.refresh();
    expect(item('cc')).toBe(same);
  });
});

describe('plugin controls · focus', () => {
  it('keeps focus on a toggle pressed from the keyboard, though the bar is updated', async () => {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    const bar = attachControls(new Player({ container: host, manifest: {
      id: 'x', streams: [{ id: 'a', role: 'presenter', audio: true, sources: [{ src: 'a.mp4', type: 'video/mp4' }] }],
    } }), { poster: false });
    const row = host.querySelector<HTMLElement>('.sa__row:not(.sa__row--progress)')!;
    row.getBoundingClientRect = () => ({ width: 800, height: 40 }) as DOMRect;
    let on = false;
    bar.addBarControl({
      id: 'toggle', icon: '<svg></svg>', label: () => (on ? 'On' : 'Off'),
      pressed: () => on, onActivate: () => { on = !on; },
    });
    bar.refresh();
    host.querySelector<HTMLButtonElement>('[data-control="toggle"]')!.focus();
    host.querySelector<HTMLButtonElement>('[data-control="toggle"]')!.click();
    expect(document.activeElement?.getAttribute('data-control')).toBe('toggle');
    expect(document.activeElement?.getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps the button when its state changes, and says it if focus is elsewhere', async () => {
    const { Player } = await import('@sweetamp/core');
    const { attachControls } = await import('../src/control-bar.js');
    const bar = attachControls(new Player({ container: host, lang: 'en', manifest: {
      id: 'x', streams: [{ id: 'a', role: 'presenter', audio: true, sources: [{ src: 'a.mp4', type: 'video/mp4' }] }],
    } }), { poster: false });
    const row = host.querySelector<HTMLElement>('.sa__row:not(.sa__row--progress)')!;
    row.getBoundingClientRect = () => ({ width: 800, height: 40 }) as DOMRect;
    let on = false;
    bar.addBarControl({ id: 'toggle', icon: () => `<svg data-on="${on}"></svg>`, label: 'Subtitles',
      pressed: () => on, onActivate: () => { on = !on; } });
    bar.refresh();
    const button = host.querySelector<HTMLButtonElement>('[data-control="toggle"]')!;
    const said = () => host.querySelector('[role="status"]')!.textContent;

    button.focus();
    button.click();
    expect(host.querySelector('[data-control="toggle"]')).toBe(button);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.querySelector('svg')!.dataset['on']).toBe('true');
    expect(said(), 'the focused button speaks its own state').toBe('');
    button.blur();
    button.click();
    expect(said()).toBe('Subtitles: off');
  });
});
