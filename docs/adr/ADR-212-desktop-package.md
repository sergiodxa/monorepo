# ADR-212: `@sdxc/desktop` builds any Remix router into a macOS app

## Status

**Accepted** - 2026-12-06. How pages reach the router (the `app://` scheme, the redirect page and
the cookie jar) is **superseded** by [ADR-214](./ADR-214-desktop-pages-over-loopback-http.md).

## Background

ADR-211 put a WebKit shell around one Remix app in `apps/macos`: a Swift host, a JSON bridge
to `router.fetch()` and a build script, all written for that app. Nothing in them knew about
its notes or routes, and every next step (cookies, assets, split bundles) was a change to the
shell rather than to the app.

## Context

Running the shell in WebKit turned up two rules a Node test never sees. A script-made `Request`
drops a `Cookie` header and a script-made `Response` drops `Set-Cookie`, both as forbidden
header names, so a session cookie could not exist in the hidden view at all. A module script
in a page served from a custom scheme also had not run when `didFinish` fired, so the host
could not tell a slow start from a broken bundle.

## Decision

The shell is the package `@sdxc/desktop`, and `apps/macos` is an app built with it.

- `serve(router)` installs the handler the host calls. The router reads cookies from a
  `Request` subclass and sets them through a `Response` subclass installed in the hidden view,
  so both forbidden names survive. Pages reach it over loopback HTTP, which WebKit treats as a
  real origin for redirects and cookies ([ADR-214](./ADR-214-desktop-pages-over-loopback-http.md)).
- The Swift host ships in `templates/host/`. The hidden view loads a page from
  `/__desktop/server/` on the pages' loopback origin and the host imports `server.js` into it with `await import()`, so readiness is the import
  settling and a failure arrives with its reason. Chunks load from the same origin, which is
  what lets routes use `lazy()`.
- The host answers `/assets/*` from `Resources/assets` before asking the router, as a CDN
  in front of a Worker would, so browser entries, stylesheets and static files need no route.
- `sdxc-desktop build <server> --name <name>` bundles the server, browser entries and
  stylesheets with `bun build`, writes `Info.plist`, and compiles the host with `swiftc`.
  `DESKTOP_SMOKE=<file.js>` drives a built window from a script and quits with its verdict.

## Consequences

- Another Remix app becomes a Mac app with one entry file and one command, and the package's
  tests cover the bridge in Node and the cookie round trip in a real browser.
- The app keeps its session secret in `localStorage`, which the hidden view shares with the
  pages on the loopback origin; cookies live in WebKit's own store for that origin.
- Remix's client navigation runs in the pages ([ADR-214](./ADR-214-desktop-pages-over-loopback-http.md)).
- Building needs macOS, the Xcode command line tools and Bun. CI runs the package's tests but
  never compiles the host; `bun run smoke` in `apps/macos` is the check that does.

## Alternatives considered

- **Keep the shell in the app and copy it per app.** Every fix would land once per copy.
- **A cookie jar in Swift.** The host would parse `Set-Cookie` itself and still could not get
  the header out of a script-made response, which the JavaScript side has to fix anyway.
- **Following redirects inside the bridge.** The address bar would keep the POST's URL.

## References

- [ADR-211](./ADR-211-macos-webkit-remix-shell.md) — the shell this package grew out of
- `packages/desktop/README.md` — usage, the command line and the smoke hook
