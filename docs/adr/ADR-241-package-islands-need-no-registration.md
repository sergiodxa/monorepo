# ADR-241: Package Islands Need No Registration

## Status

Accepted - 2026-12-22

## Context

- The Remix Vite plugin gives an island its own browser chunk when it is declared with
  `clientEntry(import.meta.url, …)`.
- Packages declare theirs by specifier, `clientEntry("@sdxc/ui/confirm#ConfirmPhrase", …)`, which
  the plugin skips. Five apps listed every one by hand in `bootstrap/browser.ts`, and a missing
  line left the island as server HTML that never hydrated.

## Decision

1. `packageIslands()` in `scripts/package-islands-plugin.ts` rewrites those specifiers to
   `import.meta.url` while an app builds. An app lists it before `remix()` in `vite.config.ts`.
2. It covers workspace packages only. An island under `node_modules` keeps its specifier.
3. Packages keep declaring islands by specifier.

## Consequences

- Using a package's island takes no line in the app.
- A module imported from a barrel emits a chunk for each island in it. A page loads only the ones
  it renders.
- An app outside this repository still maps the specifiers it uses.
- `scripts/package-islands-plugin.test.ts` fails on a package island written in a form the Remix
  plugin would skip.

## Alternatives Considered

- **`import.meta.url` in the packages.** It builds, but with `@pitlane/assets` 0.2.2 `vite dev`
  fails on an island installed from npm, even when the package is excluded from pre-bundling. It
  also breaks an app bundled without Vite, which finds islands by name.
- **`import.meta.glob` over the packages.** It takes file paths, so it would tie each app to the
  packages' folders and emit a chunk for every component.
