# SweetAmp

An accessible web video player. It keeps several videos in sync, plays live and
recorded, and comes with captions, chapters, a transcript, quality, playlists
and more. Kept as light as possible, and nothing is downloaded until someone
presses play.

[![The SweetAmp player with an animated talk on the left, its slides on the right, and one control bar for both](https://sweetamp.com/player.jpg)](https://sweetamp.com/)

**[Try it on sweetamp.com](https://sweetamp.com/)**

```bash
npm install sweetamp
```

```js
import { create } from 'sweetamp';

create('#player', { src: '/talk.mp4' });
```

Or without npm or a build:

```html
<div id="player"></div>
<script src="https://cdn.jsdelivr.net/npm/sweetamp@0.6.1"></script>
<script>
  SweetAmp.create('#player', { src: '/talk.mp4' });
</script>
```

Pin the version, as above, or copy `dist/sweetamp.min.js` to your own server.

## One file, or a manifest

`src` is the address of a single video or sound, and its ending says what it is:
`.m3u8` is HLS, `.webm`, `.mp3`, `.m4a` and the like are themselves, and anything
else is taken as MP4.

A second video, captions, chapters, live, a title or several qualities need a
[manifest](../core/README.md#the-manifest), an object or the address of a JSON
file. So does an address that changes on every visit, as signed ones do: without
a manifest the address names the video, and the saved position would be lost.

```js
create('#player', { manifest: '/api/video/123' });
```

## React, Vue, Svelte and Angular

Create the player when the component appears and destroy it when it goes. In
React:

```jsx
import { useEffect, useRef } from 'react';
import { create } from 'sweetamp';

export function Video({ src, poster }) {
  const box = useRef(null);

  useEffect(() => {
    const player = create(box.current, { src, poster });
    return () => player.destroy();
  }, [src, poster]);

  return <div ref={box} />;
}
```

The others, and Next.js, Nuxt and SvelteKit:
[sweetamp.com/frameworks](https://sweetamp.com/frameworks/).

## The manifest decides

Everything comes included, and each plugin switches on from what the
[manifest](../core/README.md#the-manifest) brings: captions if it has tracks,
chapters if it has chapters, the sign language controls if there is an
interpreter. Configuration has the last word:

```js
create('#player', {
  manifest,
  plugins: {
    cast: false,                                          // never
    analytics: { endpoint: 'https://stats.example.org' }, // needs to be told where
  },
});
```

[Analytics](../plugin-analytics/) and [xAPI](../plugin-xapi/) never switch on by
themselves: a manifest must not decide where your viewers' data goes.

## Only some parts

`create()` attaches the controls; `controls: false` leaves them out, and an
object configures them. To leave code out too, import the parts:

```js
import { create } from 'sweetamp/core';
import { attachControls } from 'sweetamp/ui';
import 'sweetamp/captions';
```

`core`, `ui`, `hls`, `playlist`, `captions`, `chapters`, `transcript`,
`thumbnails`, `quality`, `audio-tracks`, `pip`, `cast`, `media-session`,
`resume`, `time-links`, `sign-language`, `h5p`, `analytics` and `xapi`. They
[share one core](https://github.com/Yurujai/sweetamp#parts), so any mix works
together.

Do not mix them with the `<script>` file on one page: it carries its own core,
and neither would see the other's plugins and players.

## Files

| File | What for |
|---|---|
| `sweetamp.min.js` | IIFE. Leaves the global `SweetAmp`. **The one for the `<script>` tag** |
| `sweetamp.umd.js` | UMD. For AMD loaders —RequireJS, Moodle— and CommonJS |
| `sweetamp.css` | The stylesheet as a file, for a strict CSP |

**UMD does not replace the IIFE**, even if it looks like it. UMD checks
`define.amd` first: on a page that already loads RequireJS, a UMD
`<script src>` registers as an anonymous module and **creates no global**. It
would stop working exactly on the platform where it is needed most. So both
ship, and CI checks each does its job with an AMD loader present.

## With a strict CSP

`injectStyles()` creates an inline `<style>`, and a `style-src 'self'` policy
without `'unsafe-inline'` blocks it **silently**: the player has no styles and
there is no error to look at. That is the normal case on sites with
strict security rules.

The way out is to serve the stylesheet as one more resource, and your own code
as a file too, since the same policies block a `<script>` with code inside:

```html
<link rel="stylesheet" href="/path/sweetamp.css">
<div id="player"></div>
<script src="/path/sweetamp.min.js"></script>
<script src="/path/my-player.js"></script>
```

```js
// my-player.js
SweetAmp.create('#player', {
  manifest: '/api/video/123',
  controls: { injectStyles: false },
});
```

With everything on your own server, this is the whole policy. The last line is
only for HLS, which hls.js feeds to the video as `blob:`:

```text
default-src 'self';
media-src 'self' blob:; worker-src 'self' blob:
```

If the videos, captions or manifests are on another server, add it to
`media-src` and `connect-src`; H5P activities, to `frame-src`.

Through npm, import the stylesheet like this:

```js
import 'sweetamp/sweetamp.css';
```

Checked in CI with the CSP really set by header, not simulated: zero violations
and the styles applied.

## Playlists

Several videos in a row, each with the same configuration:

```js
const list = SweetAmp.createPlaylist('#player', {
  items: ['/api/video/1', '/api/video/2', { manifest: '/api/video/3', title: 'Entropy' }],
  // start: 0, autoAdvance: true, loop: false, and any create() option
});
list.next(); list.previous(); list.go(2); list.player;  // the current Player
```

The bar gains previous and next, and the settings menu the list. When a
video ends the next one starts; `loop` goes from the last back to the first.
Each item is a fresh player in the same container: a player belongs to one
manifest. With npm, `createPlaylist` is an export of `sweetamp`.

## HLS

From npm there is nothing to do: hls.js is installed along and downloaded only
the first time HLS plays.

The `<script>` file carries the HLS engine but **not hls.js**: loading it is one
more tag, from any CDN or your own server, before the player.

```html
<script src="https://cdn.jsdelivr.net/npm/hls.js@1.7.5/dist/hls.min.js"
        integrity="sha384-OYXwUsBNRex9vwWB4Qxhv5BJQXmysScivKT6Q/AC3xiCOcczxtUcVMrTZ4DbM7M2"
        crossorigin="anonymous"></script>
<script src="https://cdn.jsdelivr.net/npm/sweetamp@0.6.1"></script>
```

| | HLS |
|---|---|
| Chrome, Firefox, Edge | **With hls.js** on the page (`window.Hls`) |
| Safari and iOS | **Yes**, with or without hls.js. With it on the page, hls.js plays, except on iPhones before iOS 17.1 |
| MP4 everywhere | Yes, nothing extra |

- **Why not inside.** It is far heavier than the whole player, and MP4-only
  pages would pay for it; and each site can pick the version and where it comes from: its own
  server, if its CSP allows no third parties.
- **Any 1.x.** Tested with 1.7. The example pins a version so the `integrity`
  hash holds.
- **`defer` and `async` work.** The engine is chosen when playback starts, not
  when the player is created, so hls.js only has to be there by then.
- **Without it,** Safari and iOS play HLS by themselves, and so do browsers that
  learn to. The others say that they cannot play the video.

Checked in CI on the built file in Chrome and Firefox (`e2e/script-tag.mjs`): the page's
hls.js plays the stream, and the file contains none of it.

## Languages

English and Spanish out of the box; the rest is configuration:

```js
SweetAmp.create('#player', { manifest, lang: 'eu', strings: {
  eu: { 'ui.play': 'Erreproduzitu' },
} });
```

See [`sweetamp/ui`](../ui/README.md#languages).
