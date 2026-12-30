# @nanoplayer/plugin-captions

Captions for NanoPlayer, drawn over the whole player and styled by each viewer.

```bash
npm install @nanoplayer/core @nanoplayer/ui @nanoplayer/plugin-captions
```

```ts
import { create } from '@nanoplayer/core';
import { attachControls } from '@nanoplayer/ui';
import '@nanoplayer/plugin-captions';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself when the manifest has caption or description tracks. `plugins: { captions: false }` turns it off.

Already included in [`@nanoplayer/bundle`](../bundle/).

## What it does

- **Captions** in a layer over the whole player, so they are not squeezed into
  one of the videos in side-by-side layouts. The browser still parses the
  WebVTT and handles the timing.
- **Caption style** in the settings menu: size, text colour, background and its
  opacity, font and edge. Remembered between visits.
- **Description tracks** (`"kind": "descriptions"`) get their own entry and are
  read out to screen readers, never drawn.

```json
"textTracks": [
  { "src": "en.vtt", "lang": "en", "label": "English", "kind": "subtitles", "default": true }
]
```

The site sets the starting look with the `--np-cue-*` CSS variables, listed in
[`@nanoplayer/ui`](../ui/README.md).

More in the core's documentation: [Captions](../core/README.md#captions).
