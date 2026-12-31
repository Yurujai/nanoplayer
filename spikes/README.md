# Spikes

Experiments done before writing the architecture, to validate what could sink the
project. The code is throwaway: what survives are the conclusions.

## [S1 · Dual-stream sync](s1-dual-sync/)

**Can two videos be kept in sync with nothing but native `<video>`?** Yes.
Median drift of 9.8 ms and p95 of 14.3 ms in Chrome — one frame at 30 fps is
33 ms — recovering in every scenario tried.

Main finding: **hysteresis is mandatory**. Without separating the engage
threshold from the release threshold, the controller leaves a permanent 28.8 ms
offset.

## [S2 · Device matrix](s2-device-matrix/)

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

## [S5 · Live dual stream](s5-live-dual/)

**Can two independent HLS live streams be synchronized?** Yes, **but only with
`EXT-X-PROGRAM-DATE-TIME`** in both playlists. Without that tag the correction
does not just get worse: **there is no way to measure** whether they are in
sync, because in a live stream `currentTime` starts from the moment each stream
began loading.

That is why the synchronizer has a live mode that compares absolute time, and
why without the tag the player **does not correct** rather than pretend. In
Wowza the property is `cupertinoEnableProgramDateTime`, off by default.

## [S6 · Intro and outro chaining](s6-chaining/)

**Can the intro hand over to the content —and the content to the outro—
without a visible gap?** Yes, but only by starting the next piece **600 ms
before** the current one ends, muted, and switching on its first frame: 0 ms
gap on Chromium, WebKit and an iPhone 17 Pro with Safari 26.5.

## Running them

They need Node, pnpm and ffmpeg. Test media are not versioned: each
`gen-media.sh` generates its own.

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

S1, S2 and S6 are also published with the website, to open them on a phone:
[sync](https://sweetamp.com/spikes/s1-dual-sync/),
[device probe](https://sweetamp.com/probe/) and
[chaining](https://sweetamp.com/spikes/s6-chaining/).
