# SweetAmp

Multi-stream, accessible and extensible web video player.

[![The SweetAmp player with a film on the left, notes about the shot on the right, and one control bar for both](demo/public/player.jpg)](https://sweetamp.com/)

**[Try it on sweetamp.com](https://sweetamp.com/)**

<sub>Film: [Sintel](https://durian.blender.org/), © Blender Foundation, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).</sub>

```html
<div id="player"></div>
<script src="https://cdn.jsdelivr.net/npm/sweetamp@0.1.1"></script>
<script>
  SweetAmp.create('#player', { manifest: '/api/video/123' });
</script>
```

Or from npm, with `npm install sweetamp`:

```js
import { create } from 'sweetamp';

create('#player', { manifest: '/api/video/123' });
```

Every plugin comes included and switches on from what the manifest brings:
captions if it has tracks, chapters if it has chapters, HLS if it plays HLS.

> **Status: first versions.** Until 1.0 the API may change between minor
> versions, so pin the one you use. What changes is in the
> [changelog](CHANGELOG.md).

---

## Why

Four requirements, drawn from running video in production, that shape the
whole architecture:

**Accessibility you can verify.** WCAG 2.1 AA and EN 301 549 as an
architectural requirement, checked automatically in CI. Accessibility added at
the end always costs more and always comes out worse.

**No network until the user asks.** A page can hold as many players as it
needs. Creating one downloads nothing: no metadata, no manifest, not a byte of
video. And an exclusive-playback policy keeps them from competing.

**Configuration, not forks.** Turning any plugin on or off is runtime
configuration. You never need a custom build to change which features are on.

**Theming without forks.** CSS variables documented as a stable API, to
redesign the look without touching the player's code.

The thesis, in one sentence: **a player that never makes you fork it.**

---

## What works today

| | |
|---|---|
| **Playback** | Single stream, synchronized dual stream, audio only with artwork, and audio with slides |
| **Formats** | MP4 through the native engine; HLS through lazily loaded [hls.js](packages/engine-hls/), downloaded only when needed |
| **Trim** | The `trim` annotation remaps the visible timeline without touching the media: duration, position and seeks are in trimmed time |
| **Intro and outro** | Chained without a visible gap; the intro can be skipped, the outro cannot |
| **Live** | DVR window, jump to the edge, per-stream waiting with retries, and a distinction between "not started yet" and "interrupted" |
| **Sync** | Proportional control with hysteresis and per-engine profiles. Live streams are measured by absolute time (`EXT-X-PROGRAM-DATE-TIME`), not by `currentTime` |
| **Interface** | Accessible control bar, fully keyboard-operable, and a settings menu of stacked panels with YouTube's ergonomics |
| **Layouts** | Side by side, picture in picture, speaker only and slides only |
| **Many players, one page** | Shared registry with exclusive playback and batched manifest resolution: however many players, one request |
| **Plugins** | Registry with topological order and UI slots. Plugins declare their condition and switch on by themselves from the manifest, each player with its own |
| **Chapters** | Marks on the progress bar, the current chapter on screen and announced to screen readers, and a list in settings to jump to one |
| **Theming** | Documented CSS variables, no Shadow DOM |
| **Installation** | One npm package, whole or by parts, or one `<script>` tag and three lines, kept as light as possible. Also UMD for AMD loaders, and the stylesheet as a file for sites with a strict CSP |
| **Errors** | A `code` to decide what the user is told —translatable— and an English `message` as a diagnostic for integrators |
| **Languages** | Spanish and English built in, with an open catalogue: adding another —or changing one word— is configuration, not a fork. Times and percentages are formatted by `Intl`, so they come out right in any language |

The core has **no runtime dependencies**, and hls.js is only downloaded the
first time HLS has to play: whoever plays MP4 does not pay for it.

### Parts

`sweetamp` is everything, with controls. Each part can also be imported on its
own, to build a player with only some of them or with another interface:

```js
import { create } from 'sweetamp/core';
import { attachControls } from 'sweetamp/ui';
import 'sweetamp/captions';
```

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

## What is missing

In order of what blocks the most people:

- **Demo.** The multi-instance case has nowhere to be seen, and spike S5 is not
  published on Pages. The live demo depends on a third-party public test
  channel.

---

## Browser quirks

Much of the code exists to work around measured browser behaviour — iOS not
preloading, WebKit and hls.js seeking, one audio track at a time on iPhone, and
more. Each one is catalogued, with how it was found and which test guards it,
in [`docs/browser-quirks.md`](docs/browser-quirks.md).

---

## Spikes

Before writing architecture, validate what could sink the project. Throwaway
code: what survives are the conclusions.

### [S1 · Dual-stream sync](spikes/s1-dual-sync/) ✅

**Can two videos be kept in sync with nothing but native `<video>`?** Yes.
Median drift of 9.8 ms and p95 of 14.3 ms in Chrome — one frame at 30 fps is
33 ms — recovering in every scenario tried.

Main finding: **hysteresis is mandatory**. Without separating the engage
threshold from the release threshold, the controller leaves a permanent 28.8 ms
offset.

### [S2 · Device matrix](spikes/s2-device-matrix/) ✅

**What can each device take?** Measured on Blink, desktop Safari and two
iPhones. A single self-contained HTML file anyone opens on their phone, which
returns a report.

| Engine | Videos at once | Drift p95 | Container full screen |
|---|---|---|---|
| Blink (Chrome) | 18 | 15 ms | yes |
| WebKit (Safari, Mac) | 17 | 54 ms | yes |
| WebKit (iPhone) | 17 | 209 ms | **no** |

The answer to the decisive question was no: **iPhone has no container full
screen**, so full-screen dual stream is impossible, and it is an iOS limitation,
not a WebKit one. Hence the button hides where policy forbids it instead of
sitting there doing nothing.

### [S5 · Live dual stream](spikes/s5-live-dual/) ✅

**Can two independent HLS live streams be synchronized?** Yes, **but only with
`EXT-X-PROGRAM-DATE-TIME`** in both playlists. Without that tag the correction
does not just get worse: **there is no way to measure** whether they are in
sync, because in a live stream `currentTime` starts from the moment each stream
began loading.

That is why the synchronizer has a live mode that compares absolute time, and
why without the tag the player **does not correct** rather than pretend. In
Wowza the property is `cupertinoEnableProgramDateTime`, off by default.

### [S6 · Intro and outro chaining](spikes/s6-chaining/) ✅

**Can the intro hand over to the content —and the content to the outro—
without a visible gap?** Yes, but only by starting the next piece **600 ms
before** the current one ends, muted, and switching on its first frame: 0 ms
gap on Chromium, WebKit and an iPhone 17 Pro with Safari 26.5.

---

## Development

Requirements: Node 22.12+, pnpm, ffmpeg.

```bash
pnpm install
pnpm test          # unit tests
pnpm typecheck
```

The accessibility audit runs on the demo's build, not on the dev server —
auditing what is actually deployed is more faithful:

```bash
pnpm --filter @sweetamp/demo build
cd e2e && node a11y.mjs --serve ../demo/dist
node keyboard.mjs --serve ../demo/dist
node responsive.mjs --serve ../demo/dist
node chaining.mjs --serve ../demo/dist
```

### The demo

```bash
cd demo
./gen-media.sh     # generates the test videos with ffmpeg
pnpm --filter @sweetamp/demo dev      # http://localhost:5180
```

It is the public website: a landing page explaining what the player is, a video
demo, a live demo on a public test channel, the core's **test bench**, and two
reference pages: the **manifest**, every field with a complete example that
plays (`demo/public/manifest/example.json`, kept in step with the types by a
test), and **analytics and xAPI**, how viewing data is sent and what. See
[`demo/README.md`](demo/README.md).

### The spikes

```bash
# S1 — sync bench
cd spikes/s1-dual-sync
./gen-media.sh && pnpm install
node serve.mjs 8099     # http://127.0.0.1:8099 to see it
node measure.mjs        # automatic measurement

# S2 — device probe
cd spikes/s2-device-matrix
./gen-media.sh && pnpm install
node build.mjs          # -> dist/sweetamp-probe.html
node verify.mjs         # check the probe before handing it out

# S5 — live dual stream
cd spikes/s5-live-dual
./stream.sh             # two live broadcasts started together
node serve.mjs 8170     # serves the playlists WITHOUT caching: essential for live
node measure.mjs 30
```

Test media are not versioned: they are regenerated with `gen-media.sh`.

### Publishing

Every push to `main` publishes the website and the S1, S2 and S6 benches to
GitHub Pages. CI runs the tests, the typecheck, the accessibility audit, the
keyboard walk and the chaining check, and they **block the merge**:
accessibility that is not checked automatically gets lost without anyone
noticing, which is exactly what this project exists to prevent.

### Releasing

Only `packages/sweetamp` is published: it gathers the others, which are private.
[`CHANGELOG.md`](CHANGELOG.md) needs a section for the version:

```bash
node scripts/release.mjs --set 0.1.1
pnpm build && node scripts/release.mjs     # rehearsal: uploads nothing
```

Commit, push, and once CI passes, tag it: `git tag v0.1.1 && git push origin
v0.1.1`. The tag publishes to npm and opens the GitHub release.

---

## License

[Apache-2.0](LICENSE). Permissive, with a patent grant.

A deliberate choice: anyone can use SweetAmp, modify it, build it into
proprietary products and sell it, without asking. In a web player adoption is
the value, and legal friction is the first thing that rules an option out when
someone evaluates what to integrate.

Contributions come in under the same licence by default, per section 5 of
Apache-2.0 itself. No CLA to sign.
