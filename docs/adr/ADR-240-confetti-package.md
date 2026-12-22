# ADR-240: `@sdxc/confetti` Is One Function, With a Component for Server-Rendered Pages

## Status

**Accepted** - 2026-12-21

## Background

Apps want to celebrate a few actions. The blog already has two hand-made effects, the hearts of
the Kudos button and the ring on a comment's like, and we avoid external packages besides Remix.

## Context

- A click handler knows its element; a page rendered after a redirect has no click.
- A burst has far more pieces than either blog effect, too many for one DOM node each.
- A `z-index` never reaches above an open `<dialog>`.
- Props of a client entry are serialized, so a drawing function cannot travel from the server.

## Decision

1. `confetti(options)` is the package. `from` picks an element or point; without it the burst
   fills the page. It works in a page without Remix.
2. `<Confetti />` at `./ui` fires the full-page burst once on mount. It takes shapes by name.
3. Every burst shares one canvas, opened as a manual popover so it sits in the top layer.
4. A bad option throws a `RangeError`, before the reduced-motion check: a click handler would
   drop a returned failure, and the mistake must show for everyone.
5. One burst has at most 1,000 pieces. All bursts share 1,500 in flight, where the oldest leave
   instead of failing, because quick taps are not a mistake.
6. The browser code imports no other package. Colors are CSS strings or `Color` values, and the
   browser's `color-mix()` shades a piece's back, so `@sdxc/color` is a type here.
7. Reduced motion shows nothing, and there is no option to override it.
8. `@sdxc/confetti/worker` draws the same bursts in a worker, and `<Confetti worker />` uses it.
   The default stays on the page: a burst takes little of a frame there, shows sooner, and is a
   smaller download. The worker keeps confetti moving while the page is blocked.
9. The worker is a file, so `worker-src 'self'` allows it. Custom shapes cannot travel to it. They,
   and every burst where it fails to start, are drawn on the page by code that loads only then.

## Consequences

- The bar is to be the smallest and fastest on the main thread. `bench/browser.ts` in the package
  compares it with `canvas-confetti` and `react-confetti`, and writes the README's table.
- The 1,500 limit holds 60 frames a second in Chromium with the CPU slowed 6 times.
- Angle, speed, gravity, drag, drift, size and life are options, each with a range, so the small
  size does not come from doing less than the others.
- One frame loop, `src/loop.ts`, runs on the page and in the worker, so both share every limit.
- A burst stays fixed to the screen while the page scrolls.
- The package is not a particle engine. Effects that hover, or stay attached to an element, such
  as the like's ring, remain CSS in their app.

## Alternatives Considered

- **`canvas-confetti`.** An external dependency, and a larger one: 4.3 KB gzipped against about
  2.9 KB. It draws in a worker by default, which frees the main thread, but the worker comes from
  a `blob:` address that a strict content security policy blocks, and then nothing is drawn.
- **`Color` values only.** Creating one in the browser adds about 7.4 KB, three times the package.
- **A component or mixin as the main API.** `on("click", …)` with a function is as short, and
  works everywhere.
- **Inside `@sdxc/ui`.** It would tie the effect to Remix.
