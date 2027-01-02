/*
 * The player at every width a page may give it: no control outside the box or
 * out of reach, the settings menu inside the player, and the page never
 * scrolling sideways. Measured in a real layout engine, as CSS container
 * queries and the bar's fitting cannot be checked in a DOM without layout.
 *
 * Under 320 px full screen used to end up outside the player, where nobody
 * could press it, and the menu ran off the player's left side.
 *
 *   node responsive.mjs --serve ../demo/dist
 *   node responsive.mjs http://127.0.0.1:5180/
 */
import { chromium, firefox, webkit } from 'playwright';
import { serveSite } from './server.mjs';

const args = process.argv.slice(2);
let BASE_URL;
let server = null;
if (args[0] === '--serve') {
  server = await serveSite(5203, args[1]);
  BASE_URL = 'http://127.0.0.1:5203/';
} else {
  BASE_URL = args[0] ?? 'http://127.0.0.1:5180/';
}

const WIDTHS = [240, 280, 320, 360, 414, 480, 640, 768, 1024, 1440];
let failures = 0;
const fail = (t) => {
  console.log(`  ✗ ${t}`);
  // Shown on the run's page, where the log needs signing in.
  if (process.env.GITHUB_ACTIONS) console.log(`::error::${t}`);
  failures++;
};

process.on('uncaughtException', (error) => { fail(String(error.message).split('\n')[0]); process.exit(1); });

/** What is wrong with the player as laid out now; nothing means all good. */
const inspect = () => {
  const root = document.querySelector('.sa');
  const box = root.getBoundingClientRect();
  const problems = [];
  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 1) problems.push('the page scrolls sideways');
  const shown = (el) => {
    const r = el.getBoundingClientRect();
    return getComputedStyle(el).display !== 'none' && r.width > 0 && r.height > 0;
  };
  for (const el of root.querySelectorAll('.sa__bar button, .sa__bar input, .sa__time, .sa__skip')) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    const name = el.getAttribute('aria-label') ?? el.className;
    if (r.left < box.left - 0.5 || r.right > box.right + 0.5) problems.push(`"${name}" is outside the player`);
    // WCAG 2.5.8: at least 24 × 24 CSS pixels.
    if (el.tagName === 'BUTTON' && (r.width < 24 || r.height < 24)) problems.push(`"${name}" is under 24 px`);
  }
  for (const row of root.querySelectorAll('.sa__row')) {
    if (row.scrollWidth > row.clientWidth + 1) problems.push(`a row overflows by ${row.scrollWidth - row.clientWidth} px`);
  }
  const menu = document.querySelector('.sa__menu:not([hidden])');
  if (menu) {
    const m = menu.getBoundingClientRect();
    if (m.left < box.left - 0.5 || m.right > box.right + 0.5 || m.top < box.top - 0.5 || m.bottom > box.bottom + 0.5) {
      problems.push('the settings menu sticks out of the player');
    }
    for (const item of menu.querySelectorAll('[role^="menuitem"]')) {
      if (item.scrollWidth > item.clientWidth + 1) problems.push(`menu item clipped: "${item.getAttribute('aria-label') ?? item.textContent}"`);
    }
  }
  return problems;
};

/**
 * The small video in its corner: inside the player, where it was sent, and
 * clear of the interpreter. Each pair of corners, as the stylesheet resolves
 * the clash and only a real layout engine can tell.
 */
