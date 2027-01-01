/*
 * The soundtrack: a soft tune and the sounds of what happens, all synthesized
 * here, under a narration if there is one.
 *   node sound.mjs <out.wav> [folder with 1.wav ... 11.wav]
 */
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { DURATION } from './scenes.js';

/** What is said and when. The captions are these same lines. */
export const LINES = [
  [0.8, 'You record a talk. One camera, one screen.'], [4.6, 'And now, you have two videos.'],
  [7.6, 'SweetAmp plays them as one.'], [10.4, 'If one falls behind, it catches up.'],
  [14.4, 'Side by side, or one inside the other.'], [18.3, 'Each viewer chooses.'],
  [21.2, 'Captions, a transcript, the whole keyboard.'], [25.4, 'So everyone can follow.'],
  [28.7, 'Your colours. Your language.'], [32, 'Three lines of code.'],
  [35.4, 'SweetAmp. Two videos, one player.'],
];
const RATE = 48000, N = DURATION * RATE;
const left = new Float32Array(N), right = new Float32Array(N);
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

function note(at, freq, { len = 0.8, gain = 0.1, pan = 0, attack = 0.005, bright = 0.3, bend = 0, sustain = false }) {
  const from = Math.round(at * RATE), count = Math.round(len * RATE);
  let phase = 0;
  for (let i = 0; i < count && from + i < N; i++) {
    const t = i / RATE;
    phase += 2 * Math.PI * freq * (1 + bend * Math.min(1, t / len)) / RATE;
    const env = Math.min(1, t / attack) * (sustain ? Math.min(1, (len - t) / 0.7) : Math.exp(-5 * t / len) * Math.min(1, (len - t) / 0.02));
    const s = (Math.sin(phase) + bright * Math.sin(2 * phase) * Math.exp(-3 * t) + bright * 0.4 * Math.sin(3 * phase) * Math.exp(-6 * t)) * env * gain;
    left[from + i] += s * (1 - Math.max(0, pan)); right[from + i] += s * (1 + Math.min(0, pan));
  }
}
// F, C, Dm, B flat: two seconds a chord, ending at home.
const CHORDS = [[53, 57, 60, 64], [48, 55, 60, 64], [50, 57, 60, 65], [46, 53, 58, 62]];
const UP = [0, 2, 1, 3, 2, 1, 3, 2];
for (let bar = 0; bar < 18; bar++) {
  const chord = CHORDS[bar % 4], at = bar * 2;
  for (const [i, n] of chord.entries()) note(at, midi(n), { len: 2.6, gain: 0.022, attack: 0.5, bright: 0.15, pan: i % 2 ? 0.4 : -0.4, sustain: true });
  note(at, midi(chord[0] - 12), { len: 1.6, gain: 0.07, bright: 0.2 });
  if (bar >= 2) UP.forEach((k, i) => note(at + i * 0.25, midi(chord[k] + 12), { len: 0.7, gain: 0.032, bright: 0.25, pan: i % 2 ? 0.5 : -0.5 }));
}
for (const [i, n] of [41, 53, 57, 60, 65, 69].entries()) note(36 + i * 0.07, midi(n), { len: 3.9, gain: 0.05, attack: 0.02, bright: 0.2, pan: (i - 2.5) / 5 });

const click = (at) => { note(at, 1700, { len: 0.05, gain: 0.07, bright: 0.6 }); note(at + 0.02, 900, { len: 0.05, gain: 0.05 }); };
const whoosh = (at, up = 1) => note(at, 300, { len: 0.4, gain: 0.05, attack: 0.1, bend: up * 0.9, bright: 0.1 });
for (const at of [1.2, 4.4, 4.7]) note(at, 420, { len: 0.18, gain: 0.08, bend: 0.8 });
note(9.9, 300, { len: 0.45, gain: 0.08, bend: -0.4 });
for (const [i, n] of [72, 77, 84].entries()) note(12.85 + i * 0.08, midi(n), { len: 0.9, gain: 0.07, bright: 0.2 });
whoosh(13.3); click(15.6); whoosh(15.7);
for (const at of [17.3, 18.4, 19.5]) { click(at - 0.1); whoosh(at, at === 18.4 ? -0.5 : 1); }
for (const at of [22.1, 23.6, 24.6, 24.9, 25.5, 26.3, 27]) click(at);
for (const [i, at] of [29, 29.7, 30.4].entries()) note(at, midi([77, 81, 84][i]), { len: 0.5, gain: 0.05 });
for (const at of [31.9, 32.45, 33]) for (let i = 0; i < 7; i++) note(at + i * 0.07, 1300 + (i % 3) * 120, { len: 0.03, gain: 0.03 });
whoosh(34.3, -0.5);
for (const [i, n] of [65, 72, 77, 81].entries()) note(35 + i * 0.07, midi(n), { len: 1.4, gain: 0.07, bright: 0.3 });

const pcm = Buffer.alloc(44 + N * 4);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + N * 4, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22); pcm.writeUInt32LE(RATE, 24); pcm.writeUInt32LE(RATE * 4, 28);
pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  const fade = Math.min(1, (N - i) / RATE);
  pcm.writeInt16LE(Math.round(Math.tanh(left[i] * 1.3) * fade * 32000), 44 + i * 4);
  pcm.writeInt16LE(Math.round(Math.tanh(right[i] * 1.3) * fade * 32000), 46 + i * 4);
}
const [out, voice] = process.argv.slice(2);
if (import.meta.main && out) {
  const music = voice ? `${out}.music.wav` : out;
  writeFileSync(music, pcm);
  if (voice) {
    const files = LINES.map((_, i) => `${voice}/${i + 1}.wav`);
    for (const f of files) if (!existsSync(f)) throw new Error(`missing ${f}`);
    const delayed = LINES.map(([at], i) => `[${i + 1}]aresample=48000,aformat=channel_layouts=stereo,adelay=${at * 1000}:all=1[v${i}]`).join(';');
    const all = LINES.map((_, i) => `[v${i}]`).join('');
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', music, ...files.flatMap((f) => ['-i', f]), '-filter_complex',
      `${delayed};${all}amix=inputs=${LINES.length}:normalize=0,highpass=f=80,volume=1.5,apad=whole_dur=${DURATION},asplit[say][key];`
      + `[0][key]sidechaincompress=threshold=.03:ratio=4:attack=40:release=500[low];[low][say]amix=inputs=2:normalize=0,loudnorm=I=-17:TP=-1.5:LRA=11,aresample=48000,atrim=0:${DURATION}[o]`,
      '-map', '[o]', out]);
  }
}
