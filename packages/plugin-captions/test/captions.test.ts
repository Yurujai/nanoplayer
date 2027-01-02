// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  create, type BarControlDecl, type EngineFactory, type Manifest, type Player, type SettingsChoiceDecl,
  type SettingsGroupDecl, type SettingsPanelDecl, type UiSlots,
} from '@sweetamp/core';
import '../src/index.js';
import { TrackChoice } from '../src/track-choice.js';
import { captionStyle, cssVariables, DEFAULT_STYLE } from '../src/style.js';

/** An engine that mounts a real `<video>` in its box and removes it on detach. */
const engines: EngineFactory[] = [{
  name: 'fake',
  canPlay: () => 'probably',
  create: () => {
    let video: HTMLVideoElement | null = null;
    return {
      get element() { return video; },
      async attach(box: HTMLElement) {
        video = document.createElement('video');
        box.appendChild(video);
      },
      destroy() { video?.remove(); video = null; },
      pause() {},
      setVolume() {},
      setMuted() {}, setPlaybackRate() {},
    } as never;
  },
}];

const lecture: Manifest = {
  id: 'lecture',
  streams: [{ id: 'cam', role: 'presenter', audio: true, sources: [{ src: 'cam.mp4', type: 'video/mp4' }] }],
  textTracks: [{ src: 'en.vtt', lang: 'en' }],
};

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

let page: HTMLElement;
beforeEach(() => {
  document.body.innerHTML = '';
  page = document.body;
  vi.stubGlobal('localStorage', memoryStorage());
  captionStyle.reload();
});

async function mount(): Promise<Player> {
  const host = document.createElement('div');
  page.appendChild(host);
  const player = create(host, { manifest: lecture, engines, registry: false });
  await player.resolve();
  await new Promise((r) => setTimeout(r, 0));
  await player.attach();
  return player;
}

const tracksIn = (player: Player) => player.master?.element?.querySelectorAll('track').length ?? 0;

describe('captions plugin', () => {
  it('puts the tracks on its own player, with two players sharing a stream id', async () => {
    const first = await mount();
    const second = await mount();
    expect(tracksIn(first)).toBe(1);
    expect(tracksIn(second), 'the second player got none').toBe(1);
  });

  it('mounts the tracks again after the player is detached and re-attached', async () => {
    const player = await mount();
    player.detach();
    await player.attach();
    expect(tracksIn(player)).toBe(1);
  });
});

/** Slots that keep what the plugin declares, so a test can drive it like the menu would. */
function fakeUi() {
  const panels: SettingsPanelDecl[] = [];
  const layer = document.createElement('div');
  const slots: UiSlots = {
    addBarControl: () => () => {},
    addSettingsPanel: (p) => { panels.push(p); return () => {}; },
    addTimelineMarkers: () => () => {},
    addOverlay: () => ({ element: layer, remove: () => layer.remove() }),
    refresh: () => {},
  };
  const group = () => panels.find((p): p is SettingsGroupDecl => 'panels' in p)!;
  const choice = (id: string) => group().panels.find((p) => p.id === id)!;
  return { slots, layer, group, choice, panels };
}

async function mountWithUi() {
  const player = await mount();
  const ui = fakeUi();
  player.setUi(ui.slots);
  return ui;
}

