import { create } from 'sweetamp';
import './copy';
import { film } from './film';
import { all, connect, press } from './stage';

const sintel = film('');
const root = document.querySelector<HTMLElement>('#player')!;
const title = 'Sintel, shot by shot';

const player = create(root, {
  lang: 'en',
  controls: { label: title },
  plugins: { resume: false },
  manifest: {
    id: 'home-sintel',
    title,
    duration: sintel.duration,
    poster: sintel.poster(true),
    streams: [sintel.picture, sintel.notes],
    thumbnails: sintel.thumbnails,
    textTracks: sintel.textTracks,
    annotations: sintel.chapters,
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
