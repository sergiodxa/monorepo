# ADR-205: Accessibility Checks for `remix/component` UI in Browser Tests

## Status

**Proposed** - 2026-11-27

## Background

`@sdxc/novel` shipped a dialog close button whose X glyph could not be seen on a dark
theme. `Dialog.Close` draws its icon in `--ui-neutral-fg-emphasis`, which is dark ink in
`@sdxc/ui`'s light theme. The novel's dialog panel was dark green, so the result was dark
ink on a dark panel. Every test passed, and the user caught it by eye. The fix
(`dialogCloseColors()` in `packages/novel/src/ui/theme.ts`) points the token at
`currentColor`. Its regression test in `packages/novel/src/ui/extras.browser.test.tsx`
checks one exact computed color, so it guards that one fix and nothing else. Two more slips
of the same kind happened in the same session: a slider rail that did not show, and a focus
outline that its container clipped.

All three are visual accessibility failures that a real browser can measure. They are a
graphic with too little contrast (WCAG 1.4.11), a component boundary with too little
contrast (1.4.11), and a focus indicator that does not show (2.4.7). The user asked for
checks in the spirit of axe that run on any `remix/component` UI, starting with `@sdxc/ui`.

## Context

### Current State

| Fact                           | Detail                                                                                                                                                                                             |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DOM tests run in real Chromium | `*.browser.test.ts(x)` files, collected by `browserProject()` in the root `vite.config.ts` (Vitest 4.1, Playwright provider, headless)                                                             |
| Browser test count             | 319 browser test files in the repo: 212 in `packages/ui/src` (32 of them in `components/`) and 11 in `packages/novel/src/ui`                                                                       |
| Computed styles already used   | 151 `@sdxc/ui` browser tests read `getComputedStyle`                                                                                                                                               |
| Pixel scans already used       | `slider.browser.test.tsx` and three landing tests call `page.screenshot({ element, base64: true, save: false })` from `vitest/browser` and decode the PNG on an `OffscreenCanvas`                  |
| Hand-written contrast math     | `label-chip.browser.test.tsx` has its own `luminance()` and `contrastOf()`, and runs them in light and in dark (`.dark` on `<html>`)                                                               |
| Theme switching                | `@sdxc/ui` uses a `.dark` / `.system` class on `<html>` (`theme.css`). The novel restyles through `--novel-*` variables set on any ancestor (`NOVEL_THEME_VARIABLES`)                              |
| Target size                    | `hitArea()` (`packages/ui/src/styles/hit-area.ts`) grows a small control's pointer target to `--ui-target-size` (24px, or 44px under `pointer: coarse`) with an invisible `::after` box            |
| Icons                          | `@sdxc/icons` draws Lucide SVGs with `stroke="currentColor"` and `aria-hidden`, so an icon-only button gets its name from `aria-label`                                                             |
| Shared test helpers            | Only per-package `src/test/` folders with fixtures (`packages/ui/src/test/stories.tsx`, `table.tsx`, `map.ts`). There is no shared accessibility helper and no axe dependency anywhere in the repo |

### What axe-core Covers

axe-core 4.14.1 is MPL-2.0, has zero runtime dependencies, and unpacks to about 3.4 MB.
It is a single script that runs in the page against the live DOM, so it runs inside a
Vitest Browser Mode test with no Playwright bridge. jest-axe turns its color-contrast
checks off because "Color contrast checks do not work in JSDOM". That limit is about JSDOM
and does not apply in real Chromium.

| Need                                  | axe-core rule                                                                                                                                                                                                                 |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text contrast (WCAG 1.4.3)            | `color-contrast`, on by default. It checks text only. It returns "needs review" (`incomplete`) rather than a verdict for text on a gradient, on a background image, or under a pseudo-element background, and for a 1:1 ratio |
| Non-text contrast (WCAG 1.4.11)       | **None.** No rule in the rule descriptions carries the `wcag1411` tag                                                                                                                                                         |
| Focus visible (WCAG 2.4.7)            | **None.** The only focus rule, `focus-order-semantics`, is experimental and checks roles, not visibility                                                                                                                      |
| Target size (WCAG 2.5.8)              | `target-size` (`wcag22aa`, `minSize` 24). It is **disabled by default** with the other WCAG 2.2 rules                                                                                                                         |
| Names, roles, ARIA, labels, landmarks | Many rules, on by default. `region` is the one rule that jest-axe and the Storybook addon both turn off for isolated components                                                                                               |