describe('caption style', () => {
  it('writes no variables by default, so a site theme still applies', () => {
    expect(Object.values(cssVariables({ ...DEFAULT_STYLE })).every((v) => v === null)).toBe(true);
  });

  it('keeps the default background colour when only the opacity changes', () => {
    const vars = cssVariables({ ...DEFAULT_STYLE, opacity: '50' });
    expect(vars['--sa-cue-bg']).toBe('rgba(0,0,0,0.5)');
  });

  it('offers every setting in one group with a reset', async () => {
    const ui = await mountWithUi();
    expect(ui.group().panels.map((p) => p.id))
      .toEqual(['size', 'color', 'background', 'opacity', 'font', 'edge']);
    expect(ui.group().onReset).toBeTypeOf('function');
    expect(ui.choice('color').options.map((o) => o.label)).toContain('Yellow');
  });

  it('applies a choice to the captions layer', async () => {
    const ui = await mountWithUi();
    ui.choice('size').onSelect('150');
    ui.choice('color').onSelect('yellow');
    expect(ui.layer.style.getPropertyValue('--sa-cue-scale')).toBe('1.5');
    expect(ui.layer.style.getPropertyValue('--sa-cue-color')).toBe('rgb(255,255,0)');
    expect(ui.choice('size').getValue()).toBe('150');
  });

  it('reset clears the variables again', async () => {
    const ui = await mountWithUi();
    ui.choice('edge').onSelect('outline');
    ui.group().onReset?.();
    expect(ui.layer.style.getPropertyValue('--sa-cue-edge')).toBe('');
  });

  it('one choice reaches every player on the page', async () => {
    const first = await mountWithUi();
    const second = await mountWithUi();
    first.choice('font').onSelect('mono');
    expect(second.layer.style.getPropertyValue('--sa-cue-font')).toContain('monospace');
  });

  it('is remembered between visits', async () => {
    (await mountWithUi()).choice('size').onSelect('200');
    captionStyle.reload();
    const ui = await mountWithUi();
    expect(ui.layer.style.getPropertyValue('--sa-cue-scale')).toBe('2');
  });

  it('ignores stored values it does not know', () => {
    localStorage.setItem('sweetamp:caption-style', JSON.stringify({ size: '9000', color: 'red' }));
    captionStyle.reload();
    expect(captionStyle.get()).toEqual({ ...DEFAULT_STYLE, color: 'red' });
  });

  it('still works when storage throws', async () => {
    const blocked = () => { throw new Error('blocked'); };
    vi.stubGlobal('localStorage', { ...memoryStorage(), getItem: blocked, setItem: blocked });
    const ui = await mountWithUi();
    ui.choice('color').onSelect('cyan');
    expect(ui.layer.style.getPropertyValue('--sa-cue-color')).toBe('rgb(0,255,255)');
  });
});

