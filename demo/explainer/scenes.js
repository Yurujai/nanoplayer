/*
 * The explainer and its slides, drawn from the time alone: the same second is
 * always the same picture, so render.mjs can take the frames in any order.
 * `picture(t)` is the animation, `slides(t)` what goes next to it.
 */
export const DURATION = 40;
/** When each part starts. The narration in render.mjs follows the same times. */
export const PARTS = [0, 7.2, 14, 20.8, 28.2, 34.5];

const C = {
  bg: '#150d1d', card: '#211530', line: '#3a2a4b', fg: '#f4edf8', dim: '#b7a6c4',
  pink: '#ff85b8', magenta: '#b81560', mint: '#5fe0b0', amber: '#ffc24b', blue: '#7db8ff',
  paper: '#f6f1f9', ink: '#21112f', soft: '#655373', rule: '#dccfe6',
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `a`, 1 after `b`, and gently in between. */
const ease = (t, a, b) => { const k = clamp((t - a) / (b - a)); return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; };
/** The same, a little past the end and back. */
const pop = (t, a, b) => { const k = clamp((t - a) / (b - a)) - 1; return k === -1 ? 0 : 1 + 2.2 * k ** 3 + 1.2 * k ** 2; };
const during = (t, a, b, fade = 0.35) => ease(t, a, a + fade) * (1 - ease(t, b - fade, b));
const box = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
/** A value that moves between stops: [[time, value], ...], `span` seconds each move. */
const stops = (t, list, span, mixer = lerp) =>
  list.slice(1).reduce((v, [at, next]) => mixer(v, next, ease(t, at, at + span)), list[0][1]);
const mixHex = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return `#${x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join('')}`;
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

let ids = 0;
const g = (inner, { x = 0, y = 0, s = 1, o = 1, r = 0 } = {}) =>
  o <= 0.002 || s <= 0.002 ? '' : `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})" opacity="${o}">${inner}</g>`;
const rect = (x, y, w, h, r, fill, extra = '') =>
  `<rect x="${x}" y="${y}" width="${Math.max(0, w)}" height="${Math.max(0, h)}" rx="${r}" fill="${fill}" ${extra}/>`;
const text = (s, x, y, size, fill, { display = false, weight = 500, anchor = 'start', mono = false } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}" xml:space="preserve"
    font-family="${display ? 'Display' : mono ? 'ui-monospace,Menlo' : 'system-ui'}" ${display ? 'letter-spacing="-.025em"' : ''}>${esc(s)}</text>`;
/** A 640 × 360 drawing in a rounded box, cropped to fill it. */
const view = ([x, y, w, h], r, inner) => {
  const id = `c${ids++}`;
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
    <g clip-path="url(#${id})"><svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice">${inner}</svg></g>`;
};
const shade = ([x, y, w, h], r, o = 0.5) =>
  rect(x, y + 14, w, h, r, '#000', `opacity="${o}" filter="url(#blur)"`);

/* ------------------------------------------------- what the two videos show */

const talking = (t) => (Math.sin(t * 2.1) + Math.sin(t * 0.9) > -0.6 ? Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : 0);

