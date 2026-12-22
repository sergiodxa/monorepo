# ADR-239: Remix's Lazy Frames Replace `@sdxc/lazy-frame`

## Status

**Accepted** - 2026-12-21

## Background

`@sdxc/lazy-frame` holds a frame back until the reader scrolls near it or opens the dialog around it.
`@remix-run/component` 1.5.0 added `<Frame loading="lazy">`, which does the same in the runtime, with no
client entry to register.

## Context

| `LazyFrame`                           | `<Frame loading="lazy">`                                             |
| ------------------------------------- | -------------------------------------------------------------------- |
| Loads near the viewport               | Same, one viewport ahead                                             |
| `loadOn="open"`                       | Same: content of a closed dialog, `<details>` or popover never shows |
| `children` as the link without script | Same, as `fallback`                                                  |
| `rootMargin`                          | Fixed, and cut short by an element that scrolls by itself            |
| `url`, `parentUrl`                    | None                                                                 |
| `sitsAbove`                           | None                                                                 |
| `opener`, `prefetch`                  | None                                                                 |

## Decision

- `@sdxc/lazy-frame` is deprecated and gets no new features. New code uses `<Frame loading="lazy">`.
- Inside a panel that scrolls by itself, the fallback carries an unseen, absolutely positioned strip
  that reaches up from it. The strip shows first, so the frame loads ahead.
- What Remix lacks lives in the one app that needs it. Reader keeps the address following the reader
  and the upward loading as two islands of its own, `OlderPart` and `NewerPart`; a second app that
  needs either is the reason to reconsider a package.
- A link that opens a dialog holding a lazy frame is a few lines in the app's browser entry.
- No app imports the package since 2026-12-21. It stays in the repository, deprecated, so a release
  carries the warning to its users; removing it is a later decision.

## Consequences

- One island and one entry in the browser's module map fewer per app.
- A list that needs the address to follow the reader, or to load upwards, builds that itself.
