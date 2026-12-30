# @nanoplayer/plugin-xapi

Progress and completion for NanoPlayer as xAPI Video Profile statements.

```bash
npm install @nanoplayer/core @nanoplayer/plugin-xapi
```

**Off unless configured**, as it needs somewhere to report to:

```js
import { create } from '@nanoplayer/core';
import '@nanoplayer/plugin-xapi';

create('#player', {
  manifest: '/api/video/123',
  plugins: {
    xapi: {
      endpoint: 'https://lrs.example.org/xapi',
      auth: 'Basic ' + btoa('key:secret'),
      actor: { objectType: 'Agent', mbox: 'mailto:student@example.org' },
    },
  },
});
```

`auth` is visible to whoever opens the page. Use a key that can only write, or
`send` through your own backend.

## Options

| Option | |
|---|---|
| `endpoint` | The LRS; statements go to `<endpoint>/statements` |
| `auth` | The `Authorization` header |
| `send` | A function that gets each statement, instead of `endpoint` |
| `actor` | Who is watching: the player does not know |
| `activityId` | Defaults to `urn:nanoplayer:video:<manifest id>` |
| `registration` | The xAPI registration, if there is one |
| `completionThreshold` | Share watched that completes it; `0.9` by default |

## What it reports

`initialized`, `played`, `paused`, `seeked`, `completed` and `terminated`.
Progress counts what was really watched, each second once: dragging to the end
completes nothing.

## When the LRS fails

Statements go one at a time, in order, and a failed one is retried with a
growing wait. A `409` counts as delivered, and a `400` drops the statement.
With `send`, return a promise: a rejection is retried, unless it is a
`StatementRejected`.

**With an `actor`,** statements also wait in `localStorage`, actor included,
until that viewer's next player delivers them. **Without one** they are only
retried while the page is open: on a shared computer they would go out as the
next viewer's.

**Not tried yet against a real LRS.** Reports are welcome.

Already included in [`@nanoplayer/bundle`](../bundle/).

More in the core's documentation: [Progress to the LMS (xAPI)](../core/README.md#progress-to-the-lms-xapi).