/** The speaker, as the camera sees them. Without `room`, only the figure. */
function speaker(t, room = true) {
  const sway = Math.sin(t * 1.3) * 5;
  const nod = Math.sin(t * 2.2) * 3;
  const blink = t % 3.1 > 2.97 ? 0.1 : 1;
  const wave = Math.sin(t * 1.7) * 0.5 + 0.5;
  const hand = [462 + sway + wave * 26, 232 - wave * 62];
  const other = [196 + sway - Math.sin(t * 1.1) * 10, 300 + Math.sin(t * 1.4) * 14];
  return `${room ? `<rect width="640" height="360" fill="#43295f"/>
      <circle cx="320" cy="150" r="250" fill="#5b3a7c"/><circle cx="320" cy="150" r="165" fill="#6d4892"/>
      <g fill="#38214f"><rect x="40" y="58" width="92" height="120" rx="10"/><rect x="520" y="40" width="80" height="96" rx="10"/></g>
      <path d="M58 158l22-34 16 20 12-16 14 30z" fill="${C.mint}" opacity=".75"/><circle cx="112" cy="86" r="9" fill="${C.amber}"/>
      <path d="M560 62l-16 28h12l-5 24 22-32h-12z" fill="${C.pink}"/>` : ''}
    <g stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M244 292Q${206 + sway} 330 ${other[0]} ${other[1]}" stroke="#d9588f" stroke-width="46"/>
      <circle cx="${other[0]}" cy="${other[1]}" r="21" fill="#e9a883"/>
    </g>
    <path d="M204 380Q204 246 ${290 + sway} 234h60Q436 246 436 380z" fill="${C.pink}"/>
    <path d="M${292 + sway} 234q28 34 56 0v-34h-56z" fill="#d8946f"/>
    <g transform="translate(${320 + sway * 1.5} ${140 + nod}) rotate(${sway * 0.5})">
      <path d="M-72 6Q-82-88 0-90T72 6Q78 62 54 66H-54Q-78 62-72 6z" fill="#2b1638"/>
      <path d="M-52-14Q-50-58 0-58T52-14V14Q50 70 0 72T-52 14z" fill="#f0b18c"/>
      <path d="M-56-10Q-40-62 10-58T56-8Q20-14 4-38-16-10-56-10z" fill="#2b1638"/>
      <g fill="#2b1638"><ellipse cx="-20" cy="6" rx="5" ry="${6.5 * blink}"/><ellipse cx="22" cy="6" rx="5" ry="${6.5 * blink}"/></g>
      <g stroke="#2b1638" stroke-width="4" stroke-linecap="round" fill="none"><path d="M-29-10q9-6 18-1M13-11q9-5 18 1"/></g>
      <ellipse cx="1" cy="40" rx="${14 - talking(t) * 3}" ry="${2.5 + talking(t) * 9}" fill="#8c2f4d"/>
      <circle cx="-34" cy="26" r="9" fill="#f58f8f" opacity=".45"/><circle cx="36" cy="26" r="9" fill="#f58f8f" opacity=".45"/>
    </g>
    <g stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="M402 288Q${456 + sway} 318 ${hand[0]} ${hand[1]}" stroke="#f0719f" stroke-width="46"/>
      <circle cx="${hand[0]}" cy="${hand[1] - 10}" r="22" fill="#f0b18c"/>
    </g>`;
}

/** What the speaker shows on the screen: a new slide every few seconds. */
function deck(t) {
  const every = 4.5, n = Math.floor(t / every), k = t % every;
  const title = (w, colour) => rect(44, 44, w * ease(k, 0, 0.6), 30, 9, colour) + rect(44, 88, 190 * ease(k, 0.15, 0.8), 13, 6, '#cbbcd8');
  const kinds = [
    () => title(300, C.magenta) + [110, 168, 92, 200, 150].map((h, i) => {
      const v = h * pop(k, 0.3 + i * 0.12, 1 + i * 0.12);
      return rect(66 + i * 106, 326 - v, 72, v, 10, [C.pink, C.amber, C.mint, C.blue, C.magenta][i]);
    }).join(''),
    () => `${title(240, '#2d6fb8')}<circle cx="320" cy="222" r="78" fill="none" stroke="#e3d8ea" stroke-width="44"/>
      <circle cx="320" cy="222" r="78" fill="none" stroke="${C.blue}" stroke-width="44" stroke-dasharray="${490 * 0.68 * ease(k, 0.3, 1.5)} 490" transform="rotate(-90 320 222)"/>`,
    () => `${title(270, '#0f8a5f')}<path d="M56 300L170 236 268 262 380 176 470 196 584 112" fill="none" stroke="${C.mint}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"
      stroke-dasharray="700" stroke-dashoffset="${700 * (1 - ease(k, 0.3, 1.7))}"/>`,
  ];
  return `<rect width="640" height="360" fill="#fbf8fd"/>${kinds[n % 3]()}`;
}

/* -------------------------------------------------------- the player itself */

const solid = (d) => `<path d="${d}" fill="#fff"/>`;
const line = (d) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
const ICON = {
  play: solid('M8 5.3v13.4c0 .8.9 1.3 1.6.85l10.3-6.7c.6-.4.6-1.3 0-1.7L9.6 4.45C8.9 4 8 4.5 8 5.3z'),
  pause: solid('M7 5.5h3v13H7zM14 5.5h3v13h-3z'),
  volume: solid('M4 9.25h3.3L12 5v14l-4.7-4.25H4a1 1 0 0 1-1-1v-3.5a1 1 0 0 1 1-1z') + line('M15.5 9.2a3.9 3.9 0 0 1 0 5.6M18.3 6.6a7.6 7.6 0 0 1 0 10.8'),
  captions: `<rect x="3" y="5" width="18" height="14" rx="3" fill="#fff"/><path d="M6.5 11h5M14 11h3.5M6.5 15h3M12 15h5.5" stroke="#21112f" stroke-width="2" stroke-linecap="round"/>`,
  layout: `${line('M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z')}<rect x="12" y="11.5" width="6.5" height="5" rx="1" fill="#fff"/>`,
  full: line('M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9M15 4h3.4A1.6 1.6 0 0 1 20 5.6V9M20 15v3.4a1.6 1.6 0 0 1-1.6 1.6H15M9 20H5.6A1.6 1.6 0 0 1 4 18.4V15'),
};
const icon = (name, x, y, size = 34, o = 1) => g(ICON[name], { x: x - size / 2, y: y - size / 2, s: size / 24, o });

