# @sweetamp/plugin-time-links

Links to a moment for SweetAmp: open a video at a minute, and copy such a link.

```bash
npm install @sweetamp/core @sweetamp/ui @sweetamp/plugin-time-links
```

```ts
import { create } from '@sweetamp/core';
import { attachControls } from '@sweetamp/ui';
import '@sweetamp/plugin-time-links';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself for recorded video. `plugins: { 'time-links': false }` turns it off.

Already included in [`@sweetamp/bundle`](../bundle/).

## What it does

A video opens at the minute the link names, and **Copy link to this moment** in
the settings menu makes such a link.

```text
https://example.org/talk-3#t=23:10
https://example.org/talk-3?t=1390
https://example.org/talk-3#t=1h2m30s&v=talk-3
```

`t` takes seconds, `mm:ss`, `h:mm:ss` or `1h2m30s`. With several players on a
page, `v` names the manifest the time is for. A link on the same page jumps
there and plays. It wins over the position
[`@sweetamp/plugin-resume`](../plugin-resume/) remembers.

More in the core's documentation: [Links to a time](../core/README.md#links-to-a-time).
