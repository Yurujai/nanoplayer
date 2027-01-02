# SweetAmp

An open source web video player that keeps two videos in sync, plays live and
recorded, and is accessible by design.

[![The SweetAmp player with an animated talk on the left, its slides on the right, and one control bar for both](demo/public/player.jpg)](https://sweetamp.com/)

**[Try it on sweetamp.com](https://sweetamp.com/)**

## Get started

```html
<div id="player"></div>
<script src="https://cdn.jsdelivr.net/npm/sweetamp@0.6.1"></script>
<script>
  SweetAmp.create('#player', { src: '/talk.mp4' });
</script>
```

Or with npm, `npm install sweetamp`:

```js
import { create } from 'sweetamp';

create('#player', { src: '/talk.mp4' });
```

`src` is an MP4, WebM, HLS or audio file. For a second video, captions, live and
the rest, pass a manifest instead, an object or the address of a JSON file:

```js
create('#player', { manifest: '/video.json' });
```

It says what to play. This one is a talk with its slides:

```json
{
  "id": "my-talk",
  "title": "My talk",
  "streams": [
    { "id": "camera", "role": "presenter", "audio": true,
      "sources": [{ "src": "camera.mp4", "type": "video/mp4" }] },
    { "id": "slides", "role": "presentation", "audio": false,
      "sources": [{ "src": "slides.mp4", "type": "video/mp4" }] }
  ],
  "textTracks": [
    { "src": "en.vtt", "lang": "en", "label": "English", "kind": "captions" }
  ]
}
```

Everything else is optional, and each feature switches on when the manifest brings it: captions if there
are tracks, chapters if there are chapters. The
[manifest reference](https://sweetamp.com/manifest/) has every field and an
example that plays.

> **First versions.** Until 1.0 the API may change between minor versions, so pin
> the one you use. The [changelog](CHANGELOG.md) says what changes.

## What you get

- **Two videos in sync,** recorded or live, side by side or one inside the other,
  plus an optional sign language interpreter.
- **Accessible.** Everything works from the keyboard and is announced to screen
  readers. WCAG 2.1 AA and EN 301 549 guide the design, and automatic checks run
  on every change.
- **Nothing downloaded until someone presses play,** with any number of players on
  a page.
- **MP4 and HLS,** live with rewind, audio only, trimming, and an intro and outro
  without a gap.
- **What viewers expect:** captions, chapters, transcript, thumbnails, quality,
  speed, picture in picture, casting, playlists, resume and links to a moment.
- **What platforms need:** analytics, xAPI and H5P.
- **Yours without a fork.** Colours are [CSS variables](packages/ui/README.md#theming),
  any plugin turns off in the configuration, and
  [any language](packages/ui/README.md#languages) can be added to the English and
  Spanish built in.

## Browsers

| | |
|---|---|
| Chrome, Firefox and Safari's engine, WebKit | Tested automatically on every change |
| Safari on iPhone | Tested by hand. iOS only allows full screen for one of the two videos |
| Edge and other Chromium browsers | Same engine as Chrome |

The code needs Chrome or Edge 105, Firefox 121 or Safari 16, or later.

What each browser does differently, and how the player deals with it, is in
[browser quirks](docs/browser-quirks.md).

## Documentation

| | |
|---|---|
| [Installing it](packages/sweetamp/README.md) | npm, `<script>`, Moodle and other AMD loaders, strict CSP, HLS, playlists |
| [React, Vue, Svelte and Angular](https://sweetamp.com/frameworks/) | A component to copy, also for Next.js, Nuxt and SvelteKit |
| [The manifest](packages/core/README.md#the-manifest) | Captions, chapters, live, audio only and the rest, with examples |
| [API reference](https://sweetamp.com/api/) | Options, methods, properties and events |
| [Guides](https://sweetamp.com/guides/) | Moodle, WordPress, many players on a page, coming from video.js, writing a plugin |
| [When something fails](https://sweetamp.com/help/) | What each error means: autoplay, captions, HLS, CORS, security policies |
| [Controls](packages/ui/README.md) | Options, keyboard, theming, languages and iframes |
| [Analytics and xAPI](https://sweetamp.com/analytics/) | What is sent, when, and how to receive it |
| [Demos](https://sweetamp.com/video/) | Every option, [live](https://sweetamp.com/live/) and a [playlist](https://sweetamp.com/playlist/) |

### Parts

`sweetamp` is everything, with controls. Each part can also be imported on its
own, to leave out what you do not use or build another interface:

```js
import { create } from 'sweetamp/core';
import { attachControls } from 'sweetamp/ui';
import 'sweetamp/captions';
```

<details>
<summary>All the parts</summary>

| Import | |
|---|---|
| [`sweetamp/core`](packages/core/) | Manifest, lifecycle, engines, sync and plugins. No UI |
| [`sweetamp/ui`](packages/ui/) | Accessible control bar, settings menu and layouts |
| [`sweetamp/hls`](packages/engine-hls/) | HLS engine on hls.js |
| [`sweetamp/captions`](packages/plugin-captions/) | Captions |
| [`sweetamp/chapters`](packages/plugin-chapters/) | Chapters: marks on the progress bar and a list in settings |
| [`sweetamp/pip`](packages/plugin-pip/) | Picture in picture: the video in the browser's floating window |
| [`sweetamp/audio-tracks`](packages/plugin-audio-tracks/) | Audio tracks: audio description and other languages, from the media |
| [`sweetamp/media-session`](packages/plugin-media-session/) | Lock screen, headphones and media keys, with title, chapter and poster |
| [`sweetamp/quality`](packages/plugin-quality/) | Quality: HLS levels or MP4 sources, or automatic |
| [`sweetamp/resume`](packages/plugin-resume/) | Resume where the viewer left off, locally or through your own store |
| [`sweetamp/transcript`](packages/plugin-transcript/) | Interactive transcript below the player: follow along, click to jump |
| [`sweetamp/xapi`](packages/plugin-xapi/) | Progress and completion to the LMS, as xAPI Video Profile statements |
| [`sweetamp/thumbnails`](packages/plugin-thumbnails/) | Thumbnails over the progress bar, from a WebVTT sprite file |
| [`sweetamp/cast`](packages/plugin-cast/) | Chromecast and AirPlay through the Remote Playback API |
| [`sweetamp/playlist`](packages/playlist/) | Several videos in a row: previous, next, a list, and the next one at the end |
| [`sweetamp/h5p`](packages/plugin-h5p/) | H5P activities at a time: the video pauses and the activity opens over it |
| [`sweetamp/time-links`](packages/plugin-time-links/) | Open a video at a minute from a link, and copy a link to the current one |
| [`sweetamp/sign-language`](packages/plugin-sign-language/) | Sign language interpreter: show or hide it, its corner and size, remembered |
| [`sweetamp/analytics`](packages/plugin-analytics/) | Player events, milestones and time watched to any analytics destination |
| [`sweetamp`](packages/sweetamp/) | All of the above, and the files for the `<script>` tag |

</details>

## Contributing

Bugs, ideas and code are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md).
If something does not work with your screen reader, keyboard or any other
assistive technology, [please tell us](https://github.com/Yurujai/sweetamp/issues/new/choose):
automatic checks do not find everything.

Security problems go [in private](SECURITY.md).

## License

[Apache-2.0](LICENSE): use it, change it and sell what you build with it. Just
keep the licence and the [notice](NOTICE).