function controls([x, y, w, h], r, { accent, progress, playing = true, o = 1, lit = null, glow = 0 }) {
  if (o <= 0) return '';
  const id = `c${ids++}`;
  const base = y + h - 34;
  const right = ['full', 'layout', 'captions'];
  return `<g opacity="${o}"><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
    <g clip-path="url(#${id})"><rect x="${x}" y="${y + h - 130}" width="${w}" height="130" fill="url(#shade)"/></g>
    ${rect(x + 24, base - 36, w - 48, 7, 3.5, '#ffffff55')}${rect(x + 24, base - 36, (w - 48) * progress, 7, 3.5, accent)}
    <circle cx="${x + 24 + (w - 48) * progress}" cy="${base - 32.5}" r="10" fill="${accent}"/>
    ${icon(playing ? 'pause' : 'play', x + 42, base + 2)}${icon('volume', x + 92, base + 2)}
    ${right.map((n, i) => {
      const cx = x + w - 42 - i * 52;
      return (lit === n ? `<circle cx="${cx}" cy="${base + 2}" r="${24 * glow}" fill="${accent}" opacity=".55"/>` : '') + icon(n, cx, base + 2);
    }).join('')}</g>`;
}
const pointer = (x, y, press = 0, o = 1) =>
  g(`<path d="M0 0v30l8-7 6 13 7-3-6-13h11z" fill="#fff" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`, { x, y, s: 1.35 - press * 0.22, o });
const press = (t, at) => ease(t, at - 0.12, at) * (1 - ease(t, at, at + 0.2));
const key = (label, x, y, w, t, at) => {
  const k = at.reduce((m, a) => Math.max(m, press(t, a)), 0);
  return rect(x, y + 7, w, 58, 13, '#0d0713') + rect(x, y + k * 7, w, 58, 13, mixHex(C.card, C.pink, k), `stroke="${C.line}" stroke-width="2"`)
    + text(label, x + w / 2, y + 37 + k * 7, 23, mixHex(C.fg, C.ink, k), { anchor: 'middle', weight: 600 });
};

/* ---------------------------------------------------------- shared moments */

const LAYOUT_AT = 15.6;
const CORNERS = [[17.3, 'tr'], [18.4, 'tl'], [19.5, 'br']];
const COLOURS = [[28.2, C.pink], [29, C.mint], [29.7, C.amber], [30.4, C.blue], [33.9, C.pink]];
const accentAt = (t) => stops(t, COLOURS, 0.3, mixHex);
const LANGUAGES = [[28.2, 'Play'], [30.2, 'Reproducir'], [30.9, 'Lire'], [31.6, 'Abspielen']];
const at = (t, list) => list.reduce((i, [when], n) => (t >= when ? n : i), 0);
/** How far the second video is behind: it stumbles, then catches up. */
const behind = (t) => 0.2 * (ease(t, 9.7, 11) - ease(t, 11.5, 12.8));
const followerTime = (t) => t - behind(t) * 8;

/* ------------------------------------------------------------- the picture */

const SCREEN = [560, 120, 560, 315];
const A = { apart: [90, 150, 510, 287], side: [80, 190, 560, 315] };
const B = { apart: [680, 150, 510, 287], side: [640, 190, 560, 315] };
const FRAME = { side: [80, 190, 1120, 315], pip: [190, 96, 900, 506], reading: [64, 96, 776, 436], yours: [240, 70, 800, 450], icon: [560, 190, 160, 160] };
const small = ([x, y, w, h], corner) => {
  const sw = w * 0.27, sh = sw * 9 / 16, m = 20;
  return [corner[1] === 'r' ? x + w - sw - m : x + m, corner[0] === 't' ? y + m : y + h - sh - 92, sw, sh];
};