### Would axe Have Caught the Three Bugs?

| Bug                             | Caught by axe? | Why                                                                                                                                                                                                                                                                |
| ------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Invisible X on the close button | No             | The button has no text node: its name comes from `aria-label` and its glyph is an `aria-hidden` SVG, so `color-contrast` has nothing to check. Even a `×` text glyph would probably escape, because `color-contrast`'s `ignoreUnicode` option is `true` by default |
| Invisible slider rail           | No             | A rail is a graphical boundary (1.4.11), and axe has no rule for that                                                                                                                                                                                              |
| Clipped focus outline           | No             | axe has no rule for focus visibility                                                                                                                                                                                                                               |

axe is worth adding for what it does cover: names, roles, ARIA validity, labels and text
contrast. The three bugs that prompted this ADR need checks of our own.

### How Other Ecosystems Do It

| Tool                 | Shape                                                                                                                            | Fit here                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| jest-axe             | `configureAxe(defaults)` returns `axe(html)`, and `expect(results).toHaveNoViolations()` checks the result                       | JSDOM-bound, with contrast off                                                          |
| vitest-axe           | A fork of jest-axe: the same `axe` and `toHaveNoViolations`, and it says it breaks under happy-dom                               | Built for simulated DOMs, which this repo bans. It adds little beyond calling `axe.run` |
| @axe-core/playwright | Injects axe into a page from Node-side Playwright                                                                                | Vitest browser tests run inside the page already, so we can import axe directly         |
| Storybook a11y addon | Runs axe on every story, also through Vitest in Chromium. `parameters.a11y.test` is `"off"`, `"todo"` (warn) or `"error"` (fail) | Good model for adoption: check every component in one sweep, and switch rules per case  |

## Decision

Add a test-only package, **`@sdxc/a11y`**, that checks a mounted element in a Vitest
Browser Mode page. It runs axe-core for the rules axe has, and adds three checks of its own
for what axe misses: non-text contrast, focus visibility, and target size by hit testing.

### API

```typescript
import { checkA11y } from "@sdxc/a11y";

let report = await checkA11y(result.container, {
	theme: { className: "dark" },
	indicators: ['[data-slot="rail"]'],
});
// report.violations: A11yViolation[]   (rule, WCAG criterion, element path, measured value, expected)
// report.incomplete: A11yViolation[]   (axe "needs review" items our pixel pass could not settle)
```

```typescript
// vite.config.ts: setupFiles: ["@sdxc/a11y/vitest"]
await expect(result.container).toBeAccessible();
await expect(dialog).toBeAccessible({
	theme: { variables: DARK_GREEN },
	rules: { "target-size": false },
});
```

- `checkA11y(target, options)` returns a report and never throws, as the repo's
  `@sdxc/result` rule asks. An error inside axe becomes a report entry. The matcher turns
  violations into a failure message that names the element, the criterion, and the measured
  and required values ("X icon `button[data-slot=close] svg`: 1.3:1 against `rgb(10 30 20)`,
  needs 3:1, WCAG 1.4.11").
- `@sdxc/a11y/vitest` registers the async `toBeAccessible` matcher and augments Vitest's
  `Matchers` interface. A test must `await` it.
- Every call runs through one module-level queue, because `axe.run` rejects a second run
  that starts while one is in flight.
- Defaults: WCAG 2.2 A/AA axe rules, `region` off, axe's `target-size` off (our own check
  replaces it, see below), and the three custom checks on.

### Non-Text Contrast (WCAG 1.4.11)

**What is checked automatically.** Every `svg` inside an interactive element (`button`,
`a[href]`, `[role=button]`, form controls, `summary`) and every `svg[role=img]` must reach
3:1 against the surface beneath it. That is the case of the close button. Component
boundaries such as a slider rail, a checkbox border or an input border cannot be found
generically, so a test names them through `indicators` selectors. A selector may name a
pseudo-element (`input[type=range]::-webkit-slider-runnable-track`).

