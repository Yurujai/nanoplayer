# @nanoplayer/plugin-thumbnails

Progress bar thumbnails for NanoPlayer, from a WebVTT sprite file.

```bash
npm install @nanoplayer/core @nanoplayer/ui @nanoplayer/plugin-thumbnails
```

```ts
import { create } from '@nanoplayer/core';
import { attachControls } from '@nanoplayer/ui';
import '@nanoplayer/plugin-thumbnails';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself when the manifest has `thumbnails`. `plugins: { thumbnails: false }` turns it off.

Already included in [`@nanoplayer/bundle`](../bundle/).

## What it does

Hovering the progress bar shows the picture of that point above the time.

```json
"thumbnails": "thumbs.vtt"
```

```text
WEBVTT

00:00:00.000 --> 00:00:05.000
thumbs.jpg#xywh=0,0,160,90

00:00:05.000 --> 00:00:10.000
thumbs.jpg#xywh=160,0,160,90
```

Image URLs are relative to the WebVTT file, fetched when playback starts or on
the first hover, not with the page.

More in the core's documentation: [Thumbnails](../core/README.md#thumbnails).
