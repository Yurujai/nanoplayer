import { attachControls, create, type ControlBar, type Player } from 'sweetamp';
import './copy';
import { film } from './film';
import { connect } from './stage';

const TITLE = 'SweetAmp in 40 seconds';
const explainer = film();

function manifestFor(dual: boolean, withBumpers: boolean, withInterpreter: boolean) {
  return {
    id: `demo-${dual ? 'dual' : 'single'}${withBumpers ? '-bumpers' : ''}${withInterpreter ? '-sign' : ''}`,
    title: TITLE,
    duration: explainer.duration,
    poster: explainer.poster(dual),
    streams: [
      explainer.picture,
      ...(dual ? [explainer.notes] : []),
      ...(withInterpreter ? [explainer.interpreter] : []),
    ],
    ...(withBumpers ? { intro: explainer.intro, outro: explainer.outro } : {}),
    thumbnails: explainer.thumbnails,
    textTracks: explainer.textTracks,
    annotations: explainer.chapters,
  };
}

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

let player: Player | null = null;
let controls: ControlBar | null = null;

/**
 * Switching options recreates the player, as an integrator would. If the old
 * one had started, the new one resumes where it was and does not replay the
 * intro: turning bumpers on mid-video should not send anyone back to the start.
 */
async function mount(): Promise<void> {
  const dual = $<HTMLInputElement>('#mode-dual').checked;
  const withBumpers = $<HTMLInputElement>('#bumpers').checked;
  const withInterpreter = $<HTMLInputElement>('#interpreter').checked;
  const from = player && player.state !== 'idle' ? player.currentTime : 0;
  const wasPlaying = !!player && !player.paused;

  controls?.destroy();
  player?.destroy();
  // A clean container: the old one keeps the control bar's classes and attributes.
  const container = document.createElement('div');
  container.id = 'player';
  container.className = 'player';
  $('#player').replaceWith(container);

  player = create(container, {
    manifest: manifestFor(dual, withBumpers, withInterpreter), lang: 'en', controls: false,
  });
  controls = attachControls(player, { label: TITLE });
  connect(player, container, dual ? 2 : 1);

  if (from > 0 || wasPlaying) {
    await player.resolve();
    player.skipIntro();
    player.seek(from);
    if (wasPlaying) await player.play().catch(() => {});
  }
}

for (const sel of ['#mode-single', '#mode-dual', '#bumpers', '#interpreter']) {
  $(sel).addEventListener('change', () => { void mount(); });
}
void mount();
