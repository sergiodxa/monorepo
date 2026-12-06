# ADR-214: `@sdxc/desktop` serves pages over loopback HTTP

## Status

**Accepted** - 2026-12-06

Supersedes the transport parts of [ADR-211](./ADR-211-macos-webkit-remix-shell.md),
[ADR-212](./ADR-212-desktop-package.md) and [ADR-213](./ADR-213-desktop-native-bridge.md): the
`app://` scheme handler, the redirect page, the bridge's cookie jar and redirect following,
`@sdxc/desktop/client`, and the page script that tunnelled WebSockets.

## Background

Page windows loaded `app://local/`, a `WKURLSchemeHandler` that forwarded each request to the
router in the hidden server view. A custom scheme is not an origin WebKit treats as the web, and
each gap needed its own workaround: a blank page running `location.replace` for redirects, a
cookie jar in the bridge, redirects followed inside `serve()` with the landing path in
`X-Desktop-Location`, a page script replacing `WebSocket`, and `startNavigation`, a client
navigation of our own, because Remix's could not run.

## Context

Remix's client runtime intercepts links and forms through the Navigation API and needs
`NavigateEvent.sourceElement`. A probe app (one `WKWebView`, the same page served three ways)
measured what WebKit does on macOS 27:

| Origin                  | Link click                 | Form submit                               | `pushState`               | `fetch()` |
| ----------------------- | -------------------------- | ----------------------------------------- | ------------------------- | --------- |
| `app://local/`          | full reload, no `navigate` | full reload, no `navigate`                | `canIntercept: false`     | works     |
| `file://`               | —                          | —                                         | blocked                   | blocked   |
| `http://127.0.0.1:port` | `navigate`, interceptable  | `navigate` with `formData`, interceptable | `navigate`, interceptable | works     |

`sourceElement` exists on `NavigateEvent.prototype` there too. A real HTTP origin also gets the
rest for free: WebKit follows `3xx` itself, stores cookies (per data store, so per app, and on
disk when they carry an expiry), opens WebSockets and reads `EventSource` streams.

Listening on a port has a cost the scheme handler did not: any local process, and any website
open in the user's browser, can reach `127.0.0.1`. A DNS-rebinding page can even make its own
host name resolve there.

## Decision

The Swift host runs a small HTTP/1.1 server on `127.0.0.1`, and every page window browses it.

- **The server.** `Loopback.swift` listens with Network.framework's `NWListener`, bound to the
  loopback address only. `HTTPConnection.swift` parses requests itself (request line, headers,
  `Content-Length` and chunked bodies, `Expect: 100-continue`), keeps connections alive, and
  writes answers whole with a length or, for a body still being written, as
  `Transfer-Encoding: chunked`; a client that disconnects cancels the body at its source.
  `RouterRequests.swift` forwards each request through the same `callAsyncJavaScript` bridge
  and `stream.chunk`/`end`/`fail` calls the scheme handler used, and `/assets/` is answered from
  the bundle with its content type, `Cache-Control: no-cache` and an `ETag`.
- **The port.** It is derived from the bundle identifier (an FNV-1a hash into 49152–65535), so
  the page origin, and with it cookies and page storage, stays the same between launches.
  `defineApp({ server: { port } })` names a port to try first. A taken port falls back to two
  more derived ports and then to any free port, which gives the pages a fresh origin for that
  launch.
- **Who may use it.** A request is answered only when every rule holds:
  - the connection comes from `127.0.0.1`;
  - `Host` is exactly `127.0.0.1:<port>`, which a rebinding page cannot send;
  - it carries the `__sdxc_desktop` cookie holding a 256-bit secret made at launch, set
    `HttpOnly; SameSite=Strict`. The host opens every window on
    `/__desktop/session?token=…&next=/path`, where the token is random, single-use and valid
    for a minute; the server trades it for the cookie with a `303` to `next`. All page views
    share the default data store, so the cookie reaches every window and tab;
  - a method other than `GET`, `HEAD` and `OPTIONS` sends no foreign `Origin` and no
    `Sec-Fetch-Site` other than `same-origin` or `none`, and a WebSocket upgrade sends the app's
    `Origin`.

  Everything else gets `403`. The secret travels only in `Set-Cookie` and `Cookie`, never in a
  URL or the log, and the server strips its cookie before the router sees the request.

- **The router sees the page's request.** The bridge passes the real URL, headers and cookies
  through and returns status, headers (each `Set-Cookie` on its own) and body untouched, so
  WebKit follows redirects and keeps cookies. The `Request` and `Response` subclasses that keep
  `Cookie` and `Set-Cookie` stay, since the router still runs in a script.
- **WebSockets are real upgrades.** The server answers the handshake once the route accepts it
  through `upgradeWebSocket()`, then reads and writes RFC 6455 frames, relaying messages and
  closes by socket id; a route that refuses answers the upgrade with its status.
- **The browser entry is Remix's.** It calls `run()`, and links, forms, redirects, Back and
  Forward run through Remix's navigation with no document load.
- **The server view shares the pages' origin.** The host loads the hidden view through the
  same session exchange, on `/__desktop/server/`, and imports `/__desktop/server/server.js`.
  Everything under `/__desktop/` is reserved: the server bundle's files come from the app
  bundle, still behind the cookie, and never reach the router. The router's `localStorage`
  and IndexedDB are then the pages' own, with `storage` events in both directions, and its
  `fetch("/path")` goes through the loopback server back to itself; each request is its own
  `callAsyncJavaScript` call, so the router awaiting its own request blocks nothing.