describe('text descriptions', () => {
  // happy-dom builds a new TextTrack on every read of `track`; a browser keeps one.
  const original = Object.getOwnPropertyDescriptor(HTMLTrackElement.prototype, 'track')!;
  beforeEach(() => {
    const tracks = new WeakMap<HTMLTrackElement, TextTrack>();
    Object.defineProperty(HTMLTrackElement.prototype, 'track', {
      configurable: true,
      get(this: HTMLTrackElement) {
        if (!tracks.has(this)) tracks.set(this, original.get!.call(this));
        return tracks.get(this);
      },
    });
  });
  afterEach(() => { Object.defineProperty(HTMLTrackElement.prototype, 'track', original); });

  const withDescriptions: Manifest = {
    ...lecture,
    textTracks: [
      { src: 'en.vtt', lang: 'en' },
      { src: 'en-desc.vtt', lang: 'en', kind: 'descriptions', label: 'English descriptions' },
      { src: 'chapters.vtt', lang: 'en', kind: 'chapters' },
    ],
  };

  async function mountWith(manifest: Manifest) {
    const host = document.createElement('div');
    page.appendChild(host);
    const player = create(host, { manifest, engines, registry: false });
    await player.resolve();
    await new Promise((r) => setTimeout(r, 0));
    await player.attach();
    const panels: SettingsPanelDecl[] = [];
    const overlays = new Map<string, HTMLElement>();
    const bar: string[] = [];
    const buttons = new Map<string, BarControlDecl>();
    player.setUi({
      addBarControl: (c) => { bar.push(c.id); buttons.set(c.id, c); return () => {}; },
      addSettingsPanel: (p) => { panels.push(p); return () => {}; },
      addTimelineMarkers: () => () => {},
      addOverlay: (d) => {
        const el = document.createElement('div');
        overlays.set(d.id, el);
        return { element: el, remove: () => el.remove() };
      },
      refresh: () => {},
    });
    const panel = (id: string) => panels.find((p) => p.id === id) as SettingsChoiceDecl | undefined;
    return { player, panel, overlays, bar, buttons };
  }

  /** Makes a mounted track report these cues as showing, as the browser would. */
  function showCues(player: Player, kind: string, texts: string[]) {
    const el = player.master!.element!.querySelector<HTMLTrackElement>(`track[kind="${kind}"]`)!;
    const cues = texts.map((text) => ({ text }));
    Object.defineProperty(el.track, 'activeCues', { configurable: true, get: () => cues });
    el.track.dispatchEvent(new Event('cuechange'));
  }

  it('are not offered as subtitles, and neither are chapter tracks', async () => {
    const { panel } = await mountWith(withDescriptions);
    expect(panel('captions')!.options.map((o) => o.value)).toEqual(['__off__', 'en']);
  });

  it('subtitles say their language too, whatever the page is in', async () => {
    const { player, panel, overlays } = await mountWith(withDescriptions);
    panel('captions')!.onSelect('en');
    showCues(player, 'subtitles', ['Good morning.']);
    expect(overlays.get('captions')!.textContent).toBe('Good morning.');
    expect(overlays.get('captions')!.lang).toBe('en');
  });

  it('have a panel of their own', async () => {
    const { panel } = await mountWith(withDescriptions);
    const descriptions = panel('descriptions')!;
    expect(descriptions.label).toBe('Audio description');
    expect(descriptions.options.map((o) => o.label)).toEqual(['Off', 'English descriptions']);
    expect(descriptions.getValue()).toBe('__off__');
  });

  it('once chosen, each description is read out through a live region and never drawn', async () => {
    const { player, panel, overlays } = await mountWith(withDescriptions);
    panel('descriptions')!.onSelect('en');
    showCues(player, 'descriptions', ['A graph of pressure against volume.']);
    const region = overlays.get('descriptions')!.querySelector('[aria-live]')!;
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.textContent).toBe('A graph of pressure against volume.');
    expect(region.lang, 'read with the voice of its language').toBe('en');
    expect(region.className, 'visually hidden').toBe('sa__sr');
    expect(overlays.get('captions')!.textContent, 'not mixed into the captions').toBe('');
  });

  it('turn on and off from the bar, as near as play', async () => {
    const { player, panel, buttons, overlays } = await mountWith(withDescriptions);
    const button = buttons.get('descriptions')!;
    expect(button.pressed!()).toBe(false);
    button.onActivate();
    expect(button.pressed!()).toBe(true);
    expect(panel('descriptions')!.getValue()).toBe('en');
    showCues(player, 'descriptions', ['A graph.']);
    expect(overlays.get('descriptions')!.textContent).toBe('A graph.');
    button.onActivate();
    expect(button.pressed!()).toBe(false);
  });

  it('leave the bar to a recorded description when the media brings one', async () => {
    const { player, buttons } = await mountWith(withDescriptions);
    expect(buttons.get('descriptions')!.available!()).toBe(true);
    vi.spyOn(player, 'audioTracks', 'get').mockReturnValue([{ id: '1', label: '', lang: 'en', describes: true }]);
    expect(buttons.get('descriptions')!.available!()).toBe(false);
  });

  describe('with a voice in the browser', () => {
    let said: SpeechSynthesisUtterance[];
    let voices: unknown[];
    let loaded: () => void;
    const synth = { getVoices: () => voices, addEventListener: (_: string, fn: () => void) => { loaded = fn; }, removeEventListener: () => {}, speak: (u: SpeechSynthesisUtterance) => { if (u.text) said.push(u); }, cancel: vi.fn() };
    beforeEach(() => {
      said = [];
      voices = [{}];
      synth.cancel.mockClear();
      vi.stubGlobal('speechSynthesis', synth);
      (window as never as Record<string, unknown>)['speechSynthesis'] = synth;
      vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
    });
    afterEach(() => {
      delete (window as never as Record<string, unknown>)['speechSynthesis'];
      vi.unstubAllGlobals();
    });

    async function playing(manifest = withDescriptions) {
      const mounted = await mountWith(manifest);
      vi.spyOn(mounted.player, 'paused', 'get').mockReturnValue(false);
      return mounted;
    }

    it('are spoken in their language, and not left to the screen reader too', async () => {
      const { player, buttons, overlays } = await playing();
      buttons.get('descriptions')!.onActivate();
      showCues(player, 'descriptions', ['A graph of\npressure.']);
      expect(said.map((u) => [u.text, u.lang])).toEqual([['A graph of pressure.', 'en']]);
      expect(overlays.get('descriptions')!.textContent).toBe('');
    });

    it('stop with the video and when turned off', async () => {
      const { player, buttons } = await playing();
      buttons.get('descriptions')!.onActivate();
      synth.cancel.mockClear();
      player.bus.emit('pause', { at: 1 });
      expect(synth.cancel).toHaveBeenCalledTimes(1);
      buttons.get('descriptions')!.onActivate();
      expect(synth.cancel).toHaveBeenCalledTimes(2);
    });

    it('the video goes quieter meanwhile, without touching the viewer\'s volume', async () => {
      const { player, buttons } = await playing();
      player.setVolume(0.5);
      const set = vi.spyOn(player.master!, 'setVolume');
      buttons.get('descriptions')!.onActivate();
      showCues(player, 'descriptions', ['First.']);
      expect(set).toHaveBeenLastCalledWith(0.1);
      expect(player.volume).toBe(0.5);
      player.setVolume(1);
      expect(set, 'changed while it speaks').toHaveBeenLastCalledWith(0.2);
      showCues(player, 'descriptions', ['Second.']);
      said[0]!.onend!({} as never);
      expect(set, 'another one follows').toHaveBeenLastCalledWith(0.2);
      said[1]!.onend!({} as never);
      expect(set).toHaveBeenLastCalledWith(1);
    });

    it('a sentence is never hurried nor cut: the last one to come waits its turn', async () => {
      const { player, buttons } = await playing();
      buttons.get('descriptions')!.onActivate();
      for (const text of ['First.', 'Second.', 'Third.']) showCues(player, 'descriptions', [text]);
      expect(said.map((u) => u.text)).toEqual(['First.']);
      expect(said[0]!.rate, 'the speed of the device').toBeUndefined();
      said[0]!.onend!({} as never);
      expect(said.map((u) => u.text)).toEqual(['First.', 'Third.']);
    });

    it('a seek drops what was being said and what waited', async () => {
      const { player, buttons } = await playing();
      buttons.get('descriptions')!.onActivate();
      for (const text of ['First.', 'Second.']) showCues(player, 'descriptions', [text]);
      player.bus.emit('seek:start', { from: 1, to: 9 });
      said[0]!.onend!({} as never);
      expect(said.map((u) => u.text)).toEqual(['First.']);
      showCues(player, 'descriptions', ['Third.']);
      expect(said.at(-1)!.text).toBe('Third.');
    });

    it('US English avoids the joke voices of a Mac', async () => {
      const samantha = { name: 'Samantha', lang: 'en-US' };
      voices = [{ name: 'Albert', lang: 'en-US' }, samantha];
      const { player, buttons } = await playing();
      buttons.get('descriptions')!.onActivate();
      showCues(player, 'descriptions', ['First.']);
      expect(said[0]!.voice).toBe(samantha);
    });

    it('voices that load late still say the cue on screen, once', async () => {
      voices = [];
      const { player, buttons, overlays } = await playing();
      buttons.get('descriptions')!.onActivate();
      showCues(player, 'descriptions', ['First.']);
      expect(said).toEqual([]);
      expect(overlays.get('descriptions')!.textContent, 'the screen reader has it').toBe('First.');
      voices = [{}];
      loaded();
      loaded();
      expect(said.map((u) => u.text)).toEqual(['First.']);
    });

    it('the volume comes back on a pause', async () => {
      const { player, buttons } = await playing();
      const set = vi.spyOn(player.master!, 'setVolume');
      buttons.get('descriptions')!.onActivate();
      showCues(player, 'descriptions', ['First.']);
      player.bus.emit('pause', { at: 1 });
      expect(set).toHaveBeenLastCalledWith(1);
    });

    it('subtitles are read aloud only when asked, turning them on if needed', async () => {
      const { player, panel, overlays } = await playing();
      panel('captions')!.onSelect('en');
      showCues(player, 'subtitles', ['First']);
      expect(said).toEqual([]);
      panel('captions')!.onSelect('__off__');
      panel('spoken-captions')!.onSelect('on');
      expect(panel('captions')!.getValue()).toBe('en');
      said.at(-1)?.onend!({} as never);
      showCues(player, 'subtitles', ['Second']);
      expect(said.at(-1)!.text).toBe('Second');
      expect(overlays.get('captions')!.textContent, 'and still drawn').toBe('Second');
      said = [];
      panel('spoken-captions')!.onSelect('__off__');
      showCues(player, 'subtitles', ['Third']);
      expect(said).toEqual([]);
    });
  });

  it('without speech in the browser there is no offer to read subtitles', async () => {
    const { panel } = await mountWith(withDescriptions);
    expect(panel('spoken-captions')).toBeUndefined();
  });

  it('read nothing while off', async () => {
    const { player, overlays } = await mountWith(withDescriptions);
    showCues(player, 'descriptions', ['A graph of pressure against volume.']);
    expect(overlays.get('descriptions')!.textContent).toBe('');
  });

  it('the lecture\'s captions are not drawn over the intro', async () => {
    const { player, panel, overlays } = await mountWith(withDescriptions);
    const phase = vi.spyOn(player, 'phase', 'get').mockReturnValue('intro');
    panel('captions')!.onSelect('en');
    showCues(player, 'subtitles', ['First subtitle']);
    expect(overlays.get('captions')!.textContent).toBe('');
    phase.mockReturnValue('main');
    player.bus.emit('chain:phase', { from: 'intro', to: 'main', skipped: false });
    expect(overlays.get('captions')!.textContent).toBe('First subtitle');
  });

  it('the button shows its state by form: filled when on, outlined when off', async () => {
    const host = document.createElement('div');
    page.appendChild(host);
    const player = create(host, { manifest: lecture, engines, registry: false });
    await player.resolve();
    await new Promise((r) => setTimeout(r, 0));
    let icon: (() => string) | undefined;
    let activate: (() => void) | undefined;
    player.setUi({
      addBarControl: (c) => { icon = c.icon as () => string; activate = c.onActivate; return () => {}; },
      addSettingsPanel: () => () => {}, addTimelineMarkers: () => () => {}, addTimelinePreview: () => () => {},
      addOverlay: () => ({ element: document.createElement('div'), remove: () => {} }),
      addPanel: () => ({ element: document.createElement('div'), isOpen: false, remove: () => {} }),
      refresh: () => {},
    });
    expect(icon!()).toContain('fill="none"');
    activate!();
    expect(icon!()).toContain('fill-rule="evenodd"');
    expect(icon!()).not.toContain('fill="none"');
  });

  it('a video with only descriptions gets no captions button', async () => {
    const { panel, bar } = await mountWith({
      ...lecture,
      textTracks: [{ src: 'en-desc.vtt', lang: 'en', kind: 'descriptions' }],
    });
    expect(bar).not.toContain('captions');
    expect(panel('captions')).toBeUndefined();
    expect(panel('descriptions')).toBeDefined();
  });
});

