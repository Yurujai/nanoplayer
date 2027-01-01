import { create } from 'sweetamp';
import './copy';
import { film } from './film';
import { all, connect, press } from './stage';

const explainer = film('');
const root = document.querySelector<HTMLElement>('#player')!;
const title = 'SweetAmp in 40 seconds';

const player = create(root, {
  lang: 'en',
  controls: { label: title },
  plugins: { resume: false },
  manifest: {
    id: 'home-explainer',
    title,
    duration: explainer.duration,
    poster: explainer.poster(true),
    streams: [explainer.picture, explainer.notes],
    thumbnails: explainer.thumbnails,
    textTracks: explainer.textTracks,
    annotations: explainer.chapters,
  },
});
connect(player, root, 2);

const swatches = all('[data-colour]');
const setColour = (button: HTMLButtonElement) => {
  root.style.setProperty('--sa-color-accent', button.dataset.colour!);
  press(swatches, button);
};
for (const button of swatches) {
  button.style.setProperty('--swatch', button.dataset.colour!);
  button.addEventListener('click', () => setColour(button));
}
setColour(swatches[0]!);
