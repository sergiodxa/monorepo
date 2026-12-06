# @sdxc/desktop

Run a Remix fetch router as a native macOS app inside WebKit, with no TCP port and no third-party shell.

A hidden web view runs your server bundle and a visible one shows its pages. The window loads `app://local/`, and a small Swift host hands each request to `router.fetch()` in the hidden view, so cookies, redirects, form posts, streamed bodies and WebSockets work as they do on a server. The app's menus, settings, widgets and system integrations are declared in TypeScript, and the server reaches macOS through typed calls into Swift.

## Installation

```sh
npm add @sdxc/desktop remix
```

[`remix`](https://www.npmjs.com/package/remix) is a peer dependency. Building an app needs macOS 14 or later with the Xcode command line tools (`xcode-select --install`), and [Bun](https://bun.sh) on `PATH`; App Intents also need the full Xcode.

| Entry point     | Exports                                                                          |
| --------------- | -------------------------------------------------------------------------------- |
| `.`             | `serve`, `upgradeWebSocket`, `DesktopSocket`, `createMemoryStorage`, …           |
| `./config`      | `defineApp` and the config types                                                 |
| `./native`      | `call`, `on`, `NativeError` and one namespace per macOS module (`clipboard`, …)  |
| `./client`      | `startNavigation`, `navigate` and `resolveFrame` for the browser entry           |
| `./data-table`  | `createSqliteDatabaseAdapter`, a `remix/data-table` driver over the app's SQLite |
| `./test`        | `stubNative` and `sendEvent`, to run native calls and events in a test           |
| `./test/sqlite` | `sqliteStubs`, the `sqlite` module over in-memory `node:sqlite` databases        |
| `sdxc-desktop`  | The command line: `build`, `dev`, `package`, `notarize` and `upload`             |

## Usage

### Serve a router

The server entry builds your router and calls `serve()`. Pass the hidden view's `localStorage` so cookies with an expiry survive a quit:

```typescript
import { serve } from "@sdxc/desktop";
import { createRouter } from "remix/router";

let router = createRouter();

router.get(
	"/",
	() =>
		new Response("<h1>Hello from a Mac app</h1>", {
			headers: { "content-type": "text/html; charset=utf-8" },
		}),
);

serve(router, { storage: localStorage });
```

The bundle runs in WebKit, so it imports anything that runs in a browser. Routes may load their controllers with `import()`: the server bundle is split into chunks the hidden view loads on first use.

### Build and run the app

```sh
bunx @sdxc/desktop build server.ts --name Notes \
	--client browser.ts \
	--stylesheet app.css \
	--public public
open dist/Notes.app
```

Pages link the bundles and files as `/assets/browser.js`, `/assets/app.css` and `/assets/<file>`, served from the app bundle. `bunx @sdxc/desktop dev server.ts …` takes the same flags, runs the app, and reloads it on every change.

### Declare the app

A config module declares what macOS needs before the server runs. Pass it to `build` with `--config`:

```typescript
import { defineApp } from "@sdxc/desktop/config";

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.example.notes",
	window: { width: 960, height: 640, titleBar: "hiddenInset", restore: true },
	commands: {
		"new-note": { label: "New Note", shortcut: "cmd+n", href: "/notes/new" },
		"copy-latest": { label: "Copy Latest Note", shortcut: "cmd+shift+c" },
	},
	menus: [menu("Notes", (item) => [item.command("new-note"), item.command("copy-latest")])],
	statusItem: {
		symbol: "note.text",
		items: (item) => [item.command("new-note"), item.separator(), item.role("quit")],
	},
	settings: (setting) => ({
		notify: setting.toggle({ label: "Notify when a note is saved", default: false }),
	}),
	urlSchemes: ["notes"],
}));
```

A command with `href` opens that path; any other reaches the server as a `command` event. Settings get a native Settings window (⌘,) and persist across launches.

### Talk to macOS

`@sdxc/desktop/native` calls Swift from the server bundle or a page. Every function answers a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result), and outside the app every call fails with code `unavailable`, so the same code runs in a browser and in tests:

```typescript
import { clipboard, dock, notifications, on, typedSettings } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";

import type app from "./app.config.js";

let settings = typedSettings<typeof app>();

on("command", async ({ command }) => {
	if (command !== "copy-latest") return;
	await clipboard.writeText(await latestNote());
	await dock.setBadge(null);
	let notify = await settings.get("notify");
	if (isSuccess(notify) && notify.data) await notifications.show({ title: "Copied" });
});
```

Pages receive the same events as `desktop:<type>` DOM events on `window`.

### Navigate in place

