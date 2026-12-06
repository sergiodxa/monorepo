# ADR-211: A macOS window runs Remix inside WebKit

## Status

**Accepted** - 2026-12-05. The shell moved into `@sdxc/desktop`; see
[ADR-212](./ADR-212-desktop-package.md) for how it builds and serves assets. The `app://` scheme
handler below is **superseded** by [ADR-214](./ADR-214-desktop-pages-over-loopback-http.md):
pages load from an HTTP server on `127.0.0.1`, where WebKit follows redirects and keeps cookies.

## Background

A desktop shell for a Remix app is the kind of dependency this repo does not take. Electron,
Tauri, Electrobun and a Bun sidecar each bring a runtime, a bundler and an update story of
their own, and the app they run is still a web page talking to something over a pipe. macOS
already ships the two pieces that matter: a window (AppKit) and a browser engine that
implements `Request`, `Response`, streams and `FormData` (WebKit). Remix 3's router is
`router.fetch(request)`. It does not need Node to answer one.

## Context

The fetch router is documented to run in a browser. `remix/router`, `remix/component/server`
and the `@sdxc/u` and `@sdxc/validate` modules this shell uses do not import `node:` or
`cloudflare:workers`. A bundle of them is a script WebKit can run.

`WKWebView` will not intercept `http` or `https`. It will hand a custom scheme to a
`WKURLSchemeHandler`. That handler sees the method, the URL, the headers and, for a form
POST, the body on `httpBodyStream` rather than `httpBody`. It has to reply with a status, a
header map and bytes. It cannot reply with a `ReadableStream`, and `callAsyncJavaScript`
only carries JSON, so a body has to be encoded to cross.

The route matcher that ships with Remix searches `http` and `https` only. An `app://`
URL matches nothing, whatever its path is. The handler can still use the custom scheme
in the window: it shows the router `https://local` (a name, not a connection) and writes
a redirect's `Location` back to `app://local` before the window sees it. A `Location` left
as `https://local` would leave the scheme handler and hit the network.

WebKit does not follow that redirect. A `3xx` from the scheme handler ends the load
("Frame load interrupted") and the `Location` is never requested. The bundled script
answers the POST with a blank document that runs `location.replace` to the redirect URL,
so the next request is an ordinary GET and the address bar shows it. The script builds
that document, rather than the Swift host, so the escaping of the URL is under test.

`WKWebView` does not persist cookies on a custom scheme, and `HTTPURLResponse` holds one
value per header name, so two `Set-Cookie` headers cannot both be delivered. A demo that
needs per-browser state has to keep it somewhere else, or store the cookies in the host.

`sdxc create` writes a Cloudflare Worker in the app layout. This shell has no Worker, no
bindings and no deploy. Putting it under `apps/` still lets the repo's test runner and
doctor see it. The Swift sources live in `host/`, which the Worker layout does not name,
and the app stays off the converted-app list until a native shell has a layout of its own.

## Decision

`apps/macos` is a private app. Its Remix code follows the app folders. `bootstrap/server.ts`
is bundled to one classic script. A small Swift host, compiled with `swiftc` and assembled
into a `.app` by `scripts/build.sh`, opens one window with two web views:

1. A hidden view loads the script and exposes `__sdxcHandle`, which calls `router.fetch`.
2. A visible view loads `app://local/`. The scheme handler forwards each request to
   `__sdxcHandle`, which matches it as `https://local`, and returns the response with
   redirects pointed back at `app://local`. No port is opened.

The demo is a note list. GET `/` renders it, POST `/` records a note and answers `303`,
GET `/about` is a second page. Notes live in the hidden view's memory. Routes are mapped
eagerly because the bundle is one file. Styling uses `@sdxc/u`. The form is checked with
`@sdxc/validate`.

Native APIs wait. When they come, the router asks Swift through
`WKScriptMessageHandlerWithReply` and gets a promise back. The host already reads its
script from the bundle's Resources, which is the seam a later shared framework would keep:
the same binary, a different `server.js`.

## Consequences

- A person on this Mac builds and opens a window with one command, and the page in it was
  rendered by Remix. Navigation and a form POST work without a server process.
- The bundle can only import code that runs in a browser. A Worker binding or a `node:`
  import fails the build, or throws when the hidden view loads the script.
- Responses are buffered and base64-encoded. Cookie sessions do not survive a navigation
  until the host stores them itself.
- The app is macOS-only, and it is not part of the Worker deploy or the converted-app
  layout guard.
- `sdxc doctor` runs here, as it does for every directory under `apps/` with a
  `package.json`. Checks that look for a Worker config skip. The `routes` check warns that
  the mappings are not `lazy()`, which is the trade this bundle makes.

## Alternatives considered

- **Electron, Tauri, Electrobun, wry, a Bun sidecar.** Each one is a third-party runtime
  wrapped around a web view, which is the dependency the shell exists to avoid. Tauri's
  view is already WebKit; the part we would have used is the part macOS ships.
- **JavaScriptCore instead of a hidden web view.** JSC does not provide `Request`,
  `Response`, streams or `FormData`. Remix would need a polyfill of the platform it is
  written against. The hidden `WKWebView` is that platform.
- **A `localhost` server in Swift, with the window loading `http://127.0.0.1`.** This
  works, and cookies would work with it. It also opens a port, which the scheme handler
  does not. The port stays available as a fallback if a custom scheme cannot express
  something a real origin can, such as a cookie jar we decide not to write by hand.
- **Inlining the router in the visible view and rendering on the client.** The page would
  paint, and it would not be the server router answering a request. The form POST would
  never reach an action.

## References

- `apps/macos/README.md` — how to build the `.app`, and the limitations above in operational form
- Remix fetch router — runs anywhere `fetch` does, including a browser
