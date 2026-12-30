# @nanoplayer/plugin-h5p

H5P activities in NanoPlayer: the video pauses and the activity opens over it.

```bash
npm install @nanoplayer/core @nanoplayer/ui @nanoplayer/plugin-h5p
```

```ts
import { create } from '@nanoplayer/core';
import { attachControls } from '@nanoplayer/ui';
import '@nanoplayer/plugin-h5p';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself when the manifest has `h5p` annotations. `plugins: { h5p: false }` turns it off.

Already included in [`@nanoplayer/bundle`](../bundle/).

## What it does

Each activity is marked on the progress bar. Playing through its `start` pauses
the video and opens it over the player, as a dialog: Escape or **Continue the
video** goes on. Seeking over one does not open it.

```json
"annotations": [
  { "kind": "h5p", "start": 300, "data": { "src": "https://lms.example/h5p/embed.php?id=7", "title": "Quick check" } }
]
```

`data.src` is the content's **embed URL**, the one Moodle, H5P.com or WordPress
give. Only `http(s)` URLs are accepted, and the iframe is sandboxed.

## Limits

- **Results stay with whatever hosts the activity:** the player does not
  collect them.
- **Not tried yet with real H5P content.** Reports are welcome.

More in the core's documentation: [H5P](../core/README.md#h5p).
