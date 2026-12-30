# @nanoplayer/plugin-analytics

NanoPlayer events, milestones and time watched, sent to any analytics destination.

```bash
npm install @nanoplayer/core @nanoplayer/plugin-analytics
```

**Off unless configured**, as it needs somewhere to send to:

```js
import { create } from '@nanoplayer/core';
import '@nanoplayer/plugin-analytics';

create('#player', {
  manifest: '/api/video/123',
  plugins: { analytics: { endpoint: 'https://stats.example.org/collect' } },
});
```

## Options

| Option | |
|---|---|
| `endpoint` | Batches are POSTed here as a JSON array |
| `send` | A function that gets each batch, instead of `endpoint` |
| `events` | Which player events to send, or `'all'`; `DEFAULT_EVENTS` by default |
| `sample` | Share of sessions reported, 0 to 1 |
| `context` | Added to every event |
| `flushEvery` | Seconds between batches; `10` by default |

## What it adds

| Event | |
|---|---|
| `milestone` | 25, 50 and 75 % **played through**, and 100 at the end |
| `session:end` | Seconds really watched, and the milestones reached |

No personal data: a random id per session, the manifest's `id`, and whatever
you put in `context`.

The last batch goes with `sendBeacon` as the page closes, as `text/plain` so
that it also works across origins: the endpoint must parse it as JSON all the
same.

Already included in [`@nanoplayer/bundle`](../bundle/).

More in the core's documentation: [Analytics](../core/README.md#analytics).
