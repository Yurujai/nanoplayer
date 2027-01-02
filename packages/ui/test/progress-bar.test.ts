// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { strings, type Player } from '@sweetamp/core';
import { ProgressBar } from '../src/progress-bar.js';
import '../src/strings.js';

const t = strings.translator('en');

function bar(player: Partial<Player>) {
  const p = {
    duration: 600, currentTime: 0, phase: 'main', manifest: { id: 'x', streams: [] },
    toVisibleTime: (s: number) => s, toMediaTime: (s: number) => s, master: null,
    ...player,
  } as unknown as Player;
  const progress = new ProgressBar(document, p, t, () => {});
  document.body.appendChild(progress.row);
  const range = progress.row.querySelector<HTMLInputElement>('input')!;
  range.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 6 }) as DOMRect;
  const tip = progress.row.querySelector<HTMLElement>('.sa__tip')!;
  const hover = (x: number) => range.dispatchEvent(new PointerEvent('pointermove', { clientX: x }));
  return { progress, tip, hover };
}

beforeEach(() => { document.body.innerHTML = ''; });

describe('progress bar · time under the pointer', () => {
  it('shows without chapters too', () => {
    const { tip, hover } = bar({});
    hover(50);
    expect(tip.hidden).toBe(false);
    expect(tip.textContent).toBe('2:30');
    expect(tip.getAttribute('aria-hidden'), 'the slider already speaks the position').toBe('true');
  });

  it('adds the chapter when there are chapters', () => {
    const { progress, tip, hover } = bar({});
    progress.setMarkers('chapters', [{ start: 0, label: 'Welcome' }, { start: 300, label: 'Entropy' }]);
    hover(150);
    expect(tip.textContent).toBe('7:30 · Entropy');
  });

  it('live, says how far behind the edge that point is', () => {
    const { tip, hover } = bar({ manifest: { id: 'x', live: true, streams: [] }, dvrWindow: 120 } as never);
    hover(100);
    expect(tip.textContent).toBe('−1:00');
    hover(200);
    expect(tip.textContent).toBe('LIVE');
  });

  it('nothing while the duration is unknown, or live without a window to scrub', () => {
    const unknown = bar({ duration: 0 });
    unknown.hover(50);
    expect(unknown.tip.hidden).toBe(true);
    const live = bar({ manifest: { id: 'x', live: true, streams: [] }, dvrWindow: 0 } as never);
    live.hover(50);
    expect(live.tip.hidden).toBe(true);
  });
});

describe('progress bar · closing the label (WCAG 1.4.13)', () => {
  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

  it('Escape closes it wherever the focus is, until the pointer comes back', () => {
    const { progress, tip, hover } = bar({});
    hover(50);
    escape();
    expect(tip.hidden).toBe(true);
    hover(60);
    expect(tip.hidden, 'a small move does not bring it back').toBe(true);
    progress.row.dispatchEvent(new PointerEvent('pointerleave'));
    hover(60);
    expect(tip.hidden).toBe(false);
  });
});

describe('progress bar · thumbnails', () => {
  it('draws the sprite region for the media time under the pointer', () => {
    const asked: number[] = [];
    const { progress, tip, hover } = bar({ toMediaTime: (s: number) => s + 12 } as never);
    progress.setPreview({
      id: 'thumbs',
      imageAt: (t) => { asked.push(t); return { url: 'sheet.jpg', x: 160, y: 90, width: 160, height: 90 }; },
    });
    hover(50);
    expect(asked, 'media time, past the trim').toEqual([162]);
    const thumb = tip.querySelector<HTMLElement>('.sa__thumb')!;
    expect(thumb.style.backgroundImage).toContain('sheet.jpg');
    expect(thumb.style.backgroundPosition).toBe('-160px -90px');
    expect(thumb.style.width).toBe('160px');
    expect(tip.textContent).toBe('2:30');
  });

  it('without a picture yet, just the time', () => {
    const { progress, tip, hover } = bar({});
    progress.setPreview({ id: 'thumbs', imageAt: () => null });
    hover(50);
    expect(tip.querySelector('.sa__thumb')).toBeNull();
    expect(tip.textContent).toBe('2:30');
  });
});

