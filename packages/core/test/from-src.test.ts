// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { manifestFromSrc } from '../src/from-src.js';
import { create } from '../src/sweetamp.js';
import { isAudioOnlyManifest } from '../src/manifest-queries.js';
import { validateManifest } from '../src/validate.js';

const typeOf = (src: string) => manifestFromSrc(src).streams[0]!.sources[0]!.type;
const idOf = (src: string) => manifestFromSrc(src).id;

beforeEach(() => { document.body.innerHTML = '<div id="p"></div>'; });

describe('a manifest from a file address', () => {
  it('is valid and plays that address as it was written', () => {
    const m = manifestFromSrc('media/talk.mp4');
    expect(validateManifest(m)).toMatchObject({ ok: true, warnings: [] });
    expect(m.streams[0]!.sources[0]!.src).toBe('media/talk.mp4');
  });

  it('knows HLS, WebM and audio, whatever the case or the query', () => {
    expect(typeOf('a.m3u8?token=1')).toBe('application/vnd.apple.mpegurl');
    expect(typeOf('https://cdn.test/A.WEBM#t=3')).toBe('video/webm');
    expect(typeOf('a.mp3')).toBe('audio/mpeg');
    expect(isAudioOnlyManifest(manifestFromSrc('a.mp3'))).toBe(true);
  });

  it('takes anything else as MP4', () => {
    for (const src of ['a.mp4', 'a.mov', '/video/123', 'https://cdn.test/v1.2/get?f=a.webm']) {
      expect(typeOf(src)).toBe('video/mp4');
    }
  });

  it('names different videos differently, and the same one always the same', () => {
    expect(idOf('/a/v.mp4')).not.toBe(idOf('/b/v.mp4'));
    expect(idOf('/v?id=1')).not.toBe(idOf('/v?id=2'));
    expect(idOf('https://cdn.test/v.mp4')).not.toBe(idOf('/v.mp4'));
    expect(idOf('/v.mp4#t=10')).toBe(idOf('/v.mp4'));
  });

  it('keeps the keys of a signed address out of the name', () => {
    expect(idOf('/v.mp4?Signature=secret')).not.toContain('secret');
    expect(idOf('data:video/mp4;base64,AAAA')).not.toContain('AAAA');
  });
});

describe('create() with src', () => {
  it('needs no manifest', async () => {
    const p = create('#p', { src: '/talk.mp4', registry: false });
    expect((await p.resolve()).streams).toHaveLength(1);
  });

  it('takes one of the two, never both nor none', () => {
    expect(() => create('#p', { src: 'a.mp4', manifest: '/m.json' })).toThrow(/either/);
    expect(() => create('#p', {})).toThrow(/needs what to play/);
    expect(() => create('#p', { src: '' })).toThrow(/needs what to play/);
  });
});
