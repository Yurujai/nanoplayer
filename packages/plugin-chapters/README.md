# @sweetamp/plugin-chapters

Chapters for SweetAmp: marks on the progress bar and a list to jump from.

```bash
npm install @sweetamp/core @sweetamp/ui @sweetamp/plugin-chapters
```

```ts
import { create } from '@sweetamp/core';
import { attachControls } from '@sweetamp/ui';
import '@sweetamp/plugin-chapters';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself when the manifest has chapters. `plugins: { chapters: false }` turns it off.

Already included in [`@sweetamp/bundle`](../bundle/).

## What it does

Each chapter is marked on the progress bar, and with two or more the settings
menu gets a **Chapters** list to jump to one. With a trim, the chapters it
leaves out are not listed.

```json
"annotations": [
  { "kind": "chapter", "start": 0, "end": 60, "title": "Welcome" },
  { "kind": "chapter", "start": 60, "title": "First law" }
]
```

`start` and `end` are seconds of the media file; `end` is optional.

More in the core's documentation: [Annotations](../core/README.md#annotations).
