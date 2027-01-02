/*
 * Publishes the `sweetamp` package to npm.
 *
 *   node scripts/release.mjs --set 0.1.1               # writes the version everywhere
 *   pnpm build && node scripts/release.mjs             # rehearsal, uploads nothing
 *   pnpm build && node scripts/release.mjs --publish
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = join(root, 'packages/sweetamp');
const read = (file) => readFileSync(join(root, file), 'utf8');
const fail = (message) => { console.error(`\n✗ ${message}`); process.exit(1); };
const run = (command, args, options = {}) =>
  execFileSync(command, args, { encoding: 'utf8', stdio: ['inherit', 'pipe', 'pipe'], ...options });

const set = process.argv.indexOf('--set');
if (set !== -1) {
  const next = process.argv[set + 1] ?? '';
  if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(next)) fail(`"${next}" is not a version`);
  // As text: `npm version` would reformat package.json and miss the other places.
  for (const [file, version] of [
    ['packages/sweetamp/package.json', /("version": ")[^"]+/],
    ['packages/core/src/sweetamp.ts', /(export const VERSION = ')[^']+/],
    ['README.md', /(npm\/sweetamp@)[\w.-]+/g],
    ['packages/sweetamp/README.md', /(npm\/sweetamp@)[\w.-]+/g],
    ['demo/index.html', /(npm\/sweetamp@)[\w.-]+/g],
    ['demo/frameworks/index.html', /(npm\/sweetamp@)[\w.-]+/g],
    ['demo/guides/index.html', /(npm\/sweetamp@)[\w.-]+/g],
  ]) writeFileSync(join(root, file), read(file).replace(version, `$1${next}`));
  console.log(`Set to ${next}`);
  process.exit();
}

const { name, version } = JSON.parse(read('packages/sweetamp/package.json'));

const tag = process.env.GITHUB_REF_TYPE === 'tag' ? process.env.GITHUB_REF_NAME : undefined;
if (tag && tag !== `v${version}`) fail(`The tag is ${tag} but the package is at ${version}`);

const notes = read('CHANGELOG.md').split(/^## /m).find((section) => section.split('\n', 1)[0].trim() === version);
if (!notes) fail(`CHANGELOG.md has no "## ${version}" section`);
if (process.env.NOTES_FILE) writeFileSync(process.env.NOTES_FILE, notes.slice(notes.indexOf('\n')).trim() + '\n');

const isPublished = () => {
  try {
    return run('npm', ['view', `${name}@${version}`, 'version']).trim() === version;
  } catch (error) {
    if (/E404/.test(error.stderr)) return false;
    return fail(`Could not ask npm about ${name}:\n${error.stderr}`);
  }
};
// Not an error: the tag of a version published by hand still opens its GitHub release.
if (isPublished()) { console.log(`${name}@${version} is already on npm`); process.exit(); }

const out = mkdtempSync(join(tmpdir(), 'sweetamp-release-'));
process.on('exit', () => rmSync(out, { recursive: true, force: true }));

// pnpm packs, since only it turns `workspace:` into a version; npm uploads,
// since it is the one that signs in from GitHub Actions without a token.
const packed = JSON.parse(run('pnpm', ['pack', '--json', '--pack-destination', out], { cwd: dir }));
const files = packed.files.map((file) => file.path);
for (const needed of ['dist/index.js', 'dist/core.js', 'dist/sweetamp.min.js', 'dist/types/sweetamp/index.d.ts',
                      'README.md', 'LICENSE', 'NOTICE']) {
  if (!files.includes(needed)) fail(`It would be published without ${needed}. Is it built?`);
}
console.log(`${name}@${version}: ${files.length} files`);

if (!process.argv.includes('--publish')) {
  console.log('Nothing was uploaded. Add --publish to do it.');
  process.exit();
}

try {
  execFileSync('npm', ['publish', packed.filename, '--access', 'public',
    '--tag', version.includes('-') ? 'next' : 'latest'], { stdio: 'inherit' });
} catch {
  fail('npm did not accept it. If it says "previously staged", it is already uploaded: wait some minutes');
}
console.log(`\n${name}@${version} is uploaded. npm may take some minutes to show it.`);