function room(t) {
  const out = 1 - ease(t, 4.1, 4.8);
  if (out <= 0) return '';
  const rec = t % 1 < 0.6 ? 1 : 0.25;
  return `<g opacity="${out}">
    <ellipse cx="640" cy="640" rx="620" ry="70" fill="#1f1330"/>
    ${g(shade(SCREEN, 16, 0.4) + rect(SCREEN[0] - 10, SCREEN[1] - 10, SCREEN[2] + 20, SCREEN[3] + 20, 20, '#3a2a4b') + view(SCREEN, 12, deck(t)), { o: ease(t, 0.1, 0.7), y: lerp(-40, 0, ease(t, 0.1, 0.8)) })}
    ${g(`<svg x="0" y="0" width="640" height="395" viewBox="0 0 640 395">${speaker(t, false)}</svg>`, { x: lerp(-160, 30, ease(t, 0.1, 0.9)), y: 222, s: 1, o: ease(t, 0.1, 0.5) })}
    ${g(`<g stroke="#0d0713" stroke-width="14" stroke-linecap="round"><path d="M0 40L-46 190M0 40L46 190M0 40V190"/></g>
      ${rect(-84, -52, 150, 92, 18, '#2f1f42', `stroke="${C.line}" stroke-width="3"`)}${rect(-122, -32, 44, 52, 8, '#0d0713')}
      <circle cx="-4" cy="-6" r="25" fill="#150d1d" stroke="${C.pink}" stroke-width="5"/><circle cx="44" cy="-32" r="8" fill="#ff4d5e" opacity="${rec}"/>`,
    { x: lerp(1330, 1110, pop(t, 0.9, 1.7)), y: 486 })}
    ${g(rect(0, 0, 118, 46, 23, '#ff4d5e') + `<circle cx="26" cy="23" r="8" fill="#fff" opacity="${rec}"/>` + text('REC', 44, 31, 23, '#fff', { weight: 700 }), { x: 90, y: 80, o: ease(t, 1.5, 1.9) })}</g>`;
}

function tracks(t) {
  const o = during(t, 6.2, 13.5, 0.5);
  if (o <= 0) return '';
  const start = 6.2, span = 8.2, w = 510;
  const lead = clamp((t - start) / span);
  const late = clamp(lead - behind(t));
  const apart = clamp(behind(t) / 0.2);
  const bar = (x, k, colour) => rect(x, 486, w, 12, 6, C.line) + rect(x, 486, w * k, 12, 6, colour) + `<circle cx="${x + w * k}" cy="492" r="15" fill="${colour}"/>`;
  // Where the follower should be.
  const ghost = `<circle cx="${B.apart[0] + w * lead}" cy="492" r="15" fill="none" stroke="${C.pink}" stroke-width="4" stroke-dasharray="6 6" opacity="${apart}"/>`;
  const done = pop(t, 12.8, 13.15);
  return `<g opacity="${o}">${bar(A.apart[0], lead, C.pink)}${bar(B.apart[0], late, mixHex(C.mint, C.amber, apart))}${ghost}
    ${g(`<circle r="34" fill="${C.mint}"/><path d="M-14 1l10 10 19-21" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`, { x: 640, y: 293, s: done * (1 - ease(t, 13.2, 13.5)) })}</g>`;
}

function frameAt(t) {
  let f = FRAME.side;
  f = box(f, FRAME.pip, ease(t, LAYOUT_AT, LAYOUT_AT + 0.7));
  f = box(f, FRAME.reading, ease(t, 20.7, 21.4));
  f = box(f, FRAME.yours, ease(t, 28, 28.7));
  return box(f, FRAME.icon, ease(t, 34.3, 35));
}