- **Outbound requests.** `serve()` replaces the server view's `fetch()`: an `http(s)` URL on
  another origin goes to the host's `http` module, and relative URLs, the loopback origin,
  `data:` and `blob:` stay with WebKit's. The module runs one `URLSession` with the system's
  proxy and TLS settings, no HTTP cache, and no CORS or forbidden-header filtering: a route sends
  `Cookie`, `Origin`, `Host` and `User-Agent` as given, minus hop-by-hop headers. The head
  (status, headers, final URL, `redirected`) answers the call; body chunks are then pushed to a
  global in the calling view, one at a time, each awaiting the view's acknowledgement, which
  comes once the `ReadableStream` has room. URLSession's delegate runs on its own serial
  queue and suspends a task the moment more than 4 MB wait for the view, resuming it below
  1 MB, so a large download moves at the reader's pace however busy the main thread is.
  `redirect` modes map to the redirect delegate, an `AbortSignal` cancels the task, and
  failures reject with `TypeError` as `fetch()` does.
  `server: { nativeFetch: false }` opts out; `fetch()` from `@sdxc/desktop/macos/http` gives
  page code the same path explicitly.
  - _Why URLSession_: it is the system's HTTP stack, so proxies, PAC files, VPNs, HTTP/2 and 3,
    and the keychain's trust settings work as in every other app, and nothing in WebKit's
    CORS or forbidden-header rules applies.
  - _Why a cookie jar of its own_: the pages' WebKit store holds the loopback session cookie
    and the app's own; sharing it would send those to third parties' servers and let a
    third party's `Set-Cookie` land beside them. The module keeps the jar itself
    (RFC 6265 domain, path, `Secure` and expiry matching over `HTTPCookie`), with the session's
    cookie storage off, and saves cookies with an expiry to
    `Application Support/<bundle id>/HTTP/cookies.plist`. A group-container
    `HTTPCookieStorage` would write outside the app's sandbox container.
- `Info.plist` sets `NSAllowsLocalNetworking`, and the App Sandbox set adds
  `com.apple.security.network.server`.

## Consequences

- Removed: the `app://` scheme handler, the redirect page, the bridge's cookie jar and redirect
  following, `X-Desktop-Location`, `serve()`'s `storage` option, the `@sdxc/desktop/client`
  entry point (`startNavigation`, `navigate`, `resolveFrame`, `LOCATION_HEADER`), and the
  `WebSocket` page script, and the `server://` scheme the hidden view loaded from.
- Pages behave as on the web, including `EventSource`, real redirects and per-origin storage.
- Data an app kept under `server://local`, the session secret and `localStorage` among it,
  starts fresh once on the loopback origin; no released app has data there.
- Pages and the router share storage, so a value a page writes is readable when the router
  renders the next request, and the session secret the router keeps in `localStorage` is
  readable by page scripts too, as it would be by any same-origin script on the web.
- The server view's `fetch()` to another origin would follow CORS like a page's, so `serve()`
  sends those requests through `URLSession` (see "Outbound requests" below); the router
  fetching its own origin still goes through WebKit and the loopback server.
  `127.0.0.1` is a secure context, so camera and microphone capture still work for declared kinds.
- The host owns an HTTP parser and a WebSocket framer. Vitest cannot reach Swift, so
  `bun run smoke` covers them: it checks a single document load across links, a form post and redirect,
  Back and Forward, refusals for a missing cookie, a foreign `Host`, a cross-site `Origin` and a
  spent token, a chunked body after `100 Continue`, two requests on one connection, the
  server view on the pages' origin reading what a page wrote to `localStorage`, and the
  router's own `fetch("/")` answered through the loopback server.
- A port fallback changes the origin for that launch, so cookies with an expiry and page
  storage from earlier launches are out of reach until the usual port is free again.
- Another app on the Mac sees a listening port, and nothing behind it without the cookie.

## Alternatives considered

- **Keep `app://` and grow the workarounds.** Each web feature would need another one, and
  Remix's navigation would never run.
- **`file://`.** It blocks `pushState` and `fetch()`.
- **A random port every launch.** Page storage and persistent cookies are keyed by origin,
  port included, so they would reset on every launch.
- **A token in every URL instead of a cookie.** It would leak through history, `Referer` and
  copied links; a `SameSite=Strict`, `HttpOnly` cookie stays out of page scripts and URLs.
- **Outbound requests through the loopback server as a proxy.** The view would still apply
  CORS to the proxy's answers and drop forbidden headers before they left it.
- **Pulling body chunks from JavaScript.** One round trip per chunk either way; pushing with
  an acknowledgement lets Swift coalesce what arrived meanwhile and suspend the task by itself.

## References

- [ADR-211](./ADR-211-macos-webkit-remix-shell.md), [ADR-212](./ADR-212-desktop-package.md),
  [ADR-213](./ADR-213-desktop-native-bridge.md)
- `packages/desktop/templates/host/Loopback.swift`, `HTTPConnection.swift`,
  `RouterRequests.swift`, `AppSocket.swift`, `NativeHTTP.swift`; `packages/desktop/src/fetch.ts`,
  `src/native/http.ts`
- RFC 6455 (The WebSocket Protocol), RFC 9112 (HTTP/1.1)
