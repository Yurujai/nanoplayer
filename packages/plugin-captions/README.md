# sweetamp/captions

Captions for SweetAmp, drawn over the whole player and styled by each viewer.

```bash
npm install sweetamp
```

```ts
import { create } from 'sweetamp/core';
import { attachControls } from 'sweetamp/ui';
import 'sweetamp/captions';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself when the manifest has caption or description tracks. `plugins: { captions: false }` turns it off.

Already included in [`sweetamp`](../sweetamp/).

## What it does

- **Captions** in a layer over the whole player, so they are not squeezed into
  one of the videos in side-by-side layouts. The browser still parses the
  WebVTT and handles the timing.
- **Caption style** in the settings menu: size, text colour, background and its
  opacity, font and edge. Remembered between visits.
- **A voice** for what follows: while it speaks the video goes quieter, except on
  iPhone, where a page cannot change the volume. It is never hurried: write each
  description short enough for its gap, or the next one starts late.
- **Read subtitles aloud**, in the settings menu: the subtitles that are on, spoken
  with the device's own voice. Not offered where the browser cannot speak.
- **Description tracks** (`"kind": "descriptions"`) get an **Audio description**
  button in the bar. They are spoken too, never drawn; without a voice in the
  browser they are left to the screen reader.

```json
"textTracks": [
  { "src": "en.vtt", "lang": "en", "label": "English", "kind": "subtitles", "default": true }
]
```

The site sets the starting look with the `--sa-cue-*` CSS variables, listed in
[`sweetamp/ui`](../ui/README.md).

More in the core's documentation: [Captions](../core/README.md#captions).