The browser entry hydrates islands with `run()` from `remix/component` and hands navigation to `startNavigation()`, so same-app links and forms update the page in place:

```typescript
import { resolveFrame, startNavigation } from "@sdxc/desktop/client";
import { run } from "remix/component";

let runtime = run({
	resolveFrame,
	loadModule: (url, name) => import(url).then((module) => module[name]),
});

startNavigation(runtime);
```

## API

### `@sdxc/desktop`

#### `serve(app: Fetcher, options?: ServeOptions): DesktopHandler`

Installs `app` as the window's server and returns the handler the Swift host calls, which a test calls directly with a method, URL, headers and base64 body. The router sees each request as `https://local/…`, and redirects come back onto `app://local`. `options.storage` keeps cookies that carry an expiry; without it every cookie ends with the process. It also replaces the realm's `Response` with a subclass whose headers keep `Set-Cookie`.

The window has one origin, so cookie domains are never compared. Bodies cross to the window as base64, and the bundle's outbound `fetch()` is subject to CORS like any page's.

#### `upgradeWebSocket(request: Request, options?: UpgradeOptions): Result<WebSocketUpgrade, Error>`

Accepts a WebSocket a page opened on the route's URL, after the same middleware and cookies as any request. Return `upgrade.data.response` from the route and talk through `upgrade.data.socket`; `options.protocol` picks one of the subprotocols the page offered. Fails for a request no page socket opened, so the route can answer `426`.

#### `DesktopSocket`

The server's end of a page's socket, with the standard `send()`, `close()`, `readyState`, `url`, `protocol` and `open`, `message`, `close` and `error` events. Binary frames arrive as an `ArrayBuffer`, and frames sent before the page sees `open` are queued in order.

#### `createMemoryStorage(): KeyValueStorage`

A cookie storage that lasts as long as the object, for tests and for sessions that end with the process.

#### `HANDLER_GLOBAL`

The `globalThis` property, `"__sdxcDesktop"`, where `serve()` installs the handler the host calls.

#### Types

- `Fetcher`: anything with `fetch(request: Request): Promise<Response>`, such as a Remix router.
- `ServeOptions` and `KeyValueStorage`: `serve()`'s options, and the `getItem`/`setItem`/`removeItem` part of Web Storage that `localStorage` fits.
- `DesktopHandler` and `BridgeResult`: the function Swift calls, with `cancel(stream)` and `socket(id, event)`, and the status, header pairs, base64 body and optional `stream` id it answers.
- `UpgradeOptions`, `WebSocketUpgrade`, `DesktopSocketEventMap`, `SocketData` and `SocketEvent`: `upgradeWebSocket()`'s options and answer, a socket's events, what `send()` takes, and what the host reports a page did with a socket.

### `@sdxc/desktop/config`

#### `defineApp(definition: AppDefinition | ((helpers: AppHelpers) => AppDefinition)): DefinedApp`

Answers the plain config the build writes for Swift. The callback form receives `menu(label, items)`; every list of menu entries (`menus`, `dockMenu`, `contextMenus`, `statusItem.items`) is a callback handed the item builders, and `settings` is one handed the setting builders. The settings keep their literal types for `typedSettings<typeof app>()`.

- Item builders: `item.command(id)`, `item.link(label, href, shortcut?)`, `item.role(role, label?)`, `item.separator()` and `item.submenu(label, items)`.
- Setting builders: `setting.toggle`, `setting.text`, `setting.select` (with `options`) and `setting.number` (with `min`, `max`, `step`), each taking `label`, `default` and an optional `description`.
- Roles: `about`, `settings`, `hide`, `hideOthers`, `showAll`, `quit`, `undo`, `redo`, `cut`, `copy`, `paste`, `selectAll`, `minimize`, `zoom`, `close`, `toggleFullScreen`, `reload`, `back`, `forward`, `find`, `findNext`, `findPrevious`, `recent` (Open Recent), `mergeAllWindows`, `selectNextTab`, `selectPreviousTab`, `moveTabToNewWindow`, `toggleTabBar` and `showAllTabs`.

