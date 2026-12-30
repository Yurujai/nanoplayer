# @nanoplayer/plugin-resume

Resume playback in NanoPlayer where the viewer left off, locally or through your own store.

```bash
npm install @nanoplayer/core @nanoplayer/ui @nanoplayer/plugin-resume
```

```ts
import { create } from '@nanoplayer/core';
import { attachControls } from '@nanoplayer/ui';
import '@nanoplayer/plugin-resume';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself for recorded video. `plugins: { resume: false }` turns it off.

Already included in [`@nanoplayer/bundle`](../bundle/).

## What it does

Coming back to a video continues where it was left, and says so. Not after only
a few seconds, nor near the end, which counts as finished.

## Your own store

Positions live in `localStorage`, by the manifest's `id`. With your own store
they follow the viewer to another device:

```js
create('#player', {
  manifest,
  plugins: {
    resume: {
      store: {
        load: (id) => api.get(`position/${id}`),      // { time, duration } or null
        save: (id, position) => api.put(`position/${id}`, position),
        clear: (id) => api.delete(`position/${id}`),
      },
    },
  },
});
```

Any method may be async, and a failing store never stops playback.

More in the core's documentation: [Resuming](../core/README.md#resuming).
