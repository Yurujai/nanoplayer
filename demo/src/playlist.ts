import { createPlaylist, type Manifest } from 'sweetamp';
import './copy';
import { film } from './film';

const sintel = film();
const common = { textTracks: sintel.textTracks, thumbnails: sintel.thumbnails };
/** What each video shows, for the list above the player. */
const VIDEOS: Array<{ manifest: Manifest; summary: string; two: boolean }> = [
  {
    summary: 'One video', two: false,
    manifest: { id: 'playlist-1', title: 'The film', duration: sintel.duration, poster: sintel.poster(false),
      streams: [sintel.picture], ...common },
  },
  {
    summary: 'Two videos, with chapters', two: true,
    manifest: { id: 'playlist-2', title: 'Shot by shot', duration: sintel.duration, poster: sintel.poster(true),
      streams: [sintel.picture, sintel.notes], annotations: sintel.chapters, ...common },
  },
  {
    summary: 'Two videos, intro and outro', two: true,
    manifest: { id: 'playlist-3', title: 'The desert', poster: sintel.poster(true),
      streams: [sintel.picture, sintel.notes], ...common,
      annotations: [{ kind: 'trim', start: 32, end: 40 }], intro: sintel.intro, outro: sintel.outro },
  },
];

const list = createPlaylist('#player', {
  items: VIDEOS.map((v) => v.manifest),
  lang: 'en',
  controls: { label: 'Playlist player' },
  plugins: { resume: false },
});

// The list above the player: the same items, kept in step with the bar's.
const queue = document.getElementById('queue')!;
const buttons = VIDEOS.map((video, i) => {
  const item = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML = `<span class="n">${i + 1}</span><span class="what">`
    + `<b></b><span></span><span class="now" hidden>Now playing</span></span>`;
  button.querySelector('b')!.textContent = video.manifest.title ?? '';
  button.querySelector('.what > span')!.textContent = video.summary;
  button.addEventListener('click', () => list.go(i));
  item.appendChild(button);
  queue.appendChild(item);
  return button;
});

const stage = document.querySelector<HTMLElement>('.stage')!;
const mark = (index: number) => {
  stage.dataset.shape = VIDEOS[index]!.two ? 'wide' : 'one';
  buttons.forEach((b, i) => {
    if (i === index) b.setAttribute('aria-current', 'true');
    else b.removeAttribute('aria-current');
    (b.querySelector('.now') as HTMLElement).hidden = i !== index;
  });
};
list.onChange(mark);
mark(list.index);