function player(t) {
  const arrive = ease(t, 13.2, 14);
  const pip = ease(t, LAYOUT_AT, LAYOUT_AT + 0.7);
  const f = frameAt(t);
  const shrink = ease(t, 34.3, 35);
  const r = lerp(18, 38, shrink);
  const inA = ease(t, 4.3, 5.1), inB = ease(t, 4.6, 5.4);

  let a = box(box([60, 300, 300, 169], A.apart, inA), A.side, arrive);
  let b = box(box(SCREEN, B.apart, inB), B.side, arrive);
  // Inside the frame from here on.
  const half = (i) => [f[0] + i * f[2] / 2, f[1], f[2] / 2, f[3]];
  const corner = stops(t, [[0, small(f, 'br')], ...CORNERS.map(([when, c]) => [when, small(f, c)])], 0.45, box);
  if (t >= 14) { a = box(half(0), corner, pip); b = box(half(1), f, pip); }

  const lag = clamp(behind(t) / 0.2);
  const waiting = during(t, 9.7, 11.5, 0.3);
  const content = 1 - ease(t, 34.3, 34.8);
  const wide = (v, inner, rr) => view(v, rr, inner);
  const joined = ease(t, 13.7, 14);
  const ra = t < 14 ? lerp(18, 0, joined) : lerp(0, 12, pip), rb = lerp(18, 0, joined);
  const id = `c${ids++}`;
  const whole = t >= 13.7;
  const bodyB = wide(b, deck(followerTime(t)), whole ? 0 : rb)
    + (waiting > 0 ? rect(...b, 18, '#150d1d', `opacity="${0.55 * waiting}"`) + `<circle cx="${b[0] + b[2] / 2}" cy="${b[1] + b[3] / 2}" r="30" fill="none" stroke="${C.amber}" stroke-width="8" stroke-linecap="round" stroke-dasharray="120 70" opacity="${waiting}" transform="rotate(${t * 400} ${b[0] + b[2] / 2} ${b[1] + b[3] / 2})"/>` : '');
  const bodyA = (pip > 0.05 ? shade(a, 12, 0.45 * pip) : '') + wide(a, speaker(t), ra);

  const lit = press(t, LAYOUT_AT) > 0 ? 'layout' : press(t, 22.1) > 0 ? 'captions' : null;
  const glow = Math.max(press(t, LAYOUT_AT), press(t, 22.1));
  const paused = t > 23.6 && t < 24.6;
  return `${whole ? shade(f, r, 0.5) : g(shade(a, 18, 0.35), { o: inA }) + g(shade(b, 18, 0.35), { o: inB })}
    ${whole ? `<clipPath id="${id}"><rect x="${f[0]}" y="${f[1]}" width="${f[2]}" height="${f[3]}" rx="${lerp(0, 1, joined) * r}"/></clipPath>` : ''}
    <g ${whole ? `clip-path="url(#${id})"` : ''}>
      ${whole ? rect(...f, 0, mixHex('#43295f', C.magenta, shrink)) : ''}
      <g opacity="${content * (t < 5.4 ? Math.min(1, inB * 3) : 1)}">${bodyB}</g><g opacity="${content * (t < 5.4 ? Math.min(1, inA * 3) : 1)}">${bodyA}</g></g>
    ${t < 13.6 && lag > 0.05 ? rect(b[0] - 3, b[1] - 3, b[2] + 6, b[3] + 6, 20, 'none', `stroke="${C.amber}" stroke-width="5" opacity="${lag}"`) : ''}
    ${controls(f, r, { accent: accentAt(t), progress: 0.12 + clamp((t - 14) / 24) * 0.7 + (ease(t, 24.9, 25.1) - ease(t, 25.5, 25.7)) * 0.1, o: ease(t, 13.7, 14.2) * content, lit, glow, playing: !paused })}`;
}

function choosing(t) {
  const o = during(t, 14.3, 20.5, 0.3);
  if (o <= 0) return '';
  const button = (f) => [f[0] + f[2] - 42 - 52, f[1] + f[3] - 32];
  const mid = (c) => { const [x, y, w, h] = small(FRAME.pip, c); return [x + w * 0.6, y + h * 0.6]; };
  const p = stops(t, [[0, [900, 660]], [14.5, button(FRAME.side)], [16.5, mid('br')], [17.3, mid('tr')], [18.4, mid('tl')], [19.5, mid('br')]], 0.45, box);
  const k = press(t, LAYOUT_AT) + during(t, 17.1, 17.9, 0.15) + during(t, 18.2, 19, 0.15) + during(t, 19.3, 20.1, 0.15);
  return pointer(...p, k, o);
}

