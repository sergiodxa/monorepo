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
  clicks, form submissions and `navigation.navigate()` fire no `navigate` event, and the one
  `pushState` fires reports `canIntercept: false`, so Remix's client navigation cannot run in
  the window. `pushState` and `replaceState` still accept any same-origin path, and back and
  forward between those entries fire `popstate` without a load.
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
  Remix reads. Document loads keep the redirect page from ADR-212.
- **Client navigation is a page listener over Remix's frames.** `startNavigation` from
  `@sdxc/desktop/client` takes same-app clicks and submissions from DOM events, reloads the
  runtime's top frame (so Remix diffs the document and hydrates islands as its own navigation
  does), and moves history with `pushState`; `popstate` reloads the frame and restores the
  saved scroll. The resolver records each redirect against the reload's signal, which is how
  the listener learns the URL to show. It is opt-in from the client entry, and anything that
  fails falls back to the document load.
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
- **Dropped files keep WebKit's drop and read paths from the drag pasteboard.** A script marks
  `data-desktop-drop` elements as drop targets and posts the target once the DOM `drop` fires;
  the host then reads the file URLs from `NSPasteboard(name: .drag)`, which holds the last drag
  until the next starts. The page view stays a plain `WKWebView`, and unmarked elements keep
  WebKit's own drop.
- **Spotlight results map back to paths in the host.** A continued Core Spotlight item names only
  its identifier, so `spotlight.index` keeps each item's path in the app's defaults and the host
  opens it before emitting `continue`. Handoff activities carry their path in `userInfo`, and only
  the config's `activities` are accepted, since macOS continues no type `Info.plist` omits.
- **Global shortcuts use Carbon hot keys.** `RegisterEventHotKey` works without the
  Accessibility permission an event tap needs, so a `global` command or `shortcuts.register`
  costs the user no prompt, and a combination another app holds fails with `taken`.
- **Bodies stream through script messages, and sockets are tunnels through the bridge.** The
  bridge reads a body until it ends or a task passes with no chunk, so a complete body costs one
  `callAsyncJavaScript` round trip and a body still being written answers its head with a stream
  id; each later chunk is a `stream` call Swift answers before the next is read, which is the
  backpressure, and WebKit stopping the task cancels the reader. WebKit opens no WebSocket on a
  custom scheme and a fetch router has no upgrade, so a page script replaces `WebSocket` for
  same-app URLs, Swift relays frames by tunnel id, and the bridge sends an upgrade `Request`
  through the router, where `upgradeWebSocket()` accepts it the way Deno's does. `101` is not a
  status a script-made `Response` may have, so the route answers any status below `300`.
- **Services and intents wait on a reply call.** Event listeners return nothing, so a `service`
  or `intent` event carries an id and the server answers with `services.reply` /
  `intents.reply` (`handle()` wraps both), each timing out after 25 seconds. A service call is
  synchronous in AppKit, so the host spins the main run loop until the reply lands, which keeps
  the server view's JavaScript running. Notification actions stay per-`show()`, each action set
  hashed into a stable category id, so no category needs declaring in the config.
- **App Intents metadata comes from Xcode's processor without Xcode projects.** The build
  generates an `AppIntent` per intent, compiles it into the host with `-emit-const-values-path`
  and the App Intents protocol list, and runs `xcrun appintentsmetadataprocessor` over the
  constant values to write `Resources/Metadata.appintents`, the step Xcode runs itself.
- **Window restoration is the host's own list.** With `window.restore`, the host saves each
  window's path, frame and tab leader to user defaults at quit and reopens them before the
  server starts. A path is all a page needs to come back, and client navigation keeps it current
  through `pushState`. A smoke run never restores, so it stays repeatable.
- **Crash reports are written in-process and announced until cleared.** The signal handler uses
  only async-signal-safe calls into a path prepared at launch, on an alternate stack, and
  `NSApplicationCrashOnExceptions` makes AppKit end the app on an exception rather than log it.
  Saved reports are emitted every launch until `crashes.clear`, so delivery is at least once.
- **Permissions are declared, and the declaration is the gate.** `permissions` writes each
  resource's `Info.plist` usage strings and entitlements, and the host reads those strings back
  before it asks: macOS ends a process that requests a protected resource without one, so an
  undeclared kind fails with `undeclared`. WebKit exposes `navigator.mediaDevices` on `app://`
  (a scheme-handler page is a secure context) only when the camera or microphone usage string
  exists, and the page views grant capture only to `app://` for declared kinds. The build also
  links Core Location, Contacts, EventKit, Photos, Core Bluetooth and Speech only for declared
  kinds, through Swift compilation conditions, because App Store review rejects a binary that
  uses a framework without its purpose string; an undeclared module answers `undeclared`.
- **App Store builds sandbox and sign from one flag.** `build --app-store` adds the App Sandbox
  set (network client, user-selected files, Downloads, app-scoped bookmarks, printing) plus the
  declared permissions, embeds the profile and repeats its application and team identifiers in
  the signature. Widgets and `updateFeed` are refused there, the widget extension needing its
  own profile and the App Store owning updates; `sandbox: true` tries the same sandbox on a
  direct build. `upload` hands altool `@env:`/`@keychain:` references so no secret is in argv.

## Consequences

- An app adds a menu item or a setting by editing its config, and a route reaches the system
  with one typed call whose failure it can branch on.
- Native code is tested at two levels: TypeScript wrappers against the stubbed handler, and the
  Swift side through `DESKTOP_SMOKE` runs of a real build.
- Widgets cannot be checked with a local ad-hoc build.
