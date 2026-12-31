import type { Annotation, Stream, TextTrackDef } from '@sweetamp/core';

/** Side by side is too small on a phone. */
export const narrow = matchMedia('(max-width: 640px)').matches;

/** The film and our notes on it, for a page `base` away from the site root. */
export function film(base = '../') {
  const at = (file: string) => `${base}film/${file}`;
  const mp4 = (file: string) => [{ src: at(file), type: 'video/mp4', height: 540 }];
  return {
    at,
    duration: 40,
    picture: { id: 'film', role: 'presenter', label: 'Film', audio: true, sources: mp4('film.mp4') } satisfies Stream,
    notes: { id: 'notes', role: 'presentation', label: 'Shot notes', audio: false, sources: mp4('notes.mp4') } satisfies Stream,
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
      { kind: 'chapter', start: 0, end: 11.9, title: 'The mountain' },
      { kind: 'chapter', start: 11.9, end: 21.8, title: 'The search' },
      { kind: 'chapter', start: 21.8, end: 35.1, title: 'The loss' },
      { kind: 'chapter', start: 35.1, title: 'The desert' },
    ] satisfies Annotation[],
  };
}