**How a color is measured.** The check works in two tiers:

1. **Computed tier**, which is fast and exact. For each painted shape (`path`, `line`,
   `circle`, `rect`, `polyline`, `polygon`, `ellipse`, `text`), it reads the computed
   `stroke` and `fill`. A computed color is already resolved, so `currentColor` and `var()`
   tokens arrive as `rgb()`. It folds in the opacity of the shape and its ancestors. Then it
   walks up the ancestors, compositing each `background-color` with its alpha until the
   color is opaque. If the walk meets a `background-image`, a `filter`, a `backdrop-filter`,
   a `mix-blend-mode`, or a pseudo-element background, the tier stops and hands the element
   to tier 2.
2. **Pixel tier**, which works for any paint. It takes two `page.screenshot({ element })`
   captures of the part's box, one as drawn and one with an injected
   `<selector> { visibility: hidden !important }` rule. The pixels that differ are the part.
   The second capture gives the background behind those exact pixels. The ratio is the
   median contrast of the most-covered half of the differing pixels, which leaves
   anti-aliased edges out. This handles gradients, images, backdrops and native control
   pseudo-elements. The same pass settles axe's `incomplete` text-contrast items: it hides
   the text with `-webkit-text-fill-color: transparent` and compares the two captures.

For the bug in Background, the computed tier reads the icon's `stroke` as the dark ink of
`--ui-neutral-fg-emphasis` and the panel as `rgb(10 30 20)`. The ratio comes out far below
3:1, so the check fails.

### Focus Visibility (WCAG 2.4.7, and Contrast Under 1.4.11)

For each focusable element (or each element in `focus: [selectors]`), the check does four
things:

1. It switches the page to keyboard modality with one real key press through `userEvent`
   from `vitest/browser`, then focuses the element, so `:focus-visible` matches as it would
   for a keyboard user.
2. **Indicator present:** a pixel diff of the element's box inflated by
   `outline-offset + outline-width` (or by the focus `box-shadow` spread), focused against
   blurred, must show a changed band.
3. **Not clipped:** the inflated rect must lie inside the padding box of every ancestor
   that clips (`overflow` other than `visible`, `contain: paint`, `clip-path`). The failure
   names the clipping ancestor. A pixel check then confirms that the ring is drawn on all
   four sides, which also catches a sibling painted on top of it.
4. **Contrast:** the changed band must reach 3:1 against what was there before it.

### Target Size (WCAG 2.5.8)

axe's `target-size` measures the element's own box, so every `hitArea()` control (a 16px
visible icon with a 24px `::after` target) would fail falsely. The check runs a hit test
instead. It probes the corners and edge midpoints of a `--ui-target-size` square centered
on each target with `document.elementsFromPoint`. Each probe must resolve to the target or
one of its descendants, or else the WCAG spacing exception must hold (a 24px circle around
the target crosses no other target). A pointer hit on a host's `::after` box resolves to the
host, so `hitArea()` passes as designed. That axe measures the element box is to be
confirmed against its source in Phase 1. If axe hit-tests too, we enable its rule and drop
ours.

### Themes

`checkA11y` knows nothing about any theme. The `theme` option applies one theme for the
length of a check and restores the page afterwards:

```typescript
interface A11yTheme {
	/** Class names added to `<html>`, e.g. `"dark"` for `@sdxc/ui`. */
	className?: string;
	/** Custom properties set on the target's parent, e.g. a novel's `--novel-*` palette. */
	variables?: Record<string, string>;
}
```

`themes: [a, b, c]` runs the full check once per theme and labels each violation with its
theme. `@sdxc/ui`'s sweep runs light, dark, and dark with the high-contrast promotion. The
novel's sweep runs its defaults plus a dark custom palette like the one that hid the X.

### Where It Lives: `@sdxc/a11y`, Not `@sdxc/ui/test`