const SAID = [[21.9, 'Hello, everyone!'], [23.3, 'This is my talk…'], [24.9, '…and these are my slides.'], [26.5, 'Shall we start?']];
function reading(t) {
  const o = during(t, 21, 28.3, 0.5);
  if (o <= 0) return '';
  const now = at(t, SAID), f = frameAt(t);
  const panel = [872, 96, 344, 436];
  const show = ease(t, 22.1, 22.3);
  const said = SAID[now][1], w = said.length * 15 + 44;
  const cx = f[0] + f[2] * 0.37;
  return `<g opacity="${o}">
    ${g(rect(cx - w / 2, f[1] + f[3] - 148, w, 50, 10, '#000000cc') + text(said, cx, f[1] + f[3] - 113, 28, '#fff', { anchor: 'middle', weight: 600 }), { o: show })}
    ${g(rect(...panel, 18, C.card, `stroke="${C.line}" stroke-width="2"`) + text('Transcript', panel[0] + 26, panel[1] + 48, 22, C.dim, { weight: 600 })
      + SAID.map(([, s], i) => {
        const y = panel[1] + 84 + i * 82, on = ease(t, SAID[i][0], SAID[i][0] + 0.25) * (i < 3 ? 1 - ease(t, SAID[i + 1][0], SAID[i + 1][0] + 0.25) : 1);
        return rect(panel[0] + 14, y, panel[2] - 28, 66, 12, C.pink, `opacity="${on}"`) + text(s, panel[0] + 30, y + 42, 23, mixHex(C.fg, C.ink, on), { weight: 600 });
      }).join(''), { x: lerp(420, 0, pop(t, 21.3, 22)) })}
    ${g(key('C', 64, 0, 74, t, [22.1]) + key('Space', 154, 0, 260, t, [23.6, 24.6]) + key('←', 430, 0, 74, t, [25.5]) + key('→', 520, 0, 74, t, [24.9]) + key('Tab', 610, 0, 110, t, [26.3]) + key('F', 736, 0, 74, t, [27]), { y: lerp(760, 572, pop(t, 21.3, 22)) })}</g>`;
}

function yours(t) {
  const o = during(t, 28.5, 34.5, 0.35);
  if (o <= 0) return '';
  const f = frameAt(t), word = LANGUAGES[at(t, LANGUAGES)][1], w = word.length * 15 + 40, x = f[0] + 42;
  const code = [['<script src="sweetamp.min.js">', '</script>'], ['<div id="player">', '</div>'], ["SweetAmp.create('#player', ", "{ manifest: 'video.json' })"]];
  return `<g opacity="${o}">
    ${g(rect(x - 30, f[1] + f[3] - 152, w, 46, 10, accentAt(t)) + `<path d="M${x - 10} ${f[1] + f[3] - 107}h20l-10 11z" fill="${accentAt(t)}"/>` + text(word, x - 10, f[1] + f[3] - 121, 25, C.ink, { weight: 700 }), { o: 1 - ease(t, 32.6, 32.9) })}
    ${g(rect(0, 0, 800, 150, 18, '#0d0713', `stroke="${C.line}" stroke-width="2"`) + code.map(([a, b], i) => {
      const s = a + b, n = Math.floor(s.length * clamp((t - 31.9 - i * 0.55) / 0.5));
      return text(String(i + 1), 28, 46 + i * 40, 21, C.dim, { mono: true }) + text(s.slice(0, n), 66, 46 + i * 40, 21, C.fg, { mono: true });
    }).join(''), { x: 240, y: lerp(760, 540, pop(t, 31.3, 31.9)) })}</g>`;
}

function logo(t) {
  const on = ease(t, 34.8, 35.2);
  if (on <= 0) return '';
  const s = 160 / 64, beat = 1 + 0.06 * during(t, 36, 36.5, 0.2);
  const up = ease(t, 35.2, 35.9);
  return g(`<rect width="64" height="64" rx="15" fill="${C.magenta}"/><g stroke-linejoin="round">${g('<path d="M28 16 55 32 28 48z" fill="#ff9cc6" stroke="#ff9cc6" stroke-width="5"/>', { x: lerp(-14, 0, pop(t, 34.8, 35.3)), o: on })}
      ${g('<path d="M32 7 9 36h14l-5 21 24-30H28z" fill="#fff" stroke="#b81560" stroke-width="4" paint-order="stroke"/>', { y: lerp(-40, 0, pop(t, 35, 35.4)), o: ease(t, 35, 35.15) })}</g>`,
  { x: 640 - 80 * beat, y: 270 - 80 * beat, s: s * beat })
    + g(text('SweetAmp', 640, 0, 92, C.fg, { display: true, weight: 800, anchor: 'middle' }), { y: lerp(500, 460, up), o: up })
    + g(text('Two videos. One player.', 640, 0, 34, C.dim, { anchor: 'middle' }), { y: lerp(545, 520, ease(t, 35.9, 36.6)), o: ease(t, 35.9, 36.6) });
}

