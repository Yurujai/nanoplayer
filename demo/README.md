# Demo

The project's public website. Eleven pages served by the same Vite, published at
the root of GitHub Pages:

| | |
|---|---|
| [`index.html`](index.html) | **Landing page.** The player itself, with buttons that show what it does, how to install it, and links to the rest |
| [`video/`](video/index.html) | **Video demo.** The full player with MP4, single or dual, with or without intro and outro |
| [`live/`](live/index.html) | **Live demo.** Dual live on a public test channel |
| [`playlist/`](playlist/index.html) | **Playlist demo.** Three items in a row: one video, two in sync with chapters, and two with intro and outro |
| [`bench/`](bench/index.html) | **Test bench** for the core, with the raw lifecycle |
| [`manifest/`](manifest/index.html) | **Manifest reference.** Every field, and a complete example that plays |
| [`frameworks/`](frameworks/index.html) | **Frameworks.** A plain HTML page, and a component to copy for React, Vue, Svelte and Angular |
| [`api/`](api/index.html) | **API reference.** Options, methods, properties and events |
| [`guides/`](guides/index.html) | **Guides.** Moodle, WordPress, many players, your own server, coming from video.js and writing a plugin |
| [`help/`](help/index.html) | **When something fails.** What each error means and what to look at |
| [`analytics/`](analytics/index.html) | **Analytics and xAPI.** How viewing data is sent and what, with a live log |

The manifest reference shows [`public/manifest/example.json`](public/manifest/example.json)
and [`live.json`](public/manifest/live.json) as served. A test in the core
fails when a field is added to the types and not to them, so the page cannot
fall behind. Another test does the same for the API reference.

```bash
./gen-media.sh     # needs ffmpeg; generates the videos with a burned-in timecode
pnpm install
pnpm --filter @sweetamp/demo dev    # http://localhost:5180
```

The site points at the packages' **source**, not their build: changes show up
at once while developing. Every page shares its styles,
[`src/site.css`](src/site.css), and its header and footer, which
[`site-chrome.ts`](site-chrome.ts) puts in place of `<!-- header -->` and
`<!-- footer -->`. The buttons over the players are in
[`src/stage.ts`](src/stage.ts).

The videos live in [`public/film/`](public/film/) and are versioned: a
40-second explainer and its slides, intro, outro and a card where an interpreter
would be. The explainer is drawn with code, in [`explainer/`](explainer/):
`scenes.js` has the pictures, `render.mjs` makes the videos and `sound.mjs` the
soundtrack. The narration is the voice `af_heart` of
[Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), at speed 0.9.
[`src/film.ts`](src/film.ts) describes them once for every page. Only the test
bench uses the generated media, for its burned-in timecode.

The old addresses (`/demo/` and `/demo/banco.html`) are redirected by the Pages
workflow, so links already shared keep working.

---

## Video demo (`video/`)

It is what an integrator would write: `create()`. The only demo-specific part is switching manifests without
reloading, done the way anyone would: destroy the player and create another,
keeping the position. Turning the intro on mid-video **does not replay it**:
playback carries on where it was.

- **While the poster shows there is no `<video>` in the DOM** and not a byte of
  video has been downloaded.
- **Captions switch on by themselves** because the manifest has `textTracks`.
- **Layouts are also in the settings menu**, under *Layout*, and only appear in dual.
- **Intro and outro** are off by default, so a first-time visitor does not
  see an intro before anything else.

This is the page CI drives with `e2e/a11y.mjs`, `e2e/keyboard.mjs` and
`e2e/chaining.mjs`; `a11y.mjs` also audits all the others.

## Live demo (`live/`)

GitHub Pages only serves static files, so the live stream comes from outside:
**[ireplay.tv](https://ireplay.tv/)'s public test channel**, on air 24/7 with
about 25 minutes of DVR window, open CORS and `EXT-X-PROGRAM-DATE-TIME`, the
requirement for syncing two live streams (spike [S5](../spikes/s5-live-dual/)).
Its terms ask for a link wherever it is used, and the page has one.

- **Both streams are the same channel:** the main playlist, with audio, plays
  the camera, and a video-only rendition plays the slides. That is why sync is
  visible by eye: both halves show the same frame.
- **It opens live.** The channel declares `EXT-X-START:TIME-OFFSET=36`, which
  asks to start almost 25 minutes behind. The player honours it because it is
  the standard; the demo jumps to the edge once, as soon as it is known.
- **If the channel goes down, so does the demo.** It is a third-party
  dependency, and the page says so. To use another one, change `SOURCES` in
  [`src/live.ts`](src/live.ts).

## Test bench (`bench/`)

It uses the public API exactly as an integrator would — if anything here needed
to bypass it, the API would be wrong. The difference is that the lifecycle steps
are buttons, because that is precisely what is worth showing.

**Seven scenarios**, picked from the drop-down: single stream, dual stream, the
same two over HLS, audio only, audio with slides, trimmed, and an invalid
manifest with two audio tracks.

### What it shows

**The lazy lifecycle, with the numbers in sight.** The network request counter
and the `<video>` element counter change as the state advances:

| State | Requests | `<video>` elements |
|---|---|---|
| `idle` | 0 | 0 |
| `resolved` | 1 | 0 |
| `attached` | 1 | 2 |

**That the synchronizer really corrects.** *Desync by 400 ms* introduces the
offset on purpose; drift and the loop action show live, and the value goes back
under the 33 ms of one frame. Spike S1 measured a 9.8 ms median.

**That detaching the engine keeps the position.** Press *Detach engine*
mid-playback: the `<video>` elements leave the DOM, the decoders are released
and the position is kept. Attaching again carries on where it was. That is what
makes a page with many players viable — S2 measured the browser ceiling at 17
elements (WebKit) and 18 (Blink).

**That the engine is chosen by capability, not by conditionals.** In the HLS
scenario hls.js wins where MediaSource exists and the native engine elsewhere,
with nothing else in the manifest changing. The `engine:attach:ok` event says
which one won.

**That the bus reports everything.** The event log is literally what
`bus.onAny()` sees, which is where analytics will plug in without touching the
core.

**That validation is not decorative.** The manifest with two audio tracks fails
with the reason: *"playing two tracks at once does not work on iOS"*.
Validation messages are in English on purpose: integrators read them in the
console, and they are what ends up pasted into a search engine.
