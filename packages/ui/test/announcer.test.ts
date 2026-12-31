// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Announcer } from '../src/announcer.js';

let announcer: Announcer;
const heard: string[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  heard.length = 0;
  announcer = new Announcer(document);
  let text = '';
  Object.defineProperty(announcer.element, 'textContent', {
    get: () => text,
    set: (v: string) => { heard.push(v); text = v; },
  });
});
afterEach(() => { announcer.destroy(); vi.useRealTimers(); });

it('has no name: VoiceOver would read it before every message', () => {
  expect(announcer.element.hasAttribute('aria-label')).toBe(false);
});

it('a start that plays, pauses and plays again is said once', () => {
  for (const m of ['Playing', 'Paused', 'Playing']) announcer.say(m);
  vi.advanceTimersByTime(2000);
  expect(heard).toEqual(['Playing']);
});

it('of many changes in a row, the first and the last', () => {
  for (const v of [95, 90, 85, 80]) { announcer.say(`Volume ${v}%`); vi.advanceTimersByTime(50); }
  vi.advanceTimersByTime(2000);
  expect(heard).toEqual(['Volume 95%', 'Volume 80%']);
});

it('the same message again later is said again', () => {
  announcer.say('Paused');
  vi.advanceTimersByTime(600);
  announcer.say('Paused');
  expect(heard).toEqual(['Paused', 'Paused']);
});

it('an error goes out at once and the pause behind it does not cover it', () => {
  announcer.say('Playing');
  announcer.interrupt('The connection to the video was lost');
  announcer.say('Paused');
  vi.advanceTimersByTime(2000);
  expect(heard).toEqual(['Playing', 'The connection to the video was lost']);
});