const defs = `<defs><filter id="blur" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur stdDeviation="18"/></filter>
  <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".82"/></linearGradient>
  <radialGradient id="warm"><stop offset="0" stop-color="#b81560" stop-opacity=".38"/><stop offset="1" stop-color="#b81560" stop-opacity="0"/></radialGradient>
  <radialGradient id="cool"><stop offset="0" stop-color="#4d5fd0" stop-opacity=".3"/><stop offset="1" stop-color="#4d5fd0" stop-opacity="0"/></radialGradient></defs>`;
const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">${defs}${inner}</svg>`;

export function picture(t) {
  ids = 0;
  return svg(`${rect(0, 0, 1280, 720, 0, C.bg)}
    <circle cx="${200 + Math.sin(t * 0.25) * 90}" cy="${120 + Math.cos(t * 0.2) * 60}" r="520" fill="url(#warm)"/>
    <circle cx="${1080 - Math.sin(t * 0.2) * 90}" cy="${620 + Math.cos(t * 0.25) * 60}" r="540" fill="url(#cool)"/>
    ${room(t)}${t > 4.3 && t < 35.2 ? player(t) : ''}${tracks(t)}${choosing(t)}${reading(t)}${yours(t)}${logo(t)}`);
}

/* -------------------------------------------------------------- the slides */

const card = (x, y, w, h, on, inner, tint = C.pink) =>
  rect(x, y, w, h, 20, mixHex('#ffffff', tint, 0.28 * on), `stroke="${mixHex(C.rule, C.magenta, on)}" stroke-width="${3 + on * 2}"`) + inner;