| Field          | What it declares                                                                                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`         | The window title, the app menu and the `.app` name                                                                                                                                   |
| `identifier`   | The bundle identifier                                                                                                                                                                |
| `version`      | The version Finder shows                                                                                                                                                             |
| `icon`         | A square PNG of 1024px or more, relative to the config file                                                                                                                          |
| `window`       | `width`, `height`, `minWidth`, `minHeight`, `titleBar` (`default`, `hiddenInset`, `hidden`), `vibrancy` (`sidebar`, `window`, `under-window`, `hud`), `tabbing`, `newTab`, `restore` |
| `commands`     | `{ label, shortcut?, href?, global? }` by id; `global: true` keeps the shortcut while another app is in front                                                                        |
| `menus`        | Menus between the app menu and the Window menu, in order                                                                                                                             |
| `dockMenu`     | The Dock icon's menu                                                                                                                                                                 |
| `contextMenus` | Right-click menus by name, shown on elements marked `data-desktop-context-menu="<name>"`                                                                                             |
| `statusItem`   | A menu bar item with a `title`, an SF Symbol `symbol`, or both, and its `items`                                                                                                      |
| `settings`     | The Settings window's controls, by key                                                                                                                                               |
| `widgets`      | `{ name, description, families }` by kind; `families` from `small`, `medium`, `large`                                                                                                |
| `urlSchemes`   | Schemes the app opens, such as `"notes"` for `notes://…`                                                                                                                             |
| `fileTypes`    | `{ name, extensions, role? }` the app opens from Finder and the Dock                                                                                                                 |
| `services`     | Services menu entries: `{ label, sendTypes, returnTypes? }` from `text`, `url`, `files`                                                                                              |
| `intents`      | Shortcuts and Siri actions: `{ title, description?, parameters?, opensApp?, phrases?, symbol? }`                                                                                     |
| `activities`   | `NSUserActivity` types `activity.set()` may use                                                                                                                                      |
| `updateFeed`   | The HTTPS JSON feed `updates.check()` reads                                                                                                                                          |
| `copyright`    | The line Finder and the About panel show                                                                                                                                             |
| `category`     | An App Store category such as `"public.app-category.productivity"`                                                                                                                   |
| `menuBarOnly`  | Runs the app with no Dock icon and no app menu                                                                                                                                       |
| `permissions`  | A reason per protected resource: `camera`, `microphone`, `location`, `contacts`, `calendars`, `reminders`, `photos`, `bluetooth`, `speechRecognition`                                |
| `sandbox`      | Runs a direct build in the App Sandbox, as `build --app-store` always does                                                                                                           |

A resource left out of `permissions` stays unreachable: pages are refused it and its module fails with `undeclared`. The build links Core Location, Contacts, EventKit, Photos, Core Bluetooth and Speech only for the declared kinds (EventKit for `calendars` or `reminders`), and `permissions.status()` answers `not-determined` for an undeclared one; AVFoundation, for the camera and microphone, is always linked. A declared `camera` or `microphone` lets pages call `navigator.mediaDevices.getUserMedia()`.

#### Types

`AppConfig`, `AppDefinition`, `DefinedApp`, `AppHelpers`, `CommandSpec`, `MenuSpec`, `MenuItemSpec`, `MenuRole`, `MenuItems`, `MenuItemBuilders`, `StatusItemSpec`, `StatusItemDefinition`, `SettingSpec`, `SettingValue`, `SettingBuilders`, `WidgetSpec`, `WidgetFamily`, `WidgetData`, `FileTypeSpec`, `ServiceSpec`, `ServiceDataType`, `IntentSpec`, `IntentParameterSpec`, `IntentParameterType`, `WindowSpec`, `TitleBarStyle`, `Vibrancy`, `WindowTabbing`, `PermissionsSpec` and `Shortcut` (a string such as `"cmd+shift+s"`) describe each field above.

### `@sdxc/desktop/native`

#### `call<Value>(module: string, method: string, args?: object): Promise<Result<Value, NativeError>>`

Sends one method to Swift and answers its value. Every module function is a typed wrapper over it.

#### `NativeError`

Why Swift refused a call. `code` is stable — `unavailable` outside the app, `denied` for a refused permission, `undeclared`, `not-found`, `invalid`, or a module's own — and `message` is for people.

#### `on(type, listener): () => void`

Calls `listener` with each event of `type` and returns a function that stops it. `DesktopEvents` types every detail:

| Event          | When                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| `command`      | A command ran; `source` names the menu, dock, status item, shortcut, context menu, global shortcut or tab bar |
| `setting`      | A setting changed, with its `key` and `value`                                                                 |
| `open-url`     | The app was asked to open one of its URL schemes                                                              |
| `open-file`    | A file was opened from Finder, Open Recent or the Dock icon, one event per file                               |
| `drop`         | Files were dropped on an element marked `data-desktop-drop`                                                   |
| `continue`     | Handoff, search or Spotlight continued an activity or item                                                    |
| `notification` | A notification was clicked, one of its actions chosen, or it was dismissed                                    |
| `service`      | Another app ran one of the declared services                                                                  |
| `intent`       | Shortcuts, Siri or Spotlight ran one of the declared intents                                                  |
| `crash`        | A saved crash report, a web content process that ended, or an uncaught script error                           |
| `appearance`   | The system switched between light and dark                                                                    |
| `activity`     | The app became active or went to the background                                                               |
| `power`        | Sleep, wake, lock, unlock, battery, AC, or a thermal state change                                             |
| `window`       | A window focused, blurred, closed, resized, moved, minimized, restored or went full screen                    |
| `screen`       | A display was connected, removed or changed                                                                   |
| `download`     | A download a page started finished or failed                                                                  |
| `update`       | `updates.install()` progress                                                                                  |
| `location`     | A new position while `location.watch()` runs                                                                  |

