import type { Manifest } from './manifest.js';

const TYPES: Record<string, string> = {
  m3u8: 'application/vnd.apple.mpegurl',
  webm: 'video/webm',
  ogv: 'video/ogg',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/ogg',
  wav: 'audio/wav',
  flac: 'audio/flac',
};

/** Short and stable, to tell names apart; nothing depends on it being secret. */
function digest(text: string): string {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/**
 * The address names the video for the saved position, links to a moment and
 * analytics. Its query only as a digest: signed addresses carry a key there,
 * and "copy link to this moment" would hand it out.
 */
function idFrom(url: URL): string {
  if (!/^https?:$/.test(url.protocol)) return digest(url.href);
  const path = url.origin === location.origin ? url.pathname : url.host + url.pathname;
  return url.search ? `${path}~${digest(url.search)}` : path;
}

/** The manifest of a single video or sound, from nothing but its address. */
export function manifestFromSrc(src: string): Manifest {
  const url = new URL(src, document.baseURI);
  const extension = /\.(\w+)$/.exec(url.pathname)?.[1]?.toLowerCase() ?? '';
  return {
    id: idFrom(url),
    // MP4 for anything else: browsers look at the file itself, and refuse some
    // types they can play, such as .mov, if told their real name.
    streams: [{
      id: 'main', role: 'presenter', audio: true,
      sources: [{ src, type: TYPES[extension] ?? 'video/mp4' }],
    }],
  };
}
