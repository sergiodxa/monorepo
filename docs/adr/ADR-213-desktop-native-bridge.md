# ADR-213: `@sdxc/desktop` reaches macOS through declared config and typed native calls

## Status

**Accepted** - 2026-12-06. The redirect, client navigation and WebSocket rules below that
depended on the `app://` scheme are **superseded** by
[ADR-214](./ADR-214-desktop-pages-over-loopback-http.md).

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
- On a custom scheme, the Navigation API lets a page intercept only fragment changes, so
  Remix's client navigation cannot run there. Both rules are why pages moved to loopback HTTP
  ([ADR-214](./ADR-214-desktop-pages-over-loopback-http.md)).
- macOS 27 refuses to load an ad-hoc signed WidgetKit extension ("not entitled to run in the
  App Sandbox"), and App Groups need a Team ID that ad-hoc signing lacks.

## Decision

- **Static surface is declared.** `defineApp()` in `@sdxc/desktop/config` declares the window,
  commands, menus, dock menu, menu bar item, settings, widgets, URL schemes and file types.
  `sdxc-desktop build --config` loads it with Bun, validates it, writes `Resources/app.json`
  and the matching `Info.plist` keys, and the Swift host builds every native surface from it.
- **Actions are calls.** `@sdxc/desktop/macos/<module>` exposes one entry point per Swift module, so a later `windows/` or `linux/` tree sits beside it. Each
  call posts `{ module, method, args }` to a `WKScriptMessageHandlerWithReply` and settles
  as a `Result` with a stable error code. Outside the app every call fails with
  `unavailable`, and `@sdxc/desktop/test` stubs the handler for tests.
- **What macOS reports is an event.** The host calls one global the server installs through
  `on(type, listener)`, and dispatches the same event to pages as `desktop:<type>`.
- **The host is one Swift module per concern.** `templates/host/*.swift` compile together; a
  native module implements `NativeModule` and is listed once in the registry.
- **Redirects, cookies and client navigation are WebKit's and Remix's.** Pages browse the
  host's loopback HTTP server, so WebKit follows redirects and stores cookies, and the browser
  entry runs Remix's own navigation ([ADR-214](./ADR-214-desktop-pages-over-loopback-http.md)).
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
  Statements commit one by one unless they run inside a transaction.
- **A transaction holds its database instead of opening a second connection.** `begin` runs
  `BEGIN IMMEDIATE` on the database's one connection and answers an id; calls carrying the id run
  at once, calls without it queue on the serial queue until commit or rollback, so readers and
  writers never block the queue itself. The host rolls back after an idle timeout (15s by default)
  and when the server view starts loading again, which it watches through the view's `isLoading`,
  because the ids died with the bundle. The data-table driver builds one D1 adapter per open
  transaction over a database bound to its id, so the D1 compiler stays shared and savepoints are
  plain SQL. A call through the outer `db` inside a scope waits for that scope, so it times out
  rather than deadlocking forever.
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
- **Bodies stream through script messages, and sockets relay frames through the bridge.** The
  bridge reads a body until it ends or a task passes with no chunk, so a complete body costs one
  `callAsyncJavaScript` round trip and a body still being written answers its head with a stream
  id; each later chunk is a `stream` call Swift answers before the next is read, which is the
  backpressure, and a client that disconnects cancels the reader. A fetch router has no upgrade,
  so the loopback server holds the page's WebSocket, Swift relays frames by socket id, and the
  bridge sends the upgrade `Request` through the router, where `upgradeWebSocket()` accepts it
  the way Deno's does. `101` is not a status a script-made `Response` may have, so the route
  answers any status below `300` and the host writes the `101`.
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
  server starts. A path is all a page needs to come back, and the window's URL, which Remix's
  navigation keeps current, supplies it. A smoke run never restores, so it stays repeatable.
- **Crash reports are written in-process and announced until cleared.** The signal handler uses
  only async-signal-safe calls into a path prepared at launch, on an alternate stack, and
  `NSApplicationCrashOnExceptions` makes AppKit end the app on an exception rather than log it.
  Saved reports are emitted every launch until `crashes.clear`, so delivery is at least once.
- **Permissions are declared, and the declaration is the gate.** `permissions` writes each
  resource's `Info.plist` usage strings and entitlements, and the host reads those strings back
  before it asks: macOS ends a process that requests a protected resource without one, so an
  undeclared kind fails with `undeclared`. WebKit exposes `navigator.mediaDevices` on the
  loopback origin (`127.0.0.1` is a secure context) only when the camera or microphone usage
  string exists, and the page views grant capture only to that origin for declared kinds. The build also
  links Core Location, Contacts, EventKit, Photos, Core Bluetooth and Speech only for declared
  kinds, through Swift compilation conditions, because App Store review rejects a binary that
  uses a framework without its purpose string; an undeclared module answers `undeclared`.
- **App Store builds sandbox and sign from one flag.** `build --app-store` adds the App Sandbox
  set (network client and server, user-selected files, Downloads, app-scoped bookmarks, printing) plus the
  declared permissions, embeds the profile and repeats its application and team identifiers in
  the signature. Widgets and `updateFeed` are refused there, the widget extension needing its
  own profile and the App Store owning updates; `sandbox: true` tries the same sandbox on a
  direct build. `upload` hands altool `@env:`/`@keychain:` references so no secret is in argv.
- **Apps extend the host with their own Swift, registered by the build.** `native.sources` lists
  Swift files compiled into the host; the build finds each non-private class adopting
  `NativeModule` and writes a generated `appNativeModules()` under `DESKTOP_APP_MODULES`, which
  replaces the template's empty one. The package's files never change, the app's module uses the
  same `NativeArgs`/`NativeReply`/`Host.shared.emit` API the built-ins do, and `defineNative` plus
  augmenting `DesktopEvents` type it from TypeScript. A name a built-in already uses is skipped,
  so a package upgrade adding a module cannot replace the built-in one.
- **App ID capabilities ride on a profile, on any build.** MusicKit, ShazamKit and WeatherKit
  authenticate the App ID the signature's provisioning profile names, so `capabilities` requires
  `--profile` on Developer ID and development builds as well as `--app-store`. Only WeatherKit is
  an entitlement (`com.apple.developer.weatherkit`), checked against the profile before compiling;
  MusicKit and ShazamKit are App Services the profile cannot show, so a missing service surfaces at
  run time as the module's `failed` error. Each capability compiles its module through a Swift
  condition, as declared permissions do, and an undeclared one answers `undeclared`.
- **Frameworks newer than the minimum macOS link weakly and answer `unsupported`.** Foundation
  Models and the window-free `TranslationSession(installedSource:target:)` exist from macOS 26,
  so the host imports them behind `canImport` and calls them behind `#available`; the linker
  then weak-links both frameworks and the app still launches on macOS 14. Neither needs a
  purpose string, so `ai`, `language`, `maps`, `vision`, `pdf` and `ml` compile into every app,
  while `audio` checks `permissions.microphone` and `speech.transcribe` stays behind the
  Speech compilation condition.
- **Streamed model output arrives as events and becomes a `ReadableStream` in TypeScript.** A
  native call answers once, so `ai.stream` answers a request id and each new piece of text is an
  `ai` event carrying it, ending with `done: true` (and the error code when it failed). The
  wrapper buffers events from before the id arrives and hands the route a stream it can pipe into
  a `Response`; cancelling the stream cancels the Swift task.
- **Translation uses only installed languages.** Downloading a language needs the system sheet a
  SwiftUI `.translationTask` presents, which a hidden server view cannot show, so `translate`
  answers `not-installed` for a pair the user has yet to download in System Settings, and
  `translationStatus` lets the page say so before the user asks.
- **Node's gaps close in two places: the bundler and the host.** `build` bundles the server for
  the browser, so Bun's polyfills cover the pure built-ins, and a generated entry imports
  `node-globals` before the app to install `process`, `Buffer`, `global` and `setImmediate`
  (replacing the polyfill's `nextTick`, which drops its arguments and breaks `node:stream`). What
  needs the operating system (processes, sockets, environment, machine facts) is a native module
  rather than a `node:fs`/`node:child_process` shim, since a synchronous Node API cannot be honest
  over an asynchronous bridge.
- **Processes run without a shell and stay inside the sandbox.** `process.run` and `spawn` take
  arguments as an array; a shell runs only when the caller names `/bin/sh -c`. A sandboxed app
  (detected from `APP_SANDBOX_CONTAINER_ID`) runs only executables inside its own bundle, the rule
  App Review applies, so no config flag is needed to keep App Store builds safe. Spawned processes
  end when the app quits or the server reloads, and the host ignores `SIGPIPE` so a write to an
  exited child fails instead of ending the app.
- **Sockets use Network.framework and listen on loopback by default.** The sandbox already grants
  `network.client` and `network.server` for the loopback page server, so `net` adds no entitlement;
  `listen` and `bind` take `127.0.0.1` unless the caller names a wider host, so a route cannot open
  a port to the network by accident.
- **`AsyncLocalStorage` needs a build rewrite, not only a runtime.** JavaScriptCore ships no
  AsyncContext, and it resumes an `await` on a native promise without calling any user code, so
  patching `Promise.prototype.then` and the timers carries a store into callbacks but loses it at
  the first `await`. The server build therefore runs through `Bun.build` (the only way to add a
  plugin, which also resolves `node:async_hooks` to the runtime), then parses each output chunk
  with `oxc-parser` and rewrites `await x` to `r(c(), await b(x))`, `yield` in async generators the
  same way, and `for await` to restore the frame per iteration and on exit. Rewriting the bundled
  output, after TypeScript and JSX are gone, covers npm dependencies with one parser setting. A
  resumed frame stays current until the microtask queue drains, then resets, so a host call never
  inherits a finished request's store. It costs about 0.1 µs and one microtask per `await`, small
  next to a bridge round trip, so it is on by default and `server.asyncContext: false` turns it off.

## Consequences

- An app adds a menu item or a setting by editing its config, and a route reaches the system
  with one typed call whose failure it can branch on.
- Native code is tested at two levels: TypeScript wrappers against the stubbed handler, and the
  Swift side through `DESKTOP_SMOKE` runs of a real build.
- Widgets cannot be checked with a local ad-hoc build.