describe('progress bar · remaining time', () => {
  it('counts down to the end when asked', () => {
    const { progress } = bar({ currentTime: 150 });
    progress.render();
    expect(progress.time.textContent).toBe('2:30 / 10:00');
    progress.remaining = true;
    progress.render();
    expect(progress.time.textContent).toBe('−7:30 / 10:00');
  });
});

describe('progress bar · one step from the keyboard or a screen reader', () => {
  const mount = (player: Record<string, unknown>) => {
    const seek = vi.fn();
    const onDrag = vi.fn();
    const p = { phase: 'main', manifest: { id: 'x', streams: [] }, currentTime: 100, duration: 3600,
      toVisibleTime: (s: number) => s, toMediaTime: (s: number) => s, master: null, seek, ...player } as unknown as Player;
    const progress = new ProgressBar(document, p, t, () => {}, onDrag);
    const range = progress.row.querySelector<HTMLInputElement>('input')!;
    progress.render();
    const move = (to: number) => {
      range.value = String(to);
      range.dispatchEvent(new Event('input'));
      range.dispatchEvent(new Event('change'));
    };
    return { range, seek, onDrag, move };
  };

  it('moves five seconds, whatever the length, and the spoken time changes', () => {
    const { range, seek, onDrag, move } = mount({});
    move(Number(range.value) + 0.001);
    expect(seek.mock.lastCall![0]).toBeCloseTo(105);
    expect(range.getAttribute('aria-valuetext')).toBe('1 minute and 45 seconds');
    expect(onDrag, 'the slider already speaks it').not.toHaveBeenCalled();
  });

  it('back too, and never before the start', () => {
    const { range, seek, move } = mount({ currentTime: 3, duration: 40 });
    move(Number(range.value) - 0.001);
    expect(seek).toHaveBeenLastCalledWith(0);
  });

  it('live, five seconds of the window', () => {
    const { range, seek, move } = mount({ manifest: { id: 'x', live: true, streams: [] }, liveStatus: 'live',
      dvrWindow: 100, behindLive: 50, liveEdge: 1000, atLiveEdge: false });
    move(Number(range.value) - 0.001);
    expect(seek.mock.lastCall![0]).toBeCloseTo(945);
  });

  it('dragging goes exactly where it is dropped, and asks to be announced', () => {
    const { range, seek, onDrag, move } = mount({ currentTime: 0, duration: 1000 });
    range.dispatchEvent(new Event('pointerdown'));
    move(0.001);
    expect(seek).toHaveBeenLastCalledWith(1);
    expect(onDrag).toHaveBeenCalledOnce();
  });
});

describe('progress bar · filled', () => {
  const buffered = { length: 1, start: () => 0, end: () => 20 };
  const mount = (over: object) => {
    let now = 0;
    const p = {
      duration: 30, get currentTime() { return now; }, phase: 'main', manifest: { id: 'x', streams: [] },
      toVisibleTime: (s: number) => s - 8, toMediaTime: (s: number) => s + 8, master: { buffered }, ...over,
    } as unknown as Player;
    const progress = new ProgressBar(document, p, t, () => {});
    document.body.appendChild(progress.row);
    return { progress, range: progress.row.querySelector<HTMLInputElement>('input')!, to: (s: number) => { now = s; } };
  };

  it('a press that moves nothing leaves it running', async () => {
    const { progress, range, to } = mount({});
    range.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 5));
    to(15);
    progress.render();
    expect(Number(range.value)).toBeCloseTo(0.5);
  });

  it('with a trim, what is loaded counts from the trim', () => {
    const { progress } = mount({});
    progress.render();
    expect(progress.row.innerHTML).toMatch(/40%|0\.4\b/);
  });
});