#### Modules

Each module is a namespace export. Their JSDoc carries the options and the failure codes of every function.

| Module          | Functions                                                                                                                                                                                                                                                                     |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activity`      | `set`, `clear`: the Handoff and search activity of a window                                                                                                                                                                                                                   |
| `app`           | `info`, `paths`, `quit`, `relaunch`, `hide`, `focus`, `haptic`, `appearance`, `setAppearance`, `loginItem`, `setLoginItem`, `addRecentDocument`, `recentDocuments`, `clearRecentDocuments`                                                                                    |
| `auth`          | `availability`, `authenticate`: Touch ID, or the account password with `allowPassword`                                                                                                                                                                                        |
| `bluetooth`     | `state`, `scan`: the radio's state and a timed scan for Bluetooth LE devices                                                                                                                                                                                                  |
| `calendar`      | `calendars`, `events`, `addEvent`, `reminders`, `addReminder`                                                                                                                                                                                                                 |
| `clipboard`     | `readText`, `writeText`, `readHTML`, `writeHTML`, `readImage`, `writeImage` (base64 PNG), `clear`, `changeCount`                                                                                                                                                              |
| `contacts`      | `search` by name or email, `get` by id                                                                                                                                                                                                                                        |
| `crashes`       | `reports`, `clear`: crash reports saved from earlier runs                                                                                                                                                                                                                     |
| `dialogs`       | `openFile`, `saveFile`, `message`                                                                                                                                                                                                                                             |
| `dock`          | `setBadge`, `badge`, `bounce`, `cancelBounce`, `setProgress`, `setIcon`                                                                                                                                                                                                       |
| `files`         | `readText`, `writeText`, `read`, `write` (base64), `exists`, `stat`, `list`, `remove`, `makeDirectory`, `bookmark`, `resolveBookmark`; paths may start with `~`                                                                                                               |
| `intents`       | `handle`, `reply`, `fail`: answering the declared intents                                                                                                                                                                                                                     |
| `keychain`      | `get`, `set`, `remove`, `accounts`: generic passwords under the bundle identifier unless a `service` is named                                                                                                                                                                 |
| `location`      | `current`, `watch`, `unwatch`                                                                                                                                                                                                                                                 |
| `menu`          | `setCommandEnabled`, `setCommandChecked`, `setCommandLabel`, `setStatusTitle`, `setStatusSymbol`, `setStatusVisible`, `popup`                                                                                                                                                 |
| `notifications` | `permission`, `requestPermission`, `show`, `cancel`, `cancelAll`, `pending`, `delivered`, `removeDelivered`                                                                                                                                                                   |
| `permissions`   | `status`, `request`, `openSettings`, for the declared kinds plus `notifications`, `screenRecording`, `accessibility` and `fullDiskAccess`                                                                                                                                     |
| `power`         | `preventSleep`, `allowSleep`, `state` (battery, thermal state, idle time, screen lock)                                                                                                                                                                                        |
| `quickLook`     | `preview`, `close`: files in the Quick Look panel                                                                                                                                                                                                                             |
| `screen`        | `displays`, `cursor`                                                                                                                                                                                                                                                          |
| `services`      | `handle`, `reply`, `fail`: answering the declared services                                                                                                                                                                                                                    |
| `settings`      | `get`, `set`, `all`, `reset`, `open`, and `typedSettings<typeof app>()`, which checks keys and values against the config                                                                                                                                                      |
| `shell`         | `openExternal`, `openPath`, `showInFinder`, `trash`, `beep`, `share`                                                                                                                                                                                                          |
| `shortcuts`     | `register`, `unregister`, `unregisterAll`: shortcuts that work while another app is in front; `register` fails with `taken` when another app holds one                                                                                                                        |
| `sound`         | `play`, `names`: system and bundled sounds by name                                                                                                                                                                                                                            |
| `speech`        | `say`, `stop`, `speaking`, `voices`                                                                                                                                                                                                                                           |
| `spotlight`     | `index`, `remove`, `removeAll`: the app's records in Spotlight search                                                                                                                                                                                                         |
| `sqlite`        | `open` (a D1-shaped database), `query`, `exec`, `batch` (one transaction), `close`, `path`                                                                                                                                                                                    |
| `updates`       | `check`, `install`: a signed update from `updateFeed`                                                                                                                                                                                                                         |
| `widgets`       | `update`, `reload`, `kinds`, `current`: the data each declared widget shows                                                                                                                                                                                                   |
| `windows`       | `open`, `list`, `current`, `focus`, `close`, `setTitle`, `setSize`, `bounds`, `setBounds`, `setPosition`, `center`, `minimize`, `restore`, `toggleFullScreen`, `setAlwaysOnTop`, `setDocumentEdited`, `setRepresentedFile`, `mergeAll`, `tabs`, `find`, `print`, `printToPDF` |

#### Types

`DesktopEvents`, `DesktopEventType` and `DesktopListener` type `on()`, and `NativeMessage` is what `call()` sends. Each module exports the types of its own options and answers, such as `windows.OpenOptions` or `notifications.NotificationOptions`.

### `@sdxc/desktop/client`

#### `startNavigation(runtime: NavigationRuntime): DesktopNavigation`

Takes over link clicks and form submissions in the browser entry, since WebKit gives a custom scheme no `navigate` event. Same-app navigations reload the top frame, which diffs the document in place and keeps islands hydrated; history moves with `pushState`, and back and forward restore the scroll position. It reads `data-rmx-target`, `data-rmx-src`, `data-rmx-history`, `data-rmx-reset-scroll`, `data-rmx-reset-focus` and `data-rmx-document`, and leaves modified clicks, `download`, `target="_blank"`, fragment jumps and other origins to the browser. A failed navigation loads the document instead. The answer has `navigate(href, options?)` and `dispose()`.

#### `navigate(href: string, options?: NavigateOptions): Promise<void>`

Navigates from code the way a link click does, through the running `startNavigation()`. `options` takes `target`, `src`, `history` (`push` or `replace`), `resetScroll` and `resetFocus`.

#### `resolveFrame`

A `ResolveFrame` for `run()` that marks a response the host reached through redirects as redirected, so a form that redirects shows the page it landed on.

#### `LOCATION_HEADER`

The header, `X-Desktop-Location`, the host sets on a response it reached by following redirects.

#### Types

`DesktopNavigation`, `NavigateOptions` and `NavigationRuntime`.

### `@sdxc/desktop/data-table`

#### `createSqliteDatabaseAdapter(name: string): DatabaseDriver`

A `remix/data-table` driver for the database `name`, kept at `~/Library/Application Support/<identifier>/Databases/<name>.sqlite`. Statements run off the main thread, one at a time, and each commits on its own: a data-table transaction groups statements without rolling them back.

### `@sdxc/desktop/test`

#### `stubNative(stubs?: NativeStubs): NativeStub`

Answers native calls in a test from `stubs`, keyed `"<module>.<method>"`, each a `{ value }`, an `{ error: { code, message? } }`, or a function of the call's arguments. A call with no stub fails with `unknown-method`. The answer records `calls` and has `restore()`.

#### `sendEvent(type: string, detail: unknown): void`

Delivers an event to `on()` listeners the way the host does.

#### Types

`NativeStubs`, `NativeStub` and `StubAnswer`.

### `@sdxc/desktop/test/sqlite`

#### `sqliteStubs(): NativeStubs`

Stubs for the `sqlite` module over fresh in-memory `node:sqlite` databases, one per name, so queries and migrations run for real: `stubNative({ ...sqliteStubs() })`.

## Command line

```sh
bunx @sdxc/desktop --help
```

Every command exits 0 when done, 1 when a tool it runs fails, and 2 for a usage error or an input it cannot read.

### `build <server>`

Writes and signs `<out>/<name>.app` from the module that calls `serve()`. With a config, it fills `Info.plist` from it (URL schemes, file types, activities, icon, copyright, category, `menuBarOnly`, permission usage strings), builds the widgets into `Contents/PlugIns`, and generates the App Intents. A real identity signs with a secure timestamp and the hardened runtime, which notarization requires.

| Flag                      | Use                                                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `--config <file>`         | A module whose default export is `defineApp({ … })`; the flags below override it                                                   |
| `--name <name>`           | The app's name. Required without `--config`                                                                                        |
| `--identifier <id>`       | The bundle identifier. Defaults to the config's, else `dev.sdxc.desktop.<name>`                                                    |
| `--app-version <version>` | The version Finder shows. Defaults to the config's, else `0.0.1`                                                                   |
| `--client <file>`         | A browser entry bundled into `/assets/` with its chunks; repeatable                                                                |
| `--stylesheet <file>`     | A stylesheet bundled into `/assets/` with its imports; repeatable                                                                  |
| `--public <dir>`          | A folder copied into `/assets/` as it is                                                                                           |
| `--icon <file>`           | A square PNG of 1024px or more. Overrides the config's `icon`                                                                      |
| `--universal`             | Compile the host for Apple silicon and Intel Macs                                                                                  |
| `--sign <identity>`       | The codesign identity, or `-` for ad hoc. Defaults to the keychain's Apple Development certificate, else Developer ID, else ad hoc |
| `--out <dir>`             | Where the `.app` goes. Defaults to `dist`                                                                                          |
| `--app-store`             | Sandbox the app, embed `--profile`, and sign with the keychain's Apple Distribution certificate unless `--sign` names one          |
| `--profile <file>`        | The Mac App Store provisioning profile. Required with `--app-store`                                                                |
| `--json`                  | Print `{ app, executable, name, identifier, version }`                                                                             |

Widgets load only from an app signed with an Apple-issued identity; an Apple Development certificate works.

### `dev <server>`

Builds the app with `build`'s flags (all but `--app-store`, `--profile` and `--json`), runs it with `DESKTOP_DEBUG=1`, and on each change rebuilds the bundles without recompiling Swift, then reloads the server and the windows. `--watch <dir>` (repeatable) narrows what is watched; by default it is the working directory minus `--out`, `node_modules` and dot folders. Ctrl-C quits the app.

### `package <app>`

Writes `<name>-<version>.dmg`, which opens on the app beside an Applications shortcut, and `<name>-<version>.zip` for notarization and update feeds, beside the app or in `--out <dir>`. `--pkg` writes only a signed `<name>-<version>.pkg` that installs into `/Applications`, as App Store Connect takes it, signed with `--installer-sign <identity>` or the keychain's Mac App Store installer certificate, else its Developer ID Installer one. `--json` prints `{ app, name, version, dmg, zip: { path, sha256, size } }`, or `{ app, name, version, pkg }` with `--pkg`.

### `notarize <file>`

Submits a `.dmg`, `.zip` or `.app` to Apple's notary service, waits for the verdict, and staples the ticket to the submitted disk image or app. A rejection exits 1 and names the `xcrun notarytool log` command that explains it. `--json` prints `{ file, id, status, stapled }`.

| Flag                        | Use                                                                   |
| --------------------------- | --------------------------------------------------------------------- |
| `--keychain-profile <name>` | Credentials saved with `xcrun notarytool store-credentials`           |
| `--apple-id <email>`        | The Apple ID to submit as, with `--team-id` and `--password-env`      |
| `--team-id <id>`            | The developer team the Apple ID submits for                           |
| `--password-env <name>`     | The environment variable holding the Apple ID's app-specific password |
| `--staple <path>`           | What to staple the ticket to; a submitted `.zip` needs it             |

### `upload <pkg>`

Sends a `.pkg` from `package --pkg` to App Store Connect with `xcrun altool`, for TestFlight and App Review. `--json` prints `{ file, uploaded }`.

| Flag                     | Use                                                                                       |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| `--api-key <id>`         | An App Store Connect API key, read from `~/.appstoreconnect/private_keys/AuthKey_<id>.p8` |
| `--api-issuer <id>`      | The key's issuer id                                                                       |
| `--apple-id <email>`     | The Apple ID to upload as, with `--password-env` or `--keychain-item`                     |
| `--password-env <name>`  | The environment variable holding the Apple ID's app-specific password                     |
| `--keychain-item <name>` | The keychain item holding it                                                              |

## Pattern: Context Menus On Records

Mark an element with the menu's name and the record it stands for; a command chosen from that menu reaches the server with the nearest `data-desktop-context` value.

```typescript
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	commands: { "copy-note": { label: "Copy" }, "delete-note": { label: "Delete" } },
	contextMenus: {
		note: (item) => [item.command("copy-note"), item.separator(), item.command("delete-note")],
	},
});
```

```tsx
<li data-desktop-context-menu="note" data-desktop-context={String(note.id)}>
	{note.body}