| Concern                                               | `@sdxc/a11y`                                                        | `@sdxc/ui/test` subpath                                                                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| axe-core (3.4 MB, MPL-2.0) in production installs     | Never: consumers add it as a devDependency                          | It becomes a dependency of a component library that apps install for production, or an optional peer every consumer must think about |
| Knows about `@sdxc/ui`?                               | No: it is DOM-only, so it fits the "generic code is a package" rule | The check would sit in a package it does not depend on                                                                               |
| Usable by `@sdxc/novel` and apps without `@sdxc/ui`   | Yes                                                                 | Only by pulling in `@sdxc/ui`                                                                                                        |
| Fits `@sdxc/ui`'s namespace rule (general components) | Yes                                                                 | No: it is test tooling, not a component                                                                                              |

The package follows the new-package checklist in AGENTS.md: a description, `LICENSE.md`
(MIT; depending on MPL-2.0 axe-core without changing its files puts no obligation on our
code), a root README row, `release:bootstrap`, a group in `apps/sdxc-site`'s `groups.ts`,
and a short guide. Its own tests live in `packages/a11y/src/*.browser.test.ts`, which the
existing `packages-browser` project already collects.

### Adoption

- **`@sdxc/ui`:** add one sweep, `packages/ui/src/a11y.browser.test.tsx`. It mounts a
  fixture for every exported component from `packages/ui/src/test/a11y-fixtures.tsx`
  (open states too: an open dialog, an invalid field, an expanded menu) under all three
  themes. A sibling test fails when an export has no fixture, in the same way as
  `namespaces.test.ts`, so new components join the sweep by default. Per-component tests
  add `toBeAccessible` only for states the sweep cannot reach. `label-chip`'s hand-written
  `luminance` / `contrastOf` gives way to the package's exported `contrastRatio`.
- **`@sdxc/novel`:** run a sweep of the player and each extras screen under the default and
  the dark custom palette. Rewrite the close-button test in `extras.browser.test.tsx` as
  `toBeAccessible` so that it guards the whole class of bug, not one color.
- **Apps:** optional. `sdxc-site` could sweep its component previews later.

## Consequences

### Positive

- **The three bugs become test failures.** Each gets a reproducer that fails before its fix
  and passes after it, kept in `@sdxc/a11y`'s own tests.
- **A whole class covered, not one instance.** Every component is checked in every theme,
  where today one test asserts one color.
- **Coverage that does not depend on axe's gaps.** Non-text contrast, focus visibility and
  hit-tested target size are exactly what axe leaves out.
- **Readable failures.** Messages name the element, the theme, the measured value and the
  criterion.

### Negative

- **Slower tests.** The pixel tier costs two screenshots per part it measures. The computed
  tier settles most icons, and only non-solid backgrounds, indicators and focus rings
  reach the pixel tier. A per-check budget belongs in Phase 1.
- **A first pass will find real failures.** Fixing them is work in `@sdxc/ui` before the
  sweep can go green.
- **Heuristics.** The "median of the most-covered half" rule and the keyboard-modality step
  are judgment calls that need tuning against real components.
- **Another package to publish and maintain.** It also follows axe-core's release cadence.

### Neutral

- **Automated checks stay partial.** Storybook's docs say axe catches up to 57% of WCAG
  issues. These checks raise that share but do not replace reviewing by eye and by keyboard.
- **Chromium only.** Results reflect Chromium's rendering, which is the engine every
  browser test here already uses.

## Implementation Plan

### Phase 1: Package Core

**Priority:** High
**Estimated Effort:** 1-2 days

1. Get approval for `@sdxc/a11y`, then add `axe-core` and the package scaffold.
2. Write `checkA11y` with the axe pass, the call queue, the report and theme application.
3. Write `@sdxc/a11y/vitest` with `toBeAccessible` and the type augmentation.
4. Add `axe-core` to the browser projects' `optimizeDeps.include` if a cold run reloads the
   page.

### Phase 2: Custom Checks

**Priority:** High
**Estimated Effort:** 2-3 days

1. Non-text contrast: the computed tier, then the pixel tier, then `indicators`.
2. Focus visibility: indicator, clipping and contrast.
3. Target size by hit test. Confirm how axe's rule measures and keep one of the two checks.
4. Write the three regression reproducers (the dark X, the faint rail, the clipped ring),
   each failing before its fix.

