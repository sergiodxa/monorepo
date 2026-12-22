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
- An app that uses only what Remix has moves over. The package is removed once no app imports it.

## Consequences

- One island and one entry in the browser's module map fewer per app.
- A list that needs the address to follow the reader, or to load upwards, has to build that itself or
  do without it.
