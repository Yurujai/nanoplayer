/*
 * Draws the frames of scenes.js in Chrome and pipes them to ffmpeg.
 *   node render.mjs <out folder>              film.mp4 (silent) and notes.mp4
 *   node render.mjs <out folder> 3.5 12 ...   only those seconds, as PNG
 */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const here = new URL('.', import.meta.url);
const { chromium } = createRequire(new URL('../../e2e/', here))('playwright');
const font = readFileSync(createRequire(new URL('../', here)).resolve('@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2'));
const source = readFileSync(new URL('scenes.js', here), 'utf8');
const { DURATION } = await import('./scenes.js');
const FPS = 30;
const [out, ...stills] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
async function open() {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => { throw e; });
  await page.setContent(`<style>@font-face{font-family:Display;font-weight:200 900;src:url(data:font/woff2;base64,${font.toString('base64')})}
    body{margin:0;background:#000}svg{display:block}</style><p style="font-family:Display">a</p><div id="a"></div>`);
  await page.addScriptTag({ type: 'module', content: `${source}\nwindow.draw = { film: picture, notes: slides };` });
  await page.waitForFunction(() => window.draw);
  await page.evaluate(async () => { await document.fonts.ready; document.querySelector('p').remove(); });
  return page;
}
const shoot = async (page, what, t, type) => {
  await page.evaluate(([w, at]) => { document.querySelector('#a').innerHTML = window.draw[w](at); }, [what, t]);
  return page.screenshot(type === 'png' ? { type } : { type, quality: 96 });
};

if (stills.length) {
  await Promise.all(['film', 'notes'].map(async (what) => {
    const page = await open();
    for (const t of stills) writeFileSync(`${out}/${what}-${t}.png`, await shoot(page, what, Number(t), 'png'));
  }));
} else {
  const total = DURATION * FPS;
  await Promise.all(['film', 'notes'].map(async (what) => {
    const ffmpeg = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-an',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-tune', 'animation', '-profile:v', 'high', '-g', FPS * 2, '-movflags', '+faststart',
      `${out}/${what}.mp4`].map(String), { stdio: ['pipe', 'inherit', 'inherit'] });
    // Several pages draw ahead; the frames go to ffmpeg in order.
    const pages = await Promise.all([1, 2, 3].map(open));
    for (let f = 0; f < total; f += pages.length) {
      const frames = await Promise.all(pages.map((page, i) => (f + i < total ? shoot(page, what, (f + i) / FPS, 'jpeg') : null)));
      for (const frame of frames) if (frame && !ffmpeg.stdin.write(frame)) await once(ffmpeg.stdin, 'drain');
    }
    ffmpeg.stdin.end();
    const [code] = await once(ffmpeg, 'close');
    if (code) throw new Error(`ffmpeg failed on ${what}`);
  }));
}
await browser.close();