const label = (s, x, y, on = 0) => text(s, x, y, 27, mixHex(C.soft, C.ink, on), { anchor: 'middle', weight: 600 });
const dark = (inner) => `<g stroke="${C.ink}" fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;

const SLIDES = [
  { title: 'One talk, two videos', line: 'The speaker and the screen, recorded apart.', art(t) {
    const a = ease(t, 1, 1.5), b = ease(t, 2.2, 2.7);
    return g(card(80, 300, 340, 220, a, dark('<rect x="160" y="352" width="120" height="84" rx="14"/><path d="M280 382l50-26v76l-50-26z"/>') + label('The camera', 250, 496, a)), { o: ease(t, 0.4, 0.9) })
      + g(card(460, 300, 340, 220, b, dark('<rect x="554" y="332" width="152" height="90" rx="12"/><path d="M630 422v20M596 444h68"/>') + label('The screen', 630, 496, b), C.mint), { o: ease(t, 0.6, 1.1) });
  } },
  { title: 'Always in step', line: 'One video keeps time. The other follows it.', art(t) {
    const lead = clamp((t - 6.2) / 8.2), late = lead - behind(t), apart = clamp(behind(t) / 0.2);
    const row = (y, name, k, colour) => text(name, 80, y - 26, 27, C.ink, { weight: 600 }) + rect(80, y, 860, 16, 8, C.rule) + rect(80, y, 860 * k, 16, 8, colour) + `<circle cx="${80 + 860 * k}" cy="${y + 8}" r="20" fill="${colour}"/>`;
    const state = apart > 0.1 ? (t < 11.5 ? 'One falls behind' : 'Catching up') : 'In step';
    return row(340, 'With the sound', lead, C.magenta) + row(450, 'The other one', late, mixHex('#0f8a5f', '#c27a00', apart))
      + `<path d="M${80 + 860 * lead} 366V${432}" stroke="${C.magenta}" stroke-width="4" stroke-dasharray="7 9" opacity=".7"/>`
      + rect(970, 372, 210 + (apart > 0.1 ? 20 : 0), 56, 28, mixHex('#0f8a5f', '#a86600', apart)) + text(state, 970 + (apart > 0.1 ? 115 : 105), 408, 24, '#fff', { anchor: 'middle', weight: 600 });
  } },
  { title: 'Each viewer chooses', line: 'How the videos share the space, at any moment.', art(t) {
    const pip = ease(t, LAYOUT_AT, LAYOUT_AT + 0.4), side = 1 - pip;
    const c = stops(t, [[0, [640, 398]], [17.3, [640, 336]], [18.4, [552, 336]], [19.5, [640, 398]]], 0.45, box);
    return card(80, 300, 340, 220, side, rect(104, 340, 142, 90, 10, C.pink) + rect(254, 340, 142, 90, 10, C.blue) + label('Side by side', 250, 486, side))
      + card(460, 300, 340, 220, pip, rect(540, 328, 180, 112, 10, C.blue) + rect(c[0], c[1], 68, 34, 6, C.pink, 'stroke="#fff" stroke-width="4"') + label('One inside the other', 630, 486, pip))
      + card(840, 300, 340, 220, 0, rect(939, 340, 142, 90, 10, C.pink) + label('Just one', 1010, 486));
  } },
  { title: 'For everyone', line: 'Accessible by design, and tested on every change.', art(t) {
    const items = [['Captions', 21.9], ['Transcript', 22.6], ['Keyboard', 23.6], ['Screen readers', 25.5]];
    return items.map(([s, when], i) => {
      const on = pop(t, when, when + 0.4), x = 80 + (i % 2) * 560, y = 290 + Math.floor(i / 2) * 120;
      return card(x, y, 530, 96, clamp(on), g(`<circle r="26" fill="#0f8a5f"/><path d="M-11 1l8 8 15-17" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`, { x: x + 56, y: y + 48, s: on })
        + text(s, x + 104, y + 59, 31, C.ink, { weight: 600 }), C.mint);
    }).join('');
  } },
  { title: 'Make it yours', line: 'Your colours, your language, no fork.', art(t) {
    const c = Math.min(at(t, COLOURS), 3), l = at(t, LANGUAGES);
    const swatches = [C.pink, C.mint, C.amber, C.blue].map((v, i) => `<circle cx="${130 + i * 116}" cy="348" r="38" fill="${v}"/><circle cx="${130 + i * 116}" cy="348" r="49" fill="none" stroke="${C.ink}" stroke-width="6" opacity="${i === c ? 1 : 0}"/>`).join('');
    const words = LANGUAGES.map(([, w], i) => { const x = 600 + [0, 112, 308, 420][i], ww = w.length * 14 + 42; return rect(x, 320, ww, 56, 28, i === l ? C.magenta : '#fff', `stroke="${i === l ? C.magenta : C.rule}" stroke-width="3"`) + text(w, x + ww / 2, 357, 25, i === l ? '#fff' : C.ink, { anchor: 'middle', weight: 600 }); }).join('');
    return swatches + words + g(rect(80, 430, 1120, 100, 20, C.ink) + text('Three lines of code', 120, 492, 34, '#fff', { weight: 650 })
      + [0, 1, 2].map((i) => rect(620 + i * 184, 466, 164 * ease(t, 31.9 + i * 0.55, 32.4 + i * 0.55), 28, 10, [C.pink, C.mint, C.amber][i])).join(''), { o: ease(t, 31.3, 31.8) });
  } },
  { title: 'Two videos. One player.', line: 'Open source, for any website.', art(t) {
    return g(rect(80, 300, 760, 110, 22, C.ink) + text('npm install sweetamp', 124, 369, 42, '#fff', { mono: true }), { o: ease(t, 35, 35.5) })
      + g(text('sweetamp.com', 80, 500, 52, C.magenta, { display: true, weight: 700 }), { o: ease(t, 35.9, 36.5) });
  } },
];

export function slides(t) {
  ids = 0;
  const n = PARTS.reduce((i, when, k) => (t >= when ? k : i), 0);
  const draw = (i, o, x) => g(text(`${i + 1} of ${SLIDES.length}`, 80, 100, 27, C.magenta, { display: true, weight: 650 })
    + text(SLIDES[i].title, 76, 178, 68, C.ink, { display: true, weight: 800 }) + text(SLIDES[i].line, 80, 238, 34, C.soft) + SLIDES[i].art(t), { o, x });
  const k = ease(t, PARTS[n], PARTS[n] + 0.5);
  const total = 1120 - 5 * 8;
  let x = 80;
  const progress = PARTS.map((from, i) => {
    const to = PARTS[i + 1] ?? DURATION, w = total * (to - from) / DURATION, here = x;
    x += w + 8;
    return rect(here, 600, w, 12, 6, C.rule) + (t > from ? rect(here, 600, w * clamp((t - from) / (to - from)), 12, 6, C.magenta) : '');
  }).join('');
  return svg(rect(0, 0, 1280, 720, 0, C.paper)
    + (n > 0 && k < 1 ? draw(n - 1, 1 - ease(t, PARTS[n], PARTS[n] + 0.2), -60 * k) : '')
    + draw(n, n === 0 ? 1 : ease(t, PARTS[n] + 0.12, PARTS[n] + 0.5), n === 0 ? 0 : 60 * (1 - k)) + progress);
}
