# @nanoplayer/plugin-cast

Chromecast and AirPlay for NanoPlayer, through the Remote Playback API.

```bash
npm install @nanoplayer/core @nanoplayer/ui @nanoplayer/plugin-cast
```

```ts
import { create } from '@nanoplayer/core';
import { attachControls } from '@nanoplayer/ui';
import '@nanoplayer/plugin-cast';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself and shows its button only when a device is available. `plugins: { cast: false }` turns it off.

Already included in [`@nanoplayer/bundle`](../bundle/).

## What it does

A button in the bar opens the browser's own device picker. Chrome (desktop and
Android) and Safari (macOS and iOS) implement the API, so there is no SDK to
load nor receiver app to register, and the control bar keeps working.

## Limits

- **One video is sent**, the one with the sound.
- **AirPlay does not work through hls.js.** It does with MP4, or where Safari
  plays the HLS natively.
- **Not tried yet on a real Chromecast or Apple TV.** Reports are welcome.

More in the core's documentation: [Chromecast and AirPlay](../core/README.md#chromecast-and-airplay).
