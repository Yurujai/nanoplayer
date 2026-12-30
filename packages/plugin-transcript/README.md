# @nanoplayer/plugin-transcript

Interactive transcript for NanoPlayer: follow along, click to jump.

```bash
npm install @nanoplayer/core @nanoplayer/ui @nanoplayer/plugin-transcript
```

```ts
import { create } from '@nanoplayer/core';
import { attachControls } from '@nanoplayer/ui';
import '@nanoplayer/plugin-transcript';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself when the manifest has caption tracks. `plugins: { transcript: false }` turns it off.

Already included in [`@nanoplayer/bundle`](../bundle/).

## What it does

A **Transcript** button opens a panel below the player: every phrase with its
time, the current one marked, and any of them a way to jump there. With several
languages the panel has its own picker.

- **Keyboard:** the list is one tab stop, moved through with the arrow keys.
- **Network:** the captions file is fetched only when the panel opens.
- **Look:** it sits in the page, after the player, and inherits its colours and
  fonts. It is not shown in full screen.

More in the core's documentation: [Transcript](../core/README.md#transcript).
