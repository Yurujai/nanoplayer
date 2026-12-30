# @sweetamp/plugin-media-session

Lock screen, headphones and media keys for SweetAmp, through the Media Session API.

```bash
npm install @sweetamp/core @sweetamp/ui @sweetamp/plugin-media-session
```

```ts
import { create } from '@sweetamp/core';
import { attachControls } from '@sweetamp/ui';
import '@sweetamp/plugin-media-session';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself wherever the browser has a media session. `plugins: { 'media-session': false }` turns it off.

Already included in [`@sweetamp/bundle`](../bundle/).

## What it does

The system's controls drive the player, and show the title, the current
chapter and the poster.

| Control | |
|---|---|
| Play, pause | Always |
| Back and forward | 10 s, or what the system asks for. Not during the intro, nor live |
| Previous and next | Chapters, if there are any. During the intro, next skips it |

There is one session per page: it belongs to the player that started last.