describe('two tracks in the same language', () => {
  const defs = [{ src: 'plain.vtt', lang: 'es' }, { src: 'deaf.vtt', lang: 'es', kind: 'captions' as const }];

  it('each can be chosen, and only that one is ticked', async () => {
    // happy-dom ignores `mode`.
    const modes = new WeakMap<object, { mode: string; activeCues: never[]; addEventListener(): void; removeEventListener(): void }>();
    vi.spyOn(HTMLTrackElement.prototype, 'track', 'get').mockImplementation(function (this: object) {
      if (!modes.has(this)) modes.set(this, { mode: '', activeCues: [], addEventListener() {}, removeEventListener() {} });
      return modes.get(this) as never;
    });
    const host = page.appendChild(document.createElement('div'));
    const player = create(host, { manifest: { ...lecture, textTracks: defs }, engines, registry: false });
    await player.resolve();
    await player.attach();
    const ui = fakeUi();
    player.setUi(ui.slots);
    const menu = ui.panels.find((p): p is SettingsChoiceDecl => 'options' in p)!;
    const values = menu.options.map((o) => o.value);
    expect(new Set(values).size).toBe(3);
    menu.onSelect(values[2]!);
    expect(menu.getValue()).toBe(values[2]);
    const [plain, deaf] = player.master!.element!.querySelectorAll('track');
    expect(deaf!.track.mode).toBe('hidden');
    expect(plain!.track.mode).toBe('disabled');
    vi.restoreAllMocks();
  });

  it('the language alone still names the first', () => {
    expect(new TrackChoice(defs, () => {}).keys).toEqual(['es', 'es#1']);
  });
});
