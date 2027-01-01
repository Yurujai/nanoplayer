import { describe, expect, it } from 'vitest';
import { formatPercent, formatTime, spokenTime } from '../src/format.js';

describe('formatTime', () => {
  it('omits hours when not needed', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(9)).toBe('0:09');
    expect(formatTime(65)).toBe('1:05');
    expect(formatTime(600)).toBe('10:00');
  });

  it('includes them when there are any', () => {
    expect(formatTime(3600)).toBe('1:00:00');
    expect(formatTime(3903)).toBe('1:05:03');
  });

  it('never prints NaN for absurd input', () => {
    for (const v of [Number.NaN, -5, Number.POSITIVE_INFINITY]) {
      expect(formatTime(v)).toBe('0:00');
    }
  });
});

describe('spokenTime', () => {
  it('says the time in words, not with colons', () => {
    expect(spokenTime(735)).toBe('12 minutes and 15 seconds');
    expect(spokenTime(3903)).toBe('1 hour, 5 minutes, and 3 seconds');
  });

  it('uses the singular where it belongs', () => {
    expect(spokenTime(1)).toBe('1 second');
    expect(spokenTime(60)).toBe('1 minute');
    expect(spokenTime(3600)).toBe('1 hour');
  });

  it('says "0 seconds" instead of saying nothing', () => {
    expect(spokenTime(0)).toBe('0 seconds');
  });

  it('omits empty units', () => {
    expect(spokenTime(3600 + 3)).toBe('1 hour and 3 seconds');
    expect(spokenTime(120)).toBe('2 minutes');
  });

  it('speaks Spanish when asked', () => {
    expect(spokenTime(735, 'es')).toBe('12 minutos y 15 segundos');
    expect(spokenTime(1, 'es')).toBe('1 segundo');
  });

  it('speaks any language, not just the two with a catalogue', () => {
    // Non-breaking spaces are CLDR data per language; compare the words only.
    const words = (v: string) => v.replace(/[  ]/g, ' ');

    expect(words(spokenTime(735, 'ca'))).toBe('12 minuts i 15 segons');
    expect(words(spokenTime(735, 'gl'))).toBe('12 minutos e 15 segundos');
    expect(words(spokenTime(3903, 'fr'))).toBe('1 heure, 5 minutes et 3 secondes');
  });
});

describe('formatPercent', () => {
  // The space before the sign is non-breaking (U+00A0): if this fails showing
  // two identical-looking strings, that is why.
  const NBSP = ' ';

  it('rounds and clamps', () => {
    expect(formatPercent(0.355)).toBe('36%');
    expect(formatPercent(2)).toBe('100%');
    expect(formatPercent(-1)).toBe('0%');
  });

  it('places the sign as the language says', () => {
    expect(formatPercent(0.35, 'en')).toBe('35%');
    expect(formatPercent(0.35, 'es')).toBe(`35${NBSP}%`);
    expect(formatPercent(0.35, 'eu')).toBe(`%${NBSP}35`);
  });

  it('never prints NaN for absurd input', () => {
    expect(formatPercent(Number.NaN)).toBe('0%');
  });
});
