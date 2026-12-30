# @sweetamp/plugin-sign-language

Sign language interpreter controls for SweetAmp: show, hide, move and resize.

```bash
npm install @sweetamp/core @sweetamp/ui @sweetamp/plugin-sign-language
```

```ts
import { create } from '@sweetamp/core';
import { attachControls } from '@sweetamp/ui';
import '@sweetamp/plugin-sign-language';

const player = create('#player', { manifest: '/api/video/123' });
attachControls(player);
```

Importing it is enough: it switches on by itself when the manifest has an interpreter. `plugins: { 'sign-language': false }` turns it off.

Already included in [`@sweetamp/bundle`](../bundle/).

## What it does

The interpreter is one more stream, silent and in sync, drawn in a corner over
any layout. This plugin gives the viewer control of it: a button to show or
hide it, and its corner and size in the settings menu, remembered between
visits.

```json
{ "id": "interpreter", "role": "interpreter", "audio": false,
  "label": "Sign language interpreter",
  "sources": [{ "src": "interpreter.mp4", "type": "video/mp4" }] }
```

There can be one, and it needs another stream to interpret. Hidden, it is still
downloaded and kept in sync, so that it is there at once when shown again.

More in the core's documentation: [Sign language interpreter](../core/README.md#sign-language-interpreter).