const inspectCorners = () => {
  const root = document.querySelector('.sa');
  const small = root.querySelector('[data-role="presenter"]');
  const sign = root.querySelector('[data-role="interpreter"]');
  const names = ['bottom-right', 'bottom-left', 'top-right', 'top-left'];
  const problems = [];
  const style = document.createElement('style');
  style.textContent = '.sa *{transition:none!important}';
  document.head.append(style);
  for (const idle of [false, true]) {
    root.classList.toggle('sa--inactive', idle);
    for (const corner of names) {
      for (const other of ['off', ...names]) {
        root.dataset.pipCorner = corner;
        root.dataset.interpreter = other === 'off' ? 'off' : 'on';
        root.dataset.interpreterCorner = other === 'off' ? 'bottom-right' : other;
        const box = root.getBoundingClientRect();
        const r = small.getBoundingClientRect();
        const s = sign.getBoundingClientRect();
        const at = `small video ${corner}, interpreter ${other}${idle ? ', bar hidden' : ''}`;
        // In a narrow player the same side is already a clash.
        const crosses = box.width <= 480 ? corner.split('-')[1] === other.split('-')[1] : corner === other;
        // The bottom corner sits on the bar, which in a short player is not the lower half.
        const top = r.top - box.top < 17;
        const left = r.left - box.left < box.right - r.right;
        if (r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom) problems.push(`${at}: outside the player`);
        if (top !== corner.startsWith('top')) problems.push(`${at}: at the wrong height`);
        if (left !== (corner.endsWith('left') !== crosses)) problems.push(`${at}: on the wrong side`);
        if (other !== 'off' && r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom) problems.push(`${at}: over the interpreter`);
      }
    }
  }
  return problems;
};

/** Where everything is, for a failure that cannot be seen again. */
const boxes = () => [document.querySelector('.sa').className,
  ...[...document.querySelectorAll('.sa, .sa__stage, .sa__stage > *, .sa video')].map((el) => {
    const r = el.getBoundingClientRect();
    return [el.tagName, el.dataset.role, el.videoWidth, getComputedStyle(el).position,
      ...[r.left, r.top, r.width, r.height].map(Math.round)].join(' ');
  })].join('; ');

/** The notice of a video that is missing, in the smallest box: its button whole and within reach. */
const inspectMissing = () => {
  const problems = [];
  const layer = document.querySelector('.sa__missing');
  const button = layer.querySelector('button');
  const box = layer.getBoundingClientRect();
  for (const el of layer.children) {
    const r = el.getBoundingClientRect();
    if (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5) {
      problems.push(`"${el.textContent}" does not fit in its box`);
    }
  }
  const r = button.getBoundingClientRect();
  if (r.width < 24 || r.height < 24) problems.push('the retry is under 24 px');
  for (const y of [r.top + 2, r.bottom - 2]) {
    const hit = document.elementFromPoint(r.left + r.width / 2, y);
    if (hit !== button) problems.push(`the retry is under "${hit?.className}"`);
  }
  return problems;
};