### Phase 3: `@sdxc/ui` Sweep

**Priority:** High
**Estimated Effort:** 2-4 days, depending on findings

1. Add the fixture table and the "every export has a fixture" test.
2. Run the sweep under the three themes and fix the components it flags, one commit per
   fix in `ui`.

### Phase 4: Novel and Docs

**Priority:** Medium
**Estimated Effort:** 1 day

1. Add the novel sweep, and rewrite the close-button test.
2. Write the README and the sdxc.dev guide, and add a line to AGENTS.md's Testing section
   that every new `@sdxc/ui` component gets an accessibility fixture.

## Alternatives Considered

### 1. axe-core Alone (vitest-axe or a Thin Wrapper)

**Rejected because**: it misses all three bugs that prompted this ADR (see the table
above).

### 2. A `@sdxc/ui/test` Subpath

**Rejected because**: it puts a 3.4 MB test-only dependency into a component library's
production installs, and couples a DOM-generic check to one component library.

### 3. Visual Regression Screenshots

Golden-image diffs would show the X disappearing, but only after someone looks at the diff,
and they fail on every intended restyle.

**Rejected because**: they detect change, not inaccessibility. The contrast and focus checks
encode the actual rule.

### 4. Static Token Contrast Tests (Pairs of Theme Variables)

`theme-tokens.test.ts` could assert pairs such as `fg-emphasis` on `surface`.

**Rejected as the main mechanism because**: the close-button bug came from a novel panel
color that no token pair in `@sdxc/ui` describes. Only the rendered page knows which colors
end up adjacent. Token-pair tests can stay as a cheap first line.

## References

- [axe-core rule descriptions](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md): no `wcag1411` rule; `target-size` is disabled by default under WCAG 2.2
- [axe-core check options](https://github.com/dequelabs/axe-core/blob/develop/doc/check-options.md): `color-contrast` `ignoreUnicode` / `ignorePseudo`, `target-size` `minSize`
- [axe color-contrast rule](https://dequeuniversity.com/rules/axe/4.9/color-contrast): background images need manual testing
- [axe-core issue #708](https://github.com/dequelabs/axe-core/issues/708): gradients give up without a single color
- [axe-core on npm](https://registry.npmjs.org/axe-core/latest): 4.14.1, MPL-2.0, no dependencies
- [jest-axe](https://github.com/NickColley/jest-axe): contrast off under JSDOM, `configureAxe`
- [vitest-axe](https://github.com/chaance/vitest-axe): jest-axe fork, happy-dom incompatible
- [Storybook accessibility testing](https://storybook.js.org/docs/writing-tests/accessibility-testing): `a11y.test` modes, "up to 57%"
- [WCAG 2.2 SC 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html), [2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- [ADR-186](./ADR-186-ui-component-namespaces.md): `@sdxc/ui` namespaces
- [ADR-200](./ADR-200-novel-package.md): `@sdxc/novel`

## Current Progress

- [ ] Phase 1: Package core (pending approval of the new package)
- [ ] Phase 2: Custom checks and regression reproducers
- [ ] Phase 3: `@sdxc/ui` sweep
- [ ] Phase 4: Novel sweep and docs

## Notes

Open questions for the user:

1. **New package.** May we create `@sdxc/a11y`? Or would you prefer another name, such as
   `@sdxc/a11y-test` to signal that it is test-only?
2. **Gate or warn first.** Should the `@sdxc/ui` sweep fail CI from day one, with Phase 3
   fixing everything it finds before the sweep merges? Or should it start in a `"todo"`
   mode like Storybook's, reporting without failing, until the backlog is cleared?
3. **Themes to cover.** Are light, dark and high contrast the right set for `@sdxc/ui`? Real
   `prefers-color-scheme` and `prefers-contrast` media emulation would need a custom Vitest
   browser command, whereas `.dark` needs only a class.
4. **Component boundaries.** Should input, checkbox and switch borders be checked
   automatically (stricter, with more false positives where a fill identifies the control)
   or only when named in `indicators`?
5. **Touch.** Should the sweep also run in the `-touch` project, so the 44px coarse-pointer
   target size is enforced too?
