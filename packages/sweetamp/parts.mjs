import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const packages = new URL('../', import.meta.url);

/**
 * The internal packages, by folder, and the name each one gets inside `sweetamp`.
 * Only folders with a package.json: git leaves behind the `node_modules` of a
 * package that was renamed.
 */
export const parts = readdirSync(packages)
  .filter((name) => name !== 'sweetamp' && existsSync(new URL(`${name}/package.json`, packages)))
  .map((name) => ({
    name,
    subpath: name.replace(/^(plugin|engine)-/, ''),
    source: fileURLToPath(new URL(`${name}/src/index.ts`, packages)),
  }));

export const alias = Object.fromEntries(parts.map(({ name, source }) => [`@sweetamp/${name}`, source]));
