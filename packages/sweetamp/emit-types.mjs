/*
 * Gathers the declarations of the internal packages, which are not on npm, and
 * points their imports of each other at the copies.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parts } from './parts.mjs';

const packages = new URL('../', import.meta.url);
const types = new URL('dist/types/', import.meta.url);

for (const name of ['sweetamp', ...parts.map((part) => part.name)]) {
  const from = new URL(name === 'sweetamp' ? 'sweetamp/' : `${name}/dist/`, name === 'sweetamp' ? types : packages);
  const to = new URL(`${name}/`, types);
  mkdirSync(to, { recursive: true });
  for (const file of readdirSync(from).filter((f) => f.endsWith('.d.ts'))) {
    const text = readFileSync(new URL(file, from), 'utf8');
    writeFileSync(new URL(file, to), text.replace(/(['"])@sweetamp\/([\w-]+)\1/g, '$1../$2/index.js$1'));
  }
}