</li>
```

```typescript
import { clipboard, on } from "@sdxc/desktop/native";

on("command", async ({ command, source, context }) => {
	if (source !== "context-menu" || context === undefined) return;
	if (command === "copy-note") await clipboard.writeText(await noteBody(context));
	if (command === "delete-note") await deleteNote(context);
});
```

`menu.popup("note", { x, y })` opens the same menu from code and answers the chosen command instead of sending an event.

## Pattern: A Window With A Hidden Title Bar

`hiddenInset` keeps the traffic lights over the page, and `vibrancy` shows through wherever the page's background is transparent. Mark what moves the window with `data-desktop-drag` (or the inherited `--desktop-app-region: drag`); links, buttons, fields and `data-desktop-no-drag` stay clickable.

```tsx
<header data-desktop-drag>
	<h1>Notes</h1>
	<button type="button" data-desktop-no-drag>
		New
	</button>
</header>
```

```typescript
import { windows } from "@sdxc/desktop/native";

let opened = await windows.open("/notes/42", {
	titleBar: "hidden",
	vibrancy: "sidebar",
	tab: true,
});
```

`tab: true` opens beside the calling window as a tab; `window.tabbing` in the config decides whether new windows tab on their own, and `window.newTab` what the tab bar's "+" opens.

## Pattern: Dropping Files On A List

Files dropped from Finder on an element marked `data-desktop-drop` reach the server with their real paths. The element carries `data-desktop-drop-over` while files hover it, and unmarked elements keep WebKit's own drop.

```tsx
<ul data-desktop-drop="notes">…</ul>
```

```typescript
import { files, on } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";

