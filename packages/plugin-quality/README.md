# @nanoplayer/plugin-quality

Quality picker for NanoPlayer: HLS levels or MP4 sources, or automatic.

```bash
npm install @nanoplayer/core @nanoplayer/ui @nanoplayer/plugin-quality
```

```ts
import { create } from '@nanoplayer/core';
import { attachControls } from '@nanoplayer/ui';
import '@nanoplayer/plugin-quality';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself when there are two or more qualities. `plugins: { quality: false }` turns it off.

Already included in [`@nanoplayer/bundle`](../bundle/).

## What it does

Adds a **Quality** entry to the settings menu. With hls.js the choices are the
playlist's levels plus automatic; with MP4, the sources that declare a
`height`, switched keeping the position.

```json
"sources": [
  { "src": "cam-720.mp4", "type": "video/mp4", "height": 720 },
  { "src": "cam-360.mp4", "type": "video/mp4", "height": 360 }
]
```

With several streams the others follow the choice. Native HLS (Safari, iOS)
offers none: the browser decides.

More in the core's documentation: [Quality](../core/README.md#quality).
