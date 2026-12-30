# @sweetamp/plugin-audio-tracks

Audio track picker for SweetAmp: audio description and other languages.

```bash
npm install @sweetamp/core @sweetamp/ui @sweetamp/plugin-audio-tracks
```

```ts
import { create } from '@sweetamp/core';
import { attachControls } from '@sweetamp/ui';
import '@sweetamp/plugin-audio-tracks';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself when the media reports more than one audio track. `plugins: { 'audio-tracks': false }` turns it off.

Already included in [`@sweetamp/bundle`](../bundle/).

## What it does

Adds an **Audio** entry to the settings menu. The tracks come from the media,
not the manifest: the audio renditions of an HLS playlist, or the tracks of the
file where the browser exposes them (Safari does; Chrome does not).

A rendition with `CHARACTERISTICS="public.accessibility.describes-video"` is
marked as audio description.

More in the core's documentation: [Audio description and other languages](../core/README.md#audio-description-and-other-languages).
