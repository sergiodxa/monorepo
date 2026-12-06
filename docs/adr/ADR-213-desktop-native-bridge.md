# ADR-213: `@sdxc/desktop` reaches macOS through declared config and typed native calls

## Status

**Accepted** - 2026-12-06

## Background

ADR-212 made `@sdxc/desktop` a package that runs any Remix router in a macOS window. The app
could serve pages, but nothing on the server side could touch the system: no menus, no
settings, no clipboard, no notifications, no dock badge, no widgets.

## Context

The server bundle runs in a hidden WKWebView, so it cannot link Swift. Some native surfaces
must exist before any script runs (the menu bar, the Settings window, URL schemes, widget
kinds); others are actions the server takes while it handles a request. Code that calls them
also has to run under Vitest and in a plain browser, where there is no host.

Building it turned up three platform rules:

- WebKit does not follow a 3xx answered by a `WKURLSchemeHandler`, for documents or `fetch()`.
- On a custom scheme, the Navigation API lets a page intercept only fragment changes. Link
  clicks fire no `navigate` event and `pushState` reports `canIntercept: false`, so Remix's
  client navigation cannot run in the window.
- macOS 27 refuses to load an ad-hoc signed WidgetKit extension ("not entitled to run in the
  App Sandbox"), and App Groups need a Team ID that ad-hoc signing lacks.

## Decision

- **Static surface is declared.** `defineApp()` in `@sdxc/desktop/config` declares the window,
  commands, menus, dock menu, menu bar item, settings, widgets, URL schemes and file types.
  `sdxc-desktop build --config` loads it with Bun, validates it, writes `Resources/app.json`
  and the matching `Info.plist` keys, and the Swift host builds every native surface from it.
- **Actions are calls.** `@sdxc/desktop/native` exposes one namespace per Swift module. Each
  call posts `{ module, method, args }` to a `WKScriptMessageHandlerWithReply` and settles
  as a `Result` with a stable error code. Outside the app every call fails with
  `unavailable`, and `@sdxc/desktop/test` stubs the handler for tests.
- **What macOS reports is an event.** The host calls one global the server installs through
  `on(type, listener)`, and dispatches the same event to pages as `desktop:<type>`.
- **The host is one Swift module per concern.** `templates/host/*.swift` compile together; a
  native module implements `NativeModule` and is listed once in the registry.
- **Redirects for scripts are followed in the bridge.** A request without document headers has
  its redirects followed inside `serve()`, cookies included, and the final path comes back in
  `X-Desktop-Location`; `resolveFrame` from `@sdxc/desktop/client` turns that into the redirect
  Remix reads. Document loads keep the redirect page from ADR-212, and links and forms stay
  document loads.
- **Widgets read a file, not an App Group.** The host writes each widget's data to
  `~/Library/Application Support/<identifier>/Widgets/`, and the sandboxed extension reads it
  through a home-relative read-only exception, which works for ad-hoc and Developer ID alike.
  Seeing a widget render needs an Apple-issued signing identity; an Apple Development
  certificate is enough, so `build` signs with the keychain's Apple Development certificate
  (else its Developer ID one) unless `--sign` names another identity or `-`. The extension is linked with `NSExtensionMain` as its entry point, as
  Xcode links one, because an extension that starts at its own `main` crashes on launch.

- **SQLite lives in the host.** WebKit has no SQLite a script can open, so the `sqlite` module runs
  `libsqlite3` in Swift, with one serial queue and one WAL connection per database file. TypeScript
  gets a D1-shaped database, so `remix/data-table` reuses the D1 driver's SQLite compiler unchanged.
  Statements commit one by one, as on D1; `batch` is the atomic path.
- **Pages opt into native behavior with attributes.** A right-click inside
  `data-desktop-context-menu="<name>"` shows a menu declared in `contextMenus`, carrying the
  nearest `data-desktop-context` value on its `command` event, and `data-desktop-drag` (or the
  inherited `--desktop-app-region: drag`) moves a window whose title bar is hidden. Each is a
  script the host injects into page views, because WebKit on macOS drops `-webkit-app-region`
  and offers no context-menu hook to a page.
- **Global shortcuts use Carbon hot keys.** `RegisterEventHotKey` works without the
  Accessibility permission an event tap needs, so a `global` command or `shortcuts.register`
  costs the user no prompt, and a combination another app holds fails with `taken`.

## Consequences

- An app adds a menu item or a setting by editing its config, and a route reaches the system
  with one typed call whose failure it can branch on.
- Native code is tested at two levels: TypeScript wrappers against the stubbed handler, and the
  Swift side through `DESKTOP_SMOKE` runs of a real build.
- Responses are still buffered whole, and widgets cannot be checked with a local ad-hoc build.
