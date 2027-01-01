import type { Annotation, Stream, TextTrackDef } from '@sweetamp/core';

/** Side by side is too small on a phone. */
export const narrow = matchMedia('(max-width: 640px)').matches;

/** The explainer and its slides (see ../explainer/), for a page `base` away from the site root. */
export function film(base = '../') {
  const at = (file: string) => `${base}film/${file}`;
  const mp4 = (file: string) => [{ src: at(file), type: 'video/mp4', height: 720 }];
  return {
    at,
    duration: 40,
    picture: { id: 'film', role: 'presenter', label: 'Explainer', audio: true, sources: mp4('film.mp4') } satisfies Stream,
    notes: { id: 'notes', role: 'presentation', label: 'Slides', audio: false, sources: mp4('notes.mp4') } satisfies Stream,
    interpreter: { id: 'interpreter', role: 'interpreter', label: 'Sign language interpreter', audio: false,
      sources: [{ src: at('interpreter.mp4'), type: 'video/mp4' }] } satisfies Stream,
    intro: { sources: [{ src: at('intro.mp4'), type: 'video/mp4' }] },
    outro: { sources: [{ src: at('outro.mp4'), type: 'video/mp4' }] },
    /** The poster matches the layout it opens in, so pressing play moves nothing. */
    poster: (two: boolean) => at(!two ? 'poster.jpg' : narrow ? 'poster-pip.jpg' : 'poster-two.jpg'),
    thumbnails: at('thumbs.vtt'),
    textTracks: [
      { src: at('en.vtt'), lang: 'en', label: 'English', kind: 'captions', default: true },
      { src: at('es.vtt'), lang: 'es', label: 'Español', kind: 'captions' },
      { src: at('descriptions.vtt'), lang: 'en', label: 'English', kind: 'descriptions' },
    ] satisfies TextTrackDef[],
    chapters: [
      { kind: 'chapter', start: 0, end: 7.2, title: 'One talk, two videos' },
      { kind: 'chapter', start: 7.2, end: 14, title: 'Always in step' },
      { kind: 'chapter', start: 14, end: 20.8, title: 'Each viewer chooses' },
      { kind: 'chapter', start: 20.8, end: 28.2, title: 'For everyone' },
      { kind: 'chapter', start: 28.2, end: 34.5, title: 'Make it yours' },
      { kind: 'chapter', start: 34.5, title: 'Two videos. One player.' },
    ] satisfies Annotation[],
  };
}
