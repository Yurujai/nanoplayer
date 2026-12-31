# Contributing

Open an [issue](https://github.com/Yurujai/sweetamp/issues/new/choose) before a
large change, so nobody works for nothing. Small fixes can go straight to a pull
request.

## Set up

You need Node 22.12 or later, pnpm and ffmpeg.

```bash
pnpm install
demo/gen-media.sh                     # test videos, not versioned
pnpm --filter @sweetamp/demo dev      # the website, on http://localhost:5180
```

The website uses the packages' source, so changes to the player show up at once.
More about its pages in [`demo/README.md`](demo/README.md).

## Where things are

| | |
|---|---|
| `packages/sweetamp` | The only published package: it gathers all the others |
| `packages/core` | Manifest, lifecycle, engines, sync and plugins, without interface |
| `packages/ui` | Controls, settings menu and layouts |
| `packages/plugin-*`, `playlist`, `engine-hls` | One feature each |
| `demo` | The website, which is also what the browser tests drive |
| `e2e` | Browser tests |
| `docs/browser-quirks.md` | What browsers do differently, measured, and what we do about it |
| [`spikes`](spikes/) | The experiments behind the design |

## Before sending a change

```bash
pnpm test
pnpm typecheck
pnpm build
```

And the browser tests that touch what you changed, on the built website:

```bash
pnpm --filter @sweetamp/demo build
cd e2e
pnpm exec playwright install chrome chromium firefox webkit    # once
node a11y.mjs --serve ../demo/dist           # accessibility
node keyboard.mjs --serve ../demo/dist       # keyboard walk
node responsive.mjs --serve ../demo/dist     # any width
node chaining.mjs --serve ../demo/dist       # intro and outro
node announcements.mjs                       # what a screen reader is given to say
node playlist.mjs                            # a playlist moving on by itself
node script-tag.mjs                          # the <script> file
node integration.mjs                         # strict CSP and AMD loaders
```

CI runs them all on every push and pull request.

## Conventions

- **Accessibility is not optional.** A control that cannot be used from the
  keyboard or with a screen reader is a bug, not a pending task.
- **Everything in English:** code, tests, documentation and commits.
- **Comments say why, not what,** and only when it prevents a concrete bug. A
  workaround for a browser gets its entry in
  [`docs/browser-quirks.md`](docs/browser-quirks.md), and the comment points to it.
- **Interface texts** go through the catalogue. How to add a language:
  [`packages/ui`](packages/ui/README.md#adding-a-language-to-the-project).
- **No runtime dependencies** in the core.

Contributions come in under [Apache-2.0](LICENSE), as its section 5 says. There is
no CLA to sign.

## Releasing

For maintainers. [`CHANGELOG.md`](CHANGELOG.md) needs a section for the version:

```bash
node scripts/release.mjs --set X.Y.Z
pnpm build && node scripts/release.mjs     # rehearsal: uploads nothing
```

Commit, push, and once CI passes, tag it: `git tag vX.Y.Z && git push origin
vX.Y.Z`. The tag publishes to npm and opens the GitHub release. Every push to
`main` publishes the website.
