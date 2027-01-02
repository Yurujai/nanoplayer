/*
 * The two integration paths an LMS uses, in a real browser.
 *
 * 1. Strict CSP: `style-src 'self'` silently blocks the inline `<style>` of
 *    injectStyles(), so the stylesheet is served as a file with
 *    `injectStyles: false`. The CSP is really set by header here.
 * 2. AMD loader (Moodle uses RequireJS): a UMD `<script src>` registers as an
 *    anonymous module and leaves NO global, so both files ship and each is
 *    checked with the loader present.
 *
 *   pnpm build && node integration.mjs
 */
import { chromium } from 'playwright';
import { serve } from './server.mjs';

const MANIFEST = `{ id: 'x', streams: [{ id: 'cam', role: 'presenter', audio: true,
  sources: [{ src: '/v.mp4', type: 'video/mp4' }] }] }`;

// Rollup's UMD wrapper calls `define(['exports'], factory)` and expects the
// exports object: a loader calling `factory()` bare registers nothing.
const AMD = `
  window.__modules = {};
  window.define = function (deps, factory) {
    var exports = {};
    var args = (deps || []).map(function (d) { return d === 'exports' ? exports : undefined; });
    var ret = factory.apply(null, args);
    window.__modules.anonymous = ret || exports;
  };
  window.define.amd = true;
`;

const PAGES = {
  '/csp': {
    // The policy of the documentation, which also blocks a script with code inside.
    csp: "default-src 'self'; media-src 'self' blob:; worker-src 'self' blob:",
    html: `<link rel="stylesheet" href="/sweetamp.css">
<div id="p"></div>
<script src="/sweetamp.min.js"></script>
<script src="/my-player.js"></script>`,
  },
  '/my-player.js': {
    type: 'text/javascript',
    html: `window.__p = SweetAmp.create('#p', { manifest: ${MANIFEST}, controls: { injectStyles: false } });`,
  },
  '/theme': {
    html: `<style>.sa { --sa-color-accent: rgb(1, 2, 3); }</style><div id="p"></div>
<script src="/sweetamp.min.js"></script>
<script>SweetAmp.create('#p', { manifest: ${MANIFEST} });</script>`,
  },
  '/amd-iife': {
    html: `<div id="p"></div><script>${AMD}</script>
<script src="/sweetamp.min.js"></script>
<script>window.__global = typeof SweetAmp;</script>`,
  },
  '/amd-umd': {
    html: `<div id="p"></div><script>${AMD}</script>
<script src="/sweetamp.umd.js"></script>
<script>window.__module = typeof (window.__modules.anonymous || {}).create;</script>`,
  },
};

const DIST = new URL('../packages/sweetamp/dist/', import.meta.url);
const server = await serve(5203, (path) => {
  if (path.startsWith('/sweetamp.')) return new URL(path.slice(1), DIST);
  const p = PAGES[path];
  if (p?.type) return { html: p.html, headers: { 'content-type': p.type } };
  return p && {
    html: `<!doctype html><html lang="en"><meta charset="utf-8"><body>${p.html}</body></html>`,
    headers: p.csp ? { 'content-security-policy': p.csp } : {},
  };
});

let failures = 0;
const check = (ok, what, detail = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${what}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());

console.log('\nWith a strict CSP (style-src \'self\', no unsafe-inline)');
{
  const page = await browser.newPage();
  const violations = [];
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });
  await page.goto('http://127.0.0.1:5203/csp', { waitUntil: 'load' });
  await page.waitForTimeout(400);

  check(await page.evaluate(() => !!window.__p), 'the player is created');
  check((await page.locator('#p .sa__bar').count()) === 1, 'the bar is attached');
  check(violations.length === 0, 'no CSP violation', violations[0]?.slice(0, 90) ?? '');

  const display = await page.evaluate(() => {
    const bar = document.querySelector('#p .sa__bar');
    return bar ? getComputedStyle(bar).display : null;
  });
  check(display === 'flex', 'the stylesheet file is applied', `display=${display}`);

  const inline = await page.evaluate(() => !!document.getElementById('sweetamp-styles'));
  check(!inline, 'no inline <style> was injected');
  await page.close();
}

console.log('\nWith colours of the site, before the player adds its styles');
{
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5203/theme', { waitUntil: 'load' });
  const accent = await page.evaluate(() => getComputedStyle(document.querySelector('#p')).getPropertyValue('--sa-color-accent').trim());
  check(accent === 'rgb(1, 2, 3)', 'a plain .sa rule wins', accent);
  await page.close();
}

console.log('\nWith an AMD loader on the page (the Moodle case)');
{
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5203/amd-iife', { waitUntil: 'load' });
  const type = await page.evaluate(() => window.__global);
  check(type === 'object', 'the IIFE still leaves the global despite the loader', `typeof = ${type}`);
  await page.close();

  const page2 = await browser.newPage();
  await page2.goto('http://127.0.0.1:5203/amd-umd', { waitUntil: 'load' });
  const create = await page2.evaluate(() => window.__module);
  check(create === 'function', 'the UMD registers as an AMD module', `create = ${create}`);
  await page2.close();
}

await browser.close();
server.close();
console.log(failures === 0 ? '\nAll good.\n' : `\n${failures} failure(s).\n`);
process.exit(failures === 0 ? 0 : 1);
