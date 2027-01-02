/**
 * The site's API reference names everything a page can use. Adding an option, a
 * member or an event breaks this until the page shows it.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PlayerRegistry, Player, Playlist, plugins } from '../src/index.js';

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
const page = read('demo/api/index.html');
const named = new Set([...page.matchAll(/<code>([^<]+)<\/code>/g)].map(([, code]) => /^[\w:-]+/.exec(code!)?.[0]));

const missing = (names: readonly string[]) => names.filter((name) => !named.has(name));
/** The names declared in an interface, from its source: types are gone at run time. */
const fields = (path: string, name: string) => {
  const body = new RegExp(`export interface ${name}\\b[^{]*{\\n(.*?)\\n}`, 's').exec(read(path))![1]!;
  return [...body.matchAll(/^ {2}'?([\w:]+)'?\??:/gm)].map(([, field]) => field!);
};
const members = (type: { prototype: object }) =>
  Object.getOwnPropertyNames(type.prototype).filter((name) => name !== 'constructor');

describe('the API reference on the site', () => {
  it.each([
    ['packages/core/src/sweetamp.ts', 'CreateConfig', 'manifest'],
    ['packages/sweetamp/src/index.ts', 'Config', 'controls'],
    ['packages/sweetamp/src/index.ts', 'PlaylistConfig', 'items'],
    ['packages/ui/src/control-bar.ts', 'ControlBarOptions', 'aspectRatio'],
    ['packages/core/src/core-events.ts', 'CoreEvents', 'manifest:resolve:ok'],
  ])('has everything in %s, %s', (path, name, known) => {
    const found = fields(path, name);
    expect(found).toContain(known);
    expect(missing(found)).toEqual([]);
  });

  it('has every method and property', () => {
    expect(missing(members(Player))).toEqual([]);
    expect(missing(members(Playlist).filter((name) => name !== 'title'))).toEqual([]);
    const own = ['register', 'unregister', 'destroy'];
    expect(missing(members(PlayerRegistry).filter((name) => !own.includes(name)))).toEqual([]);
  });

  it('has every plugin', () => {
    expect(missing(plugins.registered)).toEqual([]);
  });
});
