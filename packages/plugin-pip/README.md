# @nanoplayer/plugin-pip

Picture in picture for NanoPlayer: the video in the browser's floating window.

```bash
npm install @nanoplayer/core @nanoplayer/ui @nanoplayer/plugin-pip
```

```ts
import { create } from '@nanoplayer/core';
import { attachControls } from '@nanoplayer/ui';
import '@nanoplayer/plugin-pip';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself for anything with video. `plugins: { pip: false }` turns it off.

Already included in [`@nanoplayer/bundle`](../bundle/).

## What it does

A button in the bar moves the video to a floating window, to keep it in sight
while using the rest of the page or the system.

- **One video floats, not the whole player:** the slides in the "presentation
  only" layout, the main video otherwise.
- **Captions stay in the page:** they are drawn by the player, and the floating
  window only takes the video.
- **No button where it cannot work:** browsers without the API, such as
  Firefox, and iframes without `allow="picture-in-picture"`.

`pipSupported()` tells whether the browser offers it.
