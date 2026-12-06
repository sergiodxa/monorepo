# macos

A native macOS window that runs a Remix 3 app. The only dependency beyond this repo is what macOS ships: Swift, AppKit and WebKit.

There is no production URL. The app is a local `.app`.

## Build

From the repository root, after `bun install`:

```sh
bun run --filter @apps/macos build
open apps/macos/dist/Remix.app
```

`scripts/build.sh` does both halves. `bun build` writes one classic script, `dist/bundle/server.js`, from `bootstrap/server.ts`. `swiftc` compiles `host/Sources/main.swift` and the script copies that binary, `host/Info.plist` and `host/server.html` into `dist/Remix.app`. No Xcode project.

`bun run start` from `apps/macos` builds and opens the app. Quit with ⌘Q, or close the window.

## What you should see

The window opens on **Notes**. The form POSTs a note, the action records it, and the page redirects back to the list with the note in it. **About** is a second route, so a plain link navigates. The notes live in the hidden view's memory and disappear when you quit.

`REMIX_SMOKE=1` fills the form, submits it, opens About, and writes each page's text to the log and a PNG of the web view to `/tmp/remix-page-<n>.png`. That is the check used while building the shell:

```sh
REMIX_SMOKE=1 apps/macos/dist/Remix.app/Contents/MacOS/Remix
```

The same trace is appended to `/tmp/remix-macos.log`, which is where a launch from Finder still leaves it. The log includes the text of each page.

`REMIX_DEBUG=1` writes the request trace to that log without driving the window, and lets Safari's Develop menu attach to either web view. A plain launch writes no log file and keeps both views closed to the inspector.

A link or redirect to anything other than `app:` (an `https:` page, a `mailto:` address) opens in the app macOS assigns to it, so the window always shows this app.

## Architecture

Two `WKWebView`s share one window.

The **hidden** view loads `server.html` from the app bundle. That page runs `server.js`, which builds the Remix router and publishes `globalThis.__sdxcHandle`. The router is the same `router.fetch(request)` a Worker would call. WebKit already has `Request`, `Response`, streams, `URL` and `FormData`, so the router runs there without Node and without a sidecar.

The **visible** view loads `app://local/`. A `WKURLSchemeHandler` receives every request for that scheme. It reads the method, the URL, the headers and the body, calls `__sdxcHandle` through `callAsyncJavaScript`, and returns the status, headers and body as the scheme response. `callAsyncJavaScript` only carries JSON, so the body crosses as base64. There is no `localhost` port.

The route matcher only searches `http` and `https` URLs, so an `app://local` request is shown to the router as `https://local` and a redirect's `Location` is written back to `app://local` before the window sees it. `https://local` is never contacted. It is the name the matcher requires.

WebKit ends a custom-scheme load on a `3xx` and never requests the `Location`, so `server.js` answers a redirect with a blank page whose script runs `location.replace` to the target. The next request is an ordinary GET, and the address follows it.

```
visible WKWebView  -- app:// -->  WKURLSchemeHandler  -- callAsyncJavaScript -->  hidden WKWebView
                                                                                      router.fetch
```

The hidden view is in the window, one pixel under the page view. WebKit does not reliably run a view's scripts until the view is attached to a window. It does not receive clicks; the page view covers it.

Routes are mapped in `app/initializers/router.tsx` directly. `lazy()` would emit a second file, and the hidden view has one script.

`@sdxc/u` styles the pages, and `@sdxc/validate` checks the form. Neither one needs a Cloudflare binding.

## Routes

| Method | Path           | What it does                                     |
| ------ | -------------- | ------------------------------------------------ |
| GET    | `/`            | Lists the notes and shows the form               |
| POST   | `/`            | Records a note and redirects back, or refuses it |
| GET    | `/about`       | A second page, to prove navigation               |
| GET    | `/favicon.ico` | Empty 204, so the icon request is not a 404 page |

## Scripts

| Script      | What it does                                     |
| ----------- | ------------------------------------------------ |
| `build`     | Bundles the router and compiles `dist/Remix.app` |
| `start`     | Builds, then opens the app                       |
| `typecheck` | Type-checks the Remix app with `tsc`             |

Tests run from the repository root: `vp test run --project macos`.

## Known limitations

- **macOS only.** The host is AppKit and WebKit. There is no Windows or Linux build.
- **The body is buffered.** `callAsyncJavaScript` cannot return a stream, so the whole response is base64. HTML pages are small enough. A download would want a different crossing.
- **Cookies do not stick.** `WKWebView` does not persist cookies for a custom scheme, and `HTTPURLResponse` cannot carry two `Set-Cookie` headers. This demo keeps its notes in memory instead of a session. A later cookie jar would store them in Swift and send them back as the `Cookie` header.
- **Redirects are followed by a document.** The action returns `303`. WebKit answers a custom-scheme `3xx` with "Frame load interrupted" and never requests the `Location`. The host returns a small page that runs `location.replace` to that URL, so the next request is a GET and the address follows it.
- **No Node, and no Cloudflare.** Anything the bundle imports has to run in a browser. A package that reads `cloudflare:workers` or `node:` cannot be part of this script.
- **One script, so no `lazy()` routes.** Every controller is in the bundle the hidden view loads at launch.
- **The hidden view is a second browser.** It does not share the page's DOM. Native APIs are not wired yet.

## Next steps

- **Native calls.** A `WKScriptMessageHandlerWithReply` on the hidden view lets the router ask Swift for something the web platform does not have (a file, a window title) and get a promise back. The page itself stays free of that bridge.
- **A shared host.** The Swift app already loads whatever `server.js` is in Resources. The next cut is that host as a framework, with each Remix app supplying its own script and `Info.plist`.
- **A cookie jar and streaming bodies**, for a session and for responses that should not be buffered.
- **Assets.** This demo inlines its CSS through mixins. A stylesheet or an image is another `app://` request the same handler can serve, once something in the router returns those bytes.

## Cloudflare

None. The app does not deploy.
