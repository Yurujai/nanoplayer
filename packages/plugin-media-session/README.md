# @nanoplayer/plugin-media-session

Lock screen, headphones and media keys for NanoPlayer, through the Media Session API.

```bash
npm install @nanoplayer/core @nanoplayer/ui @nanoplayer/plugin-media-session
```

```ts
import { create } from '@nanoplayer/core';
import { attachControls } from '@nanoplayer/ui';
import '@nanoplayer/plugin-media-session';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself wherever the browser has a media session. `plugins: { 'media-session': false }` turns it off.

Already included in [`@nanoplayer/bundle`](../bundle/).

## What it does

The system's controls drive the player, and show the title, the current
chapter and the poster.

| Control | |
|---|---|
| Play, pause | Always |
| Back and forward | 10 s, or what the system asks for. Not during the intro, nor live |
| Previous and next | Chapters, if there are any. During the intro, next skips it |

There is one session per page: it belongs to the player that started last.
