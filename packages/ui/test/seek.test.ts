import { describe, expect, it, vi } from 'vitest';
import type { Player } from '@sweetamp/core';
import { seekBy, seekToFraction } from '../src/seek.js';

const player = (props: object) => ({ seek: vi.fn(), manifest: {}, ...props }) as unknown as Player;
const RECORDED = { currentTime: 20, duration: 60 };
/** As Safari plays it: a live stream has no duration. */
const LIVE = { manifest: { live: true }, currentTime: 100, duration: 0, liveEdge: 110, dvrWindow: 60 };

describe('seekBy', () => {
  it.each([[5, 25], [100, 60], [-100, 0]])('recorded, %i goes to %i', (delta, to) => {
    const p = player(RECORDED);
    seekBy(p, delta);
    expect(p.seek).toHaveBeenCalledWith(to);
  });

  it.each([[5, 105], [-10, 90], [100, 110], [-100, 50]])('live, %i goes to %i, within the window', (delta, to) => {
    const p = player(LIVE);
    seekBy(p, delta);
    expect(p.seek).toHaveBeenCalledWith(to);
  });

  it('live with no known edge, stays where it is', () => {
    const p = player({ ...LIVE, liveEdge: 0, dvrWindow: 0 });
    seekBy(p, -5);
    seekToFraction(p, 0.5);
    expect(p.seek).not.toHaveBeenCalled();
  });
});

describe('seekToFraction', () => {
  it('recorded, over the duration', () => {
    const p = player(RECORDED);
    seekToFraction(p, 0.5);
    expect(p.seek).toHaveBeenCalledWith(30);
  });

  it('live, over the window', () => {
    const p = player(LIVE);
    seekToFraction(p, 0.5);
    expect(p.seek).toHaveBeenCalledWith(80);
  });
});