on("drop", async ({ paths, target }) => {
	if (target !== "notes") return;
	for (let path of paths) {
		let text = await files.readText(path);
		if (isSuccess(text)) await createNote(text.data);
	}
});
```

## Pattern: Streaming Responses And WebSockets

A body still being written reaches the window as it is written, so server-sent events and streamed HTML arrive incrementally; when the page stops reading, the stream is cancelled. A page opens a WebSocket on a relative URL, and the matching route accepts it:

```typescript
import { serve, upgradeWebSocket } from "@sdxc/desktop";
import { isFailure } from "@sdxc/result";
import { createRouter } from "remix/router";

let router = createRouter();

router.get("/echo", ({ request }) => {
	let upgrade = upgradeWebSocket(request);
	if (isFailure(upgrade)) return new Response("Expected a WebSocket", { status: 426 });
	let { socket, response } = upgrade.data;
	socket.addEventListener("message", (event) => socket.send(event.data));
	return response;
});

serve(router, { storage: localStorage });
```

```typescript
let socket = new WebSocket("/echo");
socket.addEventListener("open", () => socket.send("ping"));
```

A route that answers anything else refuses the socket, and the page sees `error` and a `close` with code `1006`. A page's sockets close when it leaves the page, and `ws://` or `wss://` URLs on other hosts open the browser's own WebSocket.

