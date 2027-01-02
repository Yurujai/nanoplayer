/*
 * Checks the built package, imported by name so everything goes through
 * package.json `exports`, as an npm install would.
 *
 * It exists because plugins once shipped their own copy of the core: a plugin
 * registered in a registry nobody read and captions never turned on, silently.
 *
 *   pnpm build && node dist.mjs
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { parts } from '../packages/sweetamp/parts.mjs';

const root = new URL('../packages/sweetamp/', import.meta.url);
const dist = new URL('dist/', root);
const pkg = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));

let failures = 0;
const check = (ok, what, detail = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${what}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

console.log('\nEntries declared in package.json');
for (const [name, entry] of Object.entries(pkg.exports)) {
  const files = typeof entry === 'string' ? [entry] : Object.values(entry);
  check(files.every((file) => existsSync(new URL(file, root))), name, files.join(', '));
}
for (const field of ['main', 'types', 'unpkg', 'jsdelivr']) {
  check(existsSync(new URL(pkg[field], root)), field, pkg[field]);
}

console.log('\nEvery part has its entry');
for (const { name, subpath } of parts) {
  check(pkg.exports[`./${subpath}`]?.types === `./dist/types/${name}/index.d.ts`, `./${subpath}`, name);
}

console.log('\nNothing points at the internal packages, which are not on npm');
const leaks = readdirSync(dist, { recursive: true })
  .filter((file) => /\.(js|d\.ts)$/.test(file))
  .filter((file) => /(from|import)\s*\(?\s*['"]@sweetamp\//.test(readFileSync(new URL(file, dist), 'utf8')));
check(leaks.length === 0, 'no import of @sweetamp/*', leaks.join(', '));

console.log('\nPublic surface of the core');
const core = await import('sweetamp/core');
for (const n of ['create', 'createPlayer', 'validateManifest', 'parseManifest',
                 'EventBus', 'Synchronizer', 'PlayerRegistry', 'plugins', 'registry']) {
  check(n in core, `sweetamp/core exports ${n}`);
}

console.log('\nA single core instance');
check(core.plugins.registered.length === 0, 'sweetamp/core alone brings no plugin');
for (const { subpath: id } of parts.filter(({ name }) => name.startsWith('plugin-'))) {
  await import(`sweetamp/${id}`);
  check(core.plugins.has(id), `sweetamp/${id} registers in the core's registry`);
}
check(typeof (await import('sweetamp/hls')).enginesWithHls === 'function', 'sweetamp/hls exports enginesWithHls');
check(typeof (await import('sweetamp/playlist')).createPlaylist === 'function', 'sweetamp/playlist exports createPlaylist');

console.log('\nBatteries included');
// Imported after every part: a second copy of a plugin would throw here.
const batteries = await import('sweetamp');
check(batteries.plugins === core.plugins, 'sweetamp and sweetamp/core share the registry');
// A star export once let the core's headless `create` win over the one with controls.
check(typeof batteries.create === 'function' && batteries.create !== core.create,
  "its create is not the core's headless one");
check(typeof batteries.attachControls === 'function', 're-exports attachControls');
check(typeof batteries.validateManifest === 'function', 're-exports the rest of the core');

console.log('\nFiles for build-free integration');
for (const file of ['sweetamp.css', 'sweetamp.min.js', 'sweetamp.umd.js']) {
  const size = existsSync(new URL(file, dist)) ? readFileSync(new URL(file, dist), 'utf8').length : 0;
  check(size > 1000, file, `${(size / 1024).toFixed(1)} KB`);
}
check(readFileSync(new URL('sweetamp.css', dist), 'utf8').includes('.sa__bar'), 'the CSS carries the bar rules');

console.log('\nAuthor and licence, in the files people copy or bundle');
for (const file of ['sweetamp.min.js', 'sweetamp.umd.js', 'index.js', 'core.js', 'sweetamp.css']) {
  const first = readFileSync(new URL(file, dist), 'utf8').split('\n', 1)[0];
  check(/^\/\*! SweetAmp .*\(c\).*Apache-2\.0/.test(first) && (file.endsWith('.css') || first.includes(` ${pkg.version} `)), file, first);
}

console.log('\nIIFE for the <script> tag');
const iife = readFileSync(new URL('sweetamp.min.js', dist), 'utf8');
check(!iife.includes('import('), 'it never tries to import hls.js');
const ctx = createContext({ self: {}, window: {}, document: { documentElement: {} } });
try {
  runInContext(iife, ctx);
} catch (error) {
  check(false, 'the IIFE evaluates', error.message);
}
check(typeof ctx.SweetAmp === 'object', 'defines the SweetAmp global');
for (const n of ['create', 'attachControls', 'plugins', 'registry', 'validateManifest']) {
  check(ctx.SweetAmp?.[n] !== undefined, `SweetAmp.${n} at the top level`);
}

console.log(failures === 0 ? '\nAll good.\n' : `\n${failures} check(s) failed.\n`);
process.exit(failures === 0 ? 0 : 1);
