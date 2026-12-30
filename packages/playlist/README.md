# @sweetamp/playlist

Playlists for SweetAmp: previous, next, a list, and the next video when one
ends.

```bash
npm install @sweetamp/core @sweetamp/ui @sweetamp/playlist
```

```ts
import { create } from '@sweetamp/core';
import { attachControls } from '@sweetamp/ui';
import { createPlaylist } from '@sweetamp/playlist';

const list = createPlaylist('#player', {
  items: ['/api/video/1', { manifest: '/api/video/2', title: 'Entropy' }],
  create: (container, manifest) => {
    const player = create(container, { manifest });
    attachControls(player);
    return player;
  },
});
```

With [`@sweetamp/bundle`](../bundle/) it is `SweetAmp.createPlaylist`, with
no `create` to write.

The bar gains previous and next, and the settings menu the list. A `title` is
only needed to name an item before its manifest is loaded.

## Options

| Option | Default | |
|---|---|---|
| `items` | | Manifests or their URLs, on their own or as `{ manifest, title }` |
| `create` | | Builds each item's player |
| `start` | `0` | The item to start on |
| `autoAdvance` | `true` | Start the next one when one ends |
| `loop` | `false` | After the last, the first |

## From code

| | |
|---|---|
| `next()`, `previous()`, `go(index)` | Change item and play it |
| `index`, `length`, `hasNext`, `hasPrevious` | Where it is |
| `player` | The current player |
| `onChange(listener)` | Called with the new index; returns how to stop |
| `destroy()` | Destroys the current player too |

**Each item is a new player** in the same container, because a player belongs to
one manifest. Listeners on `list.player` go with it: attach them in `create`.