async function open(browser, width, { single = false, bumpers = false, interpreter = false, missing = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  const page = await context.newPage();
  if (missing) await page.route(`**/${missing}`, (route) => route.fulfill({ status: 404 }));
  await page.goto(`${BASE_URL}video/`);
  if (single) await page.click('label:has(#mode-single)');
  if (bumpers) await page.click('#bumpers');
  if (interpreter) await page.click('#interpreter');
  await page.click('.sa__poster-play');
  await page.waitForSelector('.sa video');
  // Until each one knows its size the player has no height of its own.
  await page.waitForFunction(() => [...document.querySelectorAll('.sa [data-stream] video')].every((v) => v.videoWidth > 0));
  // Phones open in picture in picture; side by side is the tighter fit.
  if (!single) await page.click('[data-layout="side-by-side"]');
  await page.waitForTimeout(800);
  // Paused, so the bar stays shown while it is measured.
  await page.evaluate(() => document.querySelectorAll('video').forEach((v) => v.pause()));
  await page.waitForTimeout(300);
  return { context, page };
}

async function check(page, label) {
  const problems = [...await page.evaluate(inspect)];
  await page.locator('.sa__btn--settings').click({ force: true });
  await page.waitForTimeout(150);
  problems.push(...await page.evaluate(inspect));
  await page.keyboard.press('Escape');
  // Hovering the volume opens its slider; it must not push anything out.
  const mute = await page.locator('.sa__volume button').boundingBox();
  await page.mouse.move(mute.x + mute.width / 2, mute.y + mute.height / 2);
  await page.waitForTimeout(250);
  problems.push(...(await page.evaluate(inspect)).map((p) => `${p} (volume open)`));
  if (problems.length === 0) console.log(`  ✓ ${label}`);
  else for (const p of new Set(problems)) fail(`${label}: ${p}`);
}

for (const [name, type] of [['Chromium', chromium], ['Firefox', firefox], ['WebKit', webkit]]) {
  const browser = name === 'Chromium'
    ? await type.launch({ channel: 'chrome' }).catch(() => type.launch())
    : await type.launch();
  console.log(`\n${name}`);
  for (const single of [false, true]) {
    for (const width of WIDTHS) {
      const { context, page } = await open(browser, width, { single });
      await check(page, `${single ? 'one video' : 'two videos'}, ${width} px`);
      await context.close();
    }
  }
  for (const width of [240, 320, 480]) {
    const { context, page } = await open(browser, width, { bumpers: true });
    await check(page, `during the intro, ${width} px`);
    await context.close();
  }
  {
    // Choosing a layout resizes the player with the menu open.
    const { context, page } = await open(browser, 1024);
    await page.locator('.sa__btn--settings').click({ force: true });
    const problems = [];
    for (const layout of ['Picture in picture', 'Side by side']) {
      await page.locator('[data-panel="layout"]').click();
      await page.locator('[role="menuitemradio"]', { hasText: layout }).click();
      problems.push(...(await page.evaluate(inspect)).map((p) => `${p} (${layout})`));
      const gap = await page.evaluate(() => {
        const menu = document.querySelector('.sa__menu');
        const room = menu.getBoundingClientRect().top - document.querySelector('.sa').getBoundingClientRect().top;
        return menu.scrollHeight > menu.clientHeight + 1 ? room : 0;
      });
      if (gap > 20) problems.push(`the menu scrolls with ${Math.round(gap)} px free above (${layout})`);
    }
    if (problems.length === 0) console.log('  ✓ the menu follows the player when the layout changes');
    else for (const p of problems) fail(p);
    await context.close();
  }
  // Narrower than this there is no room for the three of them.
  for (const width of [320, 480, 520, 640, 1024]) {
    const { context, page } = await open(browser, width, { interpreter: true });
    await page.click('[data-layout="pip"]');
    // Measured side by side, every corner came out wrong and none of it was true.
    const applied = await page.waitForSelector('.sa--layout-pip', { timeout: 5000 }).catch(() => null);
    if (!applied) fail(`${width} px: the layout did not change to picture in picture`);
    let problems = applied ? await page.evaluate(inspectCorners) : [];
    if (problems.length > 0) {
      // Now and then, only in CI, the first look finds every corner wrong, and
      // why is not known. What stays wrong fails; the rest leaves its measures.
      const before = await page.evaluate(boxes);
      const first = problems;
      await page.waitForTimeout(500);
      problems = await page.evaluate(inspectCorners);
      const report = `${name}, ${width} px: ${first.length} problems, then ${problems.length}. ${before} | ${await page.evaluate(boxes)}`;
      console.log(process.env.GITHUB_ACTIONS ? `::warning::${report}` : `  ! ${report}`);
    }
    if (applied && problems.length === 0) console.log(`  ✓ small video in every corner, ${width} px`);
    else for (const p of problems) fail(`${width} px: ${p}`);
    await context.close();
  }
  for (const width of [320, 390, 480, 640, 1024]) {
    const { context, page } = await open(browser, width, { interpreter: true, missing: 'interpreter.mp4' });
    await page.click('[data-layout="pip"]');
    await page.locator('.sa__missing').waitFor();
    // Its box moves when the bar comes back; measured halfway it is under the bar.
    await page.mouse.move(40, 40);
    await page.waitForTimeout(400);
    const problems = await page.evaluate(inspectMissing);
    if (problems.length === 0) console.log(`  ✓ the interpreter missing, ${width} px`);
    else for (const p of problems) fail(`the interpreter missing, ${width} px: ${p}`);
    await context.close();
  }
  await browser.close();
}

server?.close();
console.log(failures === 0 ? '\nAll good.\n' : `\n${failures} failure(s).\n`);
process.exit(failures === 0 ? 0 : 1);
