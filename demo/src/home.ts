import type { Manifest } from '@sweetamp/core';
import { applyLayout, type LayoutId } from '@sweetamp/ui';
import { create } from 'sweetamp';

const FILM = 'film/';
// Side by side is too small on a phone.
const narrow = matchMedia('(max-width: 640px)').matches;

const manifest: Manifest = {
  id: 'home-sintel',
  title: 'Sintel, shot by shot',
  duration: 40,
  // The poster matches the layout it opens in, so pressing play moves nothing.
  poster: `${FILM}${narrow ? 'poster-pip' : 'poster-two'}.jpg`,
  streams: [
    { id: 'film', role: 'presenter', label: 'Film', audio: true,
      sources: [{ src: `${FILM}film.mp4`, type: 'video/mp4' }] },
    { id: 'notes', role: 'presentation', label: 'Shot notes', audio: false,
      sources: [{ src: `${FILM}notes.mp4`, type: 'video/mp4' }] },
  ],
  thumbnails: `${FILM}thumbs.vtt`,
  textTracks: [
    { src: `${FILM}en.vtt`, lang: 'en', label: 'English', kind: 'captions', default: true },
    { src: `${FILM}es.vtt`, lang: 'es', label: 'Español', kind: 'captions' },
    { src: `${FILM}descriptions.vtt`, lang: 'en', label: 'English', kind: 'descriptions' },
  ],
  annotations: [
    { kind: 'chapter', start: 0, end: 11.9, title: 'The mountain' },
    { kind: 'chapter', start: 11.9, end: 21.8, title: 'The search' },
    { kind: 'chapter', start: 21.8, end: 35.1, title: 'The loss' },
    { kind: 'chapter', start: 35.1, title: 'The desert' },
  ],
};

const root = document.querySelector<HTMLElement>('#player')!;
const all = (selector: string) => [...document.querySelectorAll<HTMLButtonElement>(selector)];
const press = (group: HTMLButtonElement[], chosen: HTMLButtonElement) =>
  group.forEach((button) => button.setAttribute('aria-pressed', String(button === chosen)));

const player = create(root, {
  manifest, lang: 'en', controls: { label: 'Sintel, shot by shot' }, plugins: { resume: false },
});

const layouts = all('[data-layout]');
const setLayout = (id: string) => {
  applyLayout(root, id as LayoutId);
  press(layouts, layouts.find((button) => button.dataset.layout === id)!);
};
// The controls set their own layout when the manifest arrives; this comes after.
player.on('manifest:resolve:ok', () => setLayout(wanted));
let wanted = narrow ? 'pip' : 'side-by-side';
setLayout(wanted);

const start = async () => {
  if (player.state === 'idle') await player.play().catch(() => {});
};

for (const button of layouts) {
  button.addEventListener('click', () => {
    wanted = button.dataset.layout!;
    setLayout(wanted);
    void start();
  });
}

// These press the player's own buttons, and show whatever state those are in.
const toggles = all('[data-press]');
const own = (id: string) => root.querySelector<HTMLButtonElement>(`[data-control="${id}"]`);
const isOn = (id: string) => own(id)?.getAttribute('aria-pressed') === 'true';
for (const button of toggles) {
  const id = button.dataset.press!;
  button.addEventListener('click', () => {
    const next = !isOn(id);
    void start().then(() => { if (isOn(id) !== next) own(id)?.click(); });
  });
}
new MutationObserver(() => {
  for (const button of toggles) button.setAttribute('aria-pressed', String(isOn(button.dataset.press!)));
}).observe(root, { subtree: true, childList: true, attributeFilter: ['aria-pressed'] });

document.querySelector('[data-keys]')!.addEventListener('click', () => {
  root.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true }));
});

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

for (const button of all('[data-copy]')) {
  button.addEventListener('click', async () => {
    await navigator.clipboard.writeText(button.closest('.copyable')!.querySelector('code')!.textContent!);
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = 'Copy'; }, 2000);
  });
}
