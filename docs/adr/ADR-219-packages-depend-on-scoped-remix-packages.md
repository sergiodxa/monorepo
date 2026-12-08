# ADR-219: Packages depend on the scoped `@remix-run/*` packages, apps on `remix`

## Status

Accepted — 2026-12-08

## Background

Every `@sdxc/*` package that uses Remix declared `remix` as an exact peer (`"remix": "3.4.0"`)
and imported its subpaths: `remix/data-schema`, `remix/component`, `remix/router`. `remix`
publishes no code of its own. Each of its 108 entry points is a one-line re-export of a scoped
package, so `remix/component` is `export * from '@remix-run/component'` and `remix/router` is
`export * from '@remix-run/fetch-router'`. Behind them are 49 `@remix-run/*` packages:
the CLI, HMR, the Node server, S3 and Redis session storage, and the test runner.

## Context

Most packages use a small slice of that. Of the 103 packages that import Remix, 63 import one
subpath and 22 import two. `@sdxc/uuid`'s command line imports only `remix/data-schema` and
`remix/router`, yet installing it as an optional peer installs the whole framework.

The exact `remix` peer also tied every package to one Remix release. A Remix minor release
moved the peer in every package at once, even in packages whose scoped package had not
changed, and a consumer had to run exactly that release.

Packages like `@sdxc/jsonc`, `@sdxc/semver` and `@sdxc/math` use only `data-schema`. Requiring
`remix` from them made a reader outside Remix install a web framework to validate input.

Two Remix modules must load once per program. The component runtime keeps module state (the
scheduler, the context tree), and `fetch-router` context keys and `data-table`'s `sql`
fragments are compared by identity. A copy loaded twice breaks both silently.

## Decision

1. A package imports Remix through the scoped package that defines the module:
   `@remix-run/data-schema`, `@remix-run/component`, `@remix-run/fetch-router`. Each import of
   `remix/<path>` maps to the specifier its re-export names, so the mapping is mechanical:
   `remix/router` → `@remix-run/fetch-router`, `remix/routes` → `@remix-run/fetch-router/routes`,
   `remix/middleware/session` → `@remix-run/session-middleware`,
   `remix/data-schema/coerce` → `@remix-run/data-schema/coerce`.
2. A scoped package a package's library code imports is a **peer** with a caret range from
   the version current Remix installs (`"@remix-run/data-schema": "^1.0.2"`), and a
   devDependency at that exact version. A peer keeps one copy in the consumer's install,
   shared with the app's own `remix`, whose dependencies on the same packages use carets too.
   A scoped package only tests import is a devDependency alone. A package that already listed
   `remix` as a regular dependency lists the scoped packages there instead, with the same
   caret ranges. A peer that was optional stays optional.
3. A package that renders JSX sets `"jsxImportSource": "@remix-run/component"` in its own
   tsconfig, so emitted code imports `@remix-run/component/jsx-runtime`.
4. Apps keep `remix`, pinned exactly, and import `remix/<path>`. `remix/component` re-exports
   `@remix-run/component`, so an app and the packages it uses share one module instance.
   A module augmentation is the one place app code names a scoped package: an app writes
   `declare module "@remix-run/fetch-router"` and lists `@remix-run/fetch-router` as a
   dependency. TypeScript merges an augmentation into the module it names, and an augmentation
   of `remix/router` that loads before a package's augmentation of `@remix-run/fetch-router`
   produces two separate symbols, so packages and apps augment the same module.
   A test mock in an app names `remix/<path>` to replace a module for app code alone, or the
   scoped module to replace it for the packages that import it too, declaring that package.
5. `@sdxc/kit` keeps `remix` as a peer beside its scoped peers. That peer is the Remix release
   `sdxc create` scaffolds and `sdxc upgrade` and `sdxc doctor` move an app to, and the kit's
   templates and stubs are app code that imports `remix/<path>`.
6. `sdxc ui` copies `@sdxc/ui` components into an app, so the registry rewrites each copied
   `@remix-run/<name>` specifier back to `remix/<path>`.
7. `test/remix-imports.test.ts` fails when a package's source imports `remix`, when an app
   imports a scoped package `remix` re-exports, when an augmentation names `remix/<path>`, or
   when a workspace imports or augments a scoped package its `package.json` does not declare.

## Consequences

### Positive

- A package installs only the Remix modules it uses. An optional command-line peer is two
  small packages instead of a framework.
- A Remix release that leaves a scoped package's major version alone needs no new package
  release; a consumer on a newer `remix` satisfies the caret peers as they are.
- A reader outside Remix can use the `data-schema`-only packages.
- Published type declarations name the package that defines each type.

### Negative

- A package lists one peer per scoped package instead of one `remix` peer, and the scoped
  versions move on their own schedules. The enforcement test keeps the lists honest.
- Package source and app source spell the same import differently, which a reader moving
  between the two has to keep in mind. App augmentations name `@remix-run/fetch-router` while
  the app's imports name `remix/router`.

### Neutral

- The repository root lists `remix` as a devDependency at the apps' exact version. Bun compiles
  every file an app's command line loads with that app's `jsxImportSource`, so package source an
  app imports asks for `remix/component/jsx-runtime`; the root copy resolves it to the same
  `@remix-run/component` the package imports. Published packages ship compiled JSX and need none.

- Installers that add peers automatically (npm 7+, pnpm, Bun) install the scoped peers for a
  consumer that has `remix`, resolving them to the same copies `remix` uses.

## Alternatives Considered

### Keep the exact `remix` peer

Leaves every package pulling in all 49 scoped packages and tied to one Remix release.

### Make `remix` a regular dependency of each package

Gives each package its own `remix` whenever ranges differ, which loads the component runtime
twice. Peers are what keep one copy.

### Move apps to the scoped packages too

Apps are written against Remix as one framework and upgrade it as one version. `remix` gives
them one pin that `sdxc upgrade` moves, and its docs use `remix/<path>` throughout.

## References

- [ADR-007: Publishable package releases](./ADR-007-publishable-package-releases.md)
- [ADR-187: Package command lines](./ADR-187-package-command-lines.md)
- [Remix Data Table 1.1 release notes](https://github.com/remix-run/remix/blob/main/packages/data-table/CHANGELOG.md)