## Pattern: Notifications With Actions And Replies

```typescript
import { notifications, on } from "@sdxc/desktop/native";

await notifications.show({
	title: "Note saved",
	data: { note: "42" },
	actions: [
		{ id: "snooze", title: "Remind Me in 10 Minutes", background: true },
		{ id: "append", title: "Add a Line", background: true, reply: { placeholder: "More…" } },
	],
	reportDismiss: true,
});

on("notification", async ({ action, data, reply }) => {
	if (action === null) return openNote(data.note);
	if (action === "snooze") await notifications.show({ title: "Note saved", delaySeconds: 600 });
	if (action === "append" && reply) await appendLine(data.note, reply);
});
```

A click on the notification itself is `action: null`, and a cleared one is `"dismiss"` with `reportDismiss`. `at` or `delaySeconds` schedules a notification, and `pending()` lists what is scheduled.

## Pattern: Services, Shortcuts And Siri

Services add entries to every app's Services menu; intents become Shortcuts actions, and those with `phrases` (naming the app as `{app}`, ten intents at most) also become App Shortcuts in Spotlight and Siri. A handler's answer replaces the selection or becomes Siri's reply, within 25 seconds.

```typescript
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	services: {
		"title-case": { label: "Title Case", sendTypes: ["text"], returnTypes: ["text"] },
	},
	intents: {
		"add-note": {
			title: "Add Note",
			parameters: { text: { title: "Text", type: "string" } },
			phrases: ["Add a note in {app}"],
			symbol: "note.text",
		},
	},
});
```

```typescript
import { intents, services } from "@sdxc/desktop/native";

services.handle("title-case", ({ text }) => titleCase(text ?? ""));

intents.handle("add-note", async ({ text }) => {
	await createNote(String(text));
	return "Added the note.";
});
```

Parameter types are `string`, `number`, `integer`, `boolean` and `date` (an ISO 8601 string), and an `optional` one is `null` when left empty. macOS lists services and actions once a signed build has run from `/Applications`.

## Pattern: Handoff And Spotlight

```typescript
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	activities: ["com.example.notes.note"],
});
```

```typescript
import { activity, on, spotlight } from "@sdxc/desktop/native";

await activity.set(windowId, {
	type: "com.example.notes.note",
	title: note.title,
	path: `/notes/${note.id}`,
	searchable: true,
});

await spotlight.index([{ id: String(note.id), title: note.title, path: `/notes/${note.id}` }]);

on("continue", (detail) => {
	if (detail.source === "spotlight") markOpened(detail.id);
});
```

Continuing either opens its `path` in the active window before `continue` arrives.

## Pattern: Store Data In SQLite

The server reads no files, so migrations ship in the bundle as plain SQL. `sqlite.batch()` runs several statements in one real transaction when a change must apply whole.

```typescript
import { createSqliteDatabaseAdapter } from "@sdxc/desktop/data-table";
import { column as c, Database, table } from "remix/data-table";

let notes = table({ name: "notes", columns: { id: c.integer().primaryKey(), body: c.text() } });

let db = new Database(createSqliteDatabaseAdapter("notes"));

await db.migrate([
	{
		id: "20261206000000",
		name: "create_notes",
		up: "create table notes (id integer primary key, body text not null);",
	},
]);

await db.create(notes, { id: 1, body: "Hello" });
```

## Pattern: Testing Native Calls

```typescript
import { createSqliteDatabaseAdapter } from "@sdxc/desktop/data-table";
import { on } from "@sdxc/desktop/native";
import { sendEvent, stubNative } from "@sdxc/desktop/test";
import { sqliteStubs } from "@sdxc/desktop/test/sqlite";
import { Database } from "remix/data-table";
import { afterEach, expect, test } from "vitest";

let native = stubNative({ ...sqliteStubs(), "dock.setBadge": { value: null } });
afterEach(() => native.restore());

test("a command badges the dock", async () => {
	let db = new Database(createSqliteDatabaseAdapter("notes"));
	on("command", () => void badgeUnread(db));
	sendEvent("command", { command: "refresh", source: "menu" });
	await expect.poll(() => native.calls.map((call) => call.method)).toContain("setBadge");
});
```

## Pattern: Shipping A Notarized Release

```sh
bunx @sdxc/desktop build server.ts --config app.config.ts --universal \
	--sign "Developer ID Application: Example Inc. (ABCDE12345)"
bunx @sdxc/desktop package dist/Notes.app --out release
bunx @sdxc/desktop notarize release/Notes-1.0.0.dmg --keychain-profile notary
```

To update itself, the app declares `updateFeed`, a JSON document with `version`, `url` (the zip `package` wrote), `sha256`, and optional `notes` and `minimumSystemVersion`. `updates.check()` reports a newer build, and `updates.install()` downloads it, checks the checksum and the signing team, and relaunches into it, reporting progress as `update` events.

## Pattern: Shipping To The Mac App Store

The config needs a `category` and declares no widgets or `updateFeed`, since the App Store installs updates.

```sh
bunx @sdxc/desktop build server.ts --config app.config.ts --universal \
	--app-store --profile Notes.provisionprofile
bunx @sdxc/desktop package dist/Notes.app --pkg --out release
bunx @sdxc/desktop upload release/Notes-1.0.0.pkg --api-key ABC123DEF4 --api-issuer 69a6de7e-…
```

In the App Sandbox (`--app-store`, or `sandbox: true` to try it on a direct build) the app reaches the network, files the user picks or drops, `~/Downloads` and the declared permissions. Its data folder, with the SQLite databases and `~` in `files` paths, moves to `~/Library/Containers/<identifier>/Data`. A picked file stays reachable for that run only, so keep `files.bookmark(path)` and reopen it next launch with `files.resolveBookmark(bookmark)`.

## Pattern: Debugging And Smoke-Testing The Window

`DESKTOP_DEBUG=1` writes the request trace and each page's text to a log in the temporary directory and lets Safari's Develop menu attach to both web views. `DESKTOP_SMOKE=<file.js>` also runs that script after every page load and saves a PNG of each page:

```sh
DESKTOP_SMOKE=smoke.js dist/Notes.app/Contents/MacOS/Notes
```

```js
globalThis.__desktopSmoke = async (load) => {
	if (load === 1) return document.title === "Notes" ? "done" : "fail: wrong page";
};
```

The function is called with 1, 2, … per load; `"done"` quits with status 0 and a string starting with `"fail"` quits with status 1.

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/desktop": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
