# @sdxc/desktop

Run a Remix fetch router as a native macOS app inside WebKit, with no third-party shell.

A hidden web view runs your server bundle and visible ones show its pages. The windows browse a small HTTP server the Swift host runs on `127.0.0.1`, which hands each request to `router.fetch()` in the hidden view, so cookies, redirects, form posts, streamed bodies, WebSockets and Remix's client navigation work as they do on the web. The app's menus, settings, widgets and system integrations are declared in TypeScript, and the server reaches macOS through typed calls into Swift.

## Installation

```sh
npm add @sdxc/desktop remix
```

[`remix`](https://www.npmjs.com/package/remix) is a peer dependency. Building an app needs macOS 14 or later with the Xcode command line tools (`xcode-select --install`), and [Bun](https://bun.sh) on `PATH`; App Intents also need the full Xcode.

| Entry point        | Exports                                                                          |
| ------------------ | -------------------------------------------------------------------------------- |
| `.`                | `serve`, `upgradeWebSocket`, `DesktopSocket`, `createMemoryStorage`, …           |
| `./config`         | `defineApp` and the config types                                                 |
| `./macos`          | `call`, `on`, `defineNative` and `NativeError`, shared by every module           |
| `./macos/<module>` | One macOS module each, such as `./macos/clipboard`, imported as a namespace      |
| `./data-table`     | `createSqliteDatabaseAdapter`, a `remix/data-table` driver over the app's SQLite |
| `./test`           | `stubNative` and `sendEvent`, to run native calls and events in a test           |
| `./test/sqlite`    | `sqliteStubs`, the `sqlite` module over in-memory `node:sqlite` databases        |
| `sdxc-desktop`     | The command line: `build`, `dev`, `package`, `notarize` and `upload`             |

## Usage

### Serve a router

The server entry builds your router and calls `serve()`:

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

serve(router);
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
import * as settings from "@sdxc/desktop/macos/settings";

export const settingset = settings.define({
	notify: settings.toggle({ label: "Notify when a note is saved", default: false }),
});

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.example.notes",
	window: { width: 960, height: 640, titleBar: "hiddenInset", restore: true },
	commands: {
		"new-note": { label: "New Note", shortcut: "cmd+n", href: "/notes/new" },
		"copy-latest": { label: "Copy Latest Note", shortcut: "shift+cmd+c" },
	},
	menus: [menu("Notes", (item) => [item.command("new-note"), item.command("copy-latest")])],
	statusItem: {
		symbol: "note.text",
		items: (item) => [item.command("new-note"), item.separator(), item.role("quit")],
	},
	settings: settingset,
	urlSchemes: ["notes"],
}));
```

A command with `href` opens that path; any other reaches the server as a `command` event. Settings get a native Settings window (⌘,) and persist across launches.

### Talk to macOS

`@sdxc/desktop/macos/<module>` calls Swift from the server bundle or a page, one entry point per Swift module, and `@sdxc/desktop/macos` holds what they share: `on` for host events, `NativeError` and `defineNative`. Every function answers a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result), and outside the app every call fails with code `unavailable`, so the same code runs in a browser and in tests:

```typescript
import { on } from "@sdxc/desktop/macos";
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import * as dock from "@sdxc/desktop/macos/dock";
import * as notifications from "@sdxc/desktop/macos/notifications";
import * as settings from "@sdxc/desktop/macos/settings";
import { isSuccess } from "@sdxc/result";

import type { settingset } from "./app.config.js";

declare module "@sdxc/desktop/macos/settings" {
	interface SettingsTypes {
		catalog: typeof settingset;
	}
}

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

The browser entry is a plain Remix one. `run()` from `remix/component` hydrates islands and takes same-app links, forms, redirects, Back and Forward through the Navigation API, so the page updates in place:

```typescript
import { run } from "remix/component";

run({
	loadModule: (url, name) => import(url).then((module) => module[name]),
});
```

## API

### `@sdxc/desktop`

#### `serve(app: Fetcher): DesktopHandler`

Installs `app` as the pages' server and returns the handler the Swift host calls, which a test calls directly with a method, URL, headers and base64 body. The router sees each request with the page's own URL (`http://127.0.0.1:<port>/…`), headers and cookies, and its response goes back untouched, so WebKit follows redirects and stores cookies, those with an expiry across launches. It also replaces the realm's `Response` with a subclass whose headers keep `Set-Cookie`.

Bodies cross to the host as base64. It also replaces `fetch()` so requests to other origins go through URLSession, free of CORS (see [Pattern: Calling Outside APIs From Routes](#pattern-calling-outside-apis-from-routes)). See [Pattern: The Loopback Server](#pattern-the-loopback-server) for the port and who may reach it.

#### `upgradeWebSocket(request: Request, options?: UpgradeOptions): Result<WebSocketUpgrade, Error>`

Accepts a WebSocket a page opened on the route's URL, after the same middleware and cookies as any request. Return `upgrade.data.response` from the route and talk through `upgrade.data.socket`; `options.protocol` picks one of the subprotocols the page offered. Fails for a request no page socket opened, so the route can answer `426`.

#### `DesktopSocket`

The server's end of a page's socket, with the standard `send()`, `close()`, `readyState`, `url`, `protocol` and `open`, `message`, `close` and `error` events. Binary frames arrive as an `ArrayBuffer`, and frames sent before the page sees `open` are queued in order.

#### `createFileStorage(file?: string): KeyValueStorage`

A `KeyValueStorage` kept in one JSON file, by default `storage.json` in the app's Application Support folder, for the Bun runtime, which has no `localStorage`. Every write replaces the file atomically, readable by the user alone; outside the app, with no file given, the values last as long as the object.

#### `createMemoryStorage(): KeyValueStorage`

A `KeyValueStorage` that lasts as long as the object, standing in for `localStorage`, which the hidden view shares with the pages, in tests.

#### `HANDLER_GLOBAL`

The `globalThis` property, `"__sdxcDesktop"`, where `serve()` installs the handler the host calls.

#### Types

- `Fetcher`: anything with `fetch(request: Request): Promise<Response>`, such as a Remix router.
- `KeyValueStorage`: the `getItem`/`setItem`/`removeItem` part of Web Storage that `localStorage` fits.
- `DesktopHandler` and `BridgeResult`: the function Swift calls, with `cancel(stream)` and `socket(id, event)`, and the status, header pairs, base64 body and optional `stream` id it answers.
- `UpgradeOptions`, `WebSocketUpgrade`, `DesktopSocketEventMap`, `SocketData` and `SocketEvent`: `upgradeWebSocket()`'s options and answer, a socket's events, what `send()` takes, and what the host reports a page did with a socket.

### `@sdxc/desktop/config`

#### `defineApp(definition: AppDefinition | ((helpers: AppHelpers) => AppDefinition)): AppConfig`

Answers the plain config the build writes for Swift. The callback form receives `menu(label, items)`; every list of menu entries (`menus`, `dockMenu`, `contextMenus`, `statusItem.items`) is a callback handed the item builders, and `settings` takes the catalog `settings.define()` answers.

- Item builders: `item.command(id)`, `item.link(label, href, shortcut?)`, `item.role(role, label?)`, `item.separator()` and `item.submenu(label, items)`.
- Roles: `about`, `settings`, `hide`, `hideOthers`, `showAll`, `quit`, `undo`, `redo`, `cut`, `copy`, `paste`, `selectAll`, `minimize`, `zoom`, `close`, `toggleFullScreen`, `reload`, `back`, `forward`, `find`, `findNext`, `findPrevious`, `recent` (Open Recent), `mergeAllWindows`, `selectNextTab`, `selectPreviousTab`, `moveTabToNewWindow`, `toggleTabBar` and `showAllTabs`.

| Field            | What it declares                                                                                                                                                                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`           | The window title, the app menu and the `.app` name                                                                                                                                                                                                                                              |
| `identifier`     | The bundle identifier                                                                                                                                                                                                                                                                           |
| `version`        | The version Finder shows                                                                                                                                                                                                                                                                        |
| `icon`           | A square PNG of 1024px or more, relative to the config file                                                                                                                                                                                                                                     |
| `window`         | `width`, `height`, `minWidth`, `minHeight`, `titleBar` (`default`, `hiddenInset`, `hidden`), `vibrancy` (`sidebar`, `window`, `under-window`, `hud`), `tabbing`, `newTab`, `restore`, `navigation` (sidebar or toolbar tabs, path rules and sheets, driven by `@sdxc/desktop/macos/navigation`) |
| `server`         | `{ port?, nativeFetch?, asyncContext? }`: the loopback port to try first (1024 to 65535), `nativeFetch: false` to keep WebKit's CORS-bound `fetch()` in the server view, and `asyncContext: false` to skip the `await` rewrite that carries `AsyncLocalStorage` stores                          |
| `runtime`        | `"webkit"` (default) runs the router in the hidden WebKit view; `"bun"` runs it in a Bun executable inside the bundle, with Node and Bun APIs (see [Pattern: Running The Server In Bun](#pattern-running-the-server-in-bun))                                                                    |
| `commands`       | `{ label, shortcut?, href? }` by id                                                                                                                                                                                                                                                             |
| `menus`          | Menus between the app menu and the Window menu, in order                                                                                                                                                                                                                                        |
| `dockMenu`       | The Dock icon's menu                                                                                                                                                                                                                                                                            |
| `contextMenus`   | Right-click menus by name, shown on elements marked `data-mac-context-menu="<name>"`                                                                                                                                                                                                            |
| `statusItem`     | A menu bar item with a `title`, an SF Symbol `symbol`, or both, and its `items`                                                                                                                                                                                                                 |
| `settings`       | A `settings.define()` catalog: settings and sections in one pane, or tabs and page tabs                                                                                                                                                                                                         |
| `widgets`        | A `widgets.define()` catalog of `{ title, description, families, view? }`; `families` from `small`, `medium`, `large`; `view` styles the built-in layout or names a SwiftUI view from `widgets.view()`                                                                                          |
| `urlSchemes`     | Schemes the app opens, such as `"notes"` for `notes://…`                                                                                                                                                                                                                                        |
| `fileTypes`      | `{ name, extensions, role? }` the app opens from Finder and the Dock                                                                                                                                                                                                                            |
| `services`       | A `services.define()` catalog of Services menu entries: `{ label, sendTypes, returnTypes? }` from `text`, `url`, `files`                                                                                                                                                                        |
| `intents`        | An `intents.define()` catalog of Shortcuts and Siri actions: `{ title, description?, parameters?, opensApp?, phrases?, symbol? }`                                                                                                                                                               |
| `activities`     | `NSUserActivity` types `handoff.createActivity()` may use                                                                                                                                                                                                                                       |
| `updateFeed`     | The HTTPS JSON feed `updates.check()` reads                                                                                                                                                                                                                                                     |
| `copyright`      | The line Finder and the About panel show                                                                                                                                                                                                                                                        |
| `category`       | An App Store category such as `"public.app-category.productivity"`                                                                                                                                                                                                                              |
| `menuBarOnly`    | Runs the app with no Dock icon and no app menu                                                                                                                                                                                                                                                  |
| `permissions`    | A reason per protected resource: `camera`, `microphone`, `location`, `contacts`, `calendars`, `reminders`, `photos`, `bluetooth`, `speechRecognition`, `appleMusic`                                                                                                                             |
| `sandbox`        | Runs a direct build in the App Sandbox, as `build --app-store` always does                                                                                                                                                                                                                      |
| `capabilities`   | App ID services: `musickit` (`music`), `shazamkit` (`shazam`), `weatherkit` (`weather`); each needs `build --profile`                                                                                                                                                                           |
| `keychainGroups` | Keychain access groups the app shares items through, signed as `<team>.<name>`; needs a provisioning profile granting them                                                                                                                                                                      |
| `native`         | `{ sources }`: the app's own Swift files, relative to the config file, compiled into the host                                                                                                                                                                                                   |
| `localization`   | The languages the app ships, from `localize()`; every label above is then a message key                                                                                                                                                                                                         |

A resource left out of `permissions` stays unreachable: pages are refused it and its module fails with `undeclared`. The build links Core Location, Contacts, EventKit, Photos, Core Bluetooth and Speech only for the declared kinds (EventKit for `calendars` or `reminders`), and `permissions.query()` answers `denied` for an undeclared one; AVFoundation, for the camera and microphone, is always linked. A declared `camera` or `microphone` lets pages call `navigator.mediaDevices.getUserMedia()`.

A capability compiles its module only when declared. Without `--profile`, the build looks for an installed macOS profile (in Xcode's and `~/Library/MobileDevice`'s profile folders) that covers the identifier, lists the signing certificate, matches its kind (Developer ID, development listing this Mac, or Mac App Store for `--app-store`) and grants the capabilities, and prints the profile's name; finding none, a direct build warns and leaves the capabilities out, so their modules answer `undeclared`. An explicit `--profile` that names another App ID or lacks the WeatherKit entitlement, or an `--app-store` build with no fitting profile, fails before compiling. MusicKit and ShazamKit have no entitlement: enable them as App Services on the App ID, and Apple checks the App ID the embedded profile names. `musickit` also needs `permissions.appleMusic`, which the first `music` call asks for and `permissions.request("appleMusic")` asks for ahead of time, and `shazam.recognize` (from the microphone) and `shazam.listen` need `permissions.microphone`.

#### `localize(source, messages, options?): Localization`

Declares the languages the app ships, `source` first, for `defineApp({ localization })`. Write each label as `labels.t("commands.new-note")`, typed by the source messages; a message may read the app's name as `{$app}`. The build resolves every label in every language, writes `<lang>.lproj/app.json` with the `InfoPlist.strings`, `ServicesMenu.strings`, `Localizable.strings` and `AppShortcuts.strings` tables macOS reads, and fails on a label that is no key, a key a language lacks, or a message needing other values. The host's own menus and alerts come translated for `en` and `es`; pass `options.host` for any other language.

```ts
const labels = localize("en", { en, es });
export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	localization: labels,
	commands: { "new-note": { label: labels.t("commands.new-note") } },
});
```

#### Types

`AppConfig`, `AppDefinition`, `AppHelpers`, `Capability`, `NativeSpec`, `CommandSpec`, `MenuSpec`, `MenuItemSpec`, `MenuRole`, `MenuItems`, `MenuItemBuilders`, `StatusItemSpec`, `StatusItemDefinition`, `SettingSpec`, `SettingsSpec`, `SettingsTabSpec`, `SettingsSectionSpec`, `SettingsPageSpec`, `WidgetSpec`, `WidgetFamily`, `WidgetData`, `FileTypeSpec`, `ServiceSpec`, `ServiceDataType`, `IntentSpec`, `IntentParameterSpec`, `IntentParameterType`, `WindowSpec`, `TitleBarStyle`, `Vibrancy`, `WindowTabbing`, `PermissionsSpec`, `Localization`, `LocalizationSpec`, `MessageTree`, `MessageKey`, `HostStrings`, `HostText` and `Shortcut` (modifiers in ⌃⌥⇧⌘ order, then the key, such as `"shift+cmd+s"`; `parseShortcut` reads other orders and aliases) describe each field above.

### `@sdxc/desktop/macos`

#### `call<Value>(module: string, method: string, args?: object, options?: CallOptions): Promise<Result<Value, NativeError>>`

Sends one method to Swift and answers its value. Every module function is a typed wrapper over it. `options.signal` cancels the call (see [Cancelling A Call](#cancelling-a-call)), and `options.ongoing` keeps that signal listening after Swift answers, for work that goes on as a stream of events.

#### `defineNative<Methods>(name: string): NativeFunctions<Methods>`

Typed functions for the app's own Swift module `name` (see [Pattern: Your Own Swift Module](#pattern-your-own-swift-module)): one per method of `Methods`, each taking at most one argument object and answering `Promise<Result<Value, NativeError>>`. A `signal` in that object cancels the call and stays out of what Swift receives.

#### `NativeError`

Why Swift refused a call. `code` is stable and typed as `NativeErrorCode`, and `message` is for people. Every module answers from one shared set, plus a code of its own only where none fits:

| Code                               | Means                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------- |
| `unavailable`                      | Outside the app, or the feature is switched off on this Mac               |
| `unsupported`                      | This macOS or Mac cannot do it                                            |
| `undeclared`                       | The config does not declare the permission or capability it needs         |
| `denied`                           | The user or the system refused it                                         |
| `invalid`                          | An argument is malformed or out of range                                  |
| `not-found`                        | What it names does not exist, or no longer does                           |
| `busy`                             | Something else holds what it needs; try again later                       |
| `timeout`                          | It ran out of time                                                        |
| `aborted`                          | The caller's `AbortSignal` stopped it                                     |
| `cancelled`                        | The person dismissed a prompt, sheet or panel                             |
| `failed`                           | Anything else went wrong                                                  |
| `unknown-module`, `unknown-method` | The host has no such module or method, such as an app module not built in |
| `bridge`                           | The call never reached Swift or its answer was unreadable                 |

#### `on(type, listener, options?): () => void`

Calls `listener` with each event of `type` and returns a function that stops it. `options.signal` stops it when aborted, and `options.once` after the first event. `DesktopEvents` types every detail:

| Event             | When                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `command`         | A command ran; `source` is `menu`, `dock`, `status-item`, `shortcut`, `context-menu`, `tab-bar` or `settings`                         |
| `hotkey`          | A hotkey the `hotkeys` runner bound was pressed, in any app                                                                           |
| `setting`         | A setting changed, with its `key` and `value`, typed by key from `SettingsTypes`                                                      |
| `open-url`        | The app was asked to open one of its URL schemes                                                                                      |
| `open-file`       | A file was opened from Finder, Open Recent or the Dock icon, one event per file                                                       |
| `drop`            | Files were dropped on an element marked `data-mac-drop`                                                                               |
| `continue`        | Handoff, search or Spotlight continued an activity or item                                                                            |
| `notification`    | A notification was clicked, one of its actions chosen, or it was dismissed; a `notifications` runner answers it                       |
| `service`         | Another app ran one of the declared services; a `services` runner answers it                                                          |
| `intent`          | Shortcuts, Siri or Spotlight ran one of the declared intents; an `intents` runner answers it                                          |
| `crash`           | A saved crash report, a page or server process that ended, or an uncaught script error                                                |
| `appearance`      | The system switched between light and dark                                                                                            |
| `activity`        | The app became active or went to the background                                                                                       |
| `power`           | Sleep, wake, lock, unlock, battery, AC, UPS, a thermal state change, or Low Power Mode turning on or off                              |
| `window`          | A window focused, blurred, closed, resized, moved, minimized, restored or went full screen                                            |
| `navigation`      | A tab was selected, a tab or sheet visited a path, or a background tab was unloaded                                                   |
| `screen`          | A display was connected, removed or changed                                                                                           |
| `download`        | A download a page started finished or failed                                                                                          |
| `update`          | `updates.install()` progress                                                                                                          |
| `contacts:change` | The user's contacts changed; read them again                                                                                          |
| `media-command`   | A Now Playing control or media key enabled with `nowPlaying.enableCommands`; `seek` carries `position`                                |
| `speech`          | A reading's start, each word, a pause or resume, and its end or abort                                                                 |
| `audio`           | A recording's level while `levels` is on, when it pauses or resumes, and its end (`finished`, `aborted` or `failed` with its `error`) |
| `files`           | A batch of changes for a running `watch()`, which yields them for you                                                                 |
| `location`        | A position or failure for a `location.watch()` iterable, which reads these for you                                                    |
| `shazam`          | A song for a `shazam.listen()` iterable, which reads these for you                                                                    |
| `ai`              | A piece of a streamed answer, then its end; `ai.stream()` reads these for you                                                         |
| `process-output`  | A chunk of a subprocess's output, then its exit; the subprocess yields them for you                                                   |
| `speech-heard`    | What a `speech.listen()` iterable heard so far, which it reads for you                                                                |
| `net-connection`  | A client of a `net.listen()` server, which yields it as a socket for you                                                              |
| `net-data`        | Bytes for a `net` socket, which yields them for you                                                                                   |
| `net-message`     | A datagram for a `net.bind()` port, which yields it for you                                                                           |
| `net-close`       | A `net` socket, server or port closed, with the failure's code when it failed; the `net` objects read it for you                      |

#### Modules

Each module is its own entry point, `@sdxc/desktop/macos/<module>`, imported as a namespace (`import * as keychain from "@sdxc/desktop/macos/keychain"`). Two-word modules are kebab-case paths: `now-playing` and `quick-look`. Their JSDoc carries the options and the failure codes of every function.

| Module          | Functions                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ai`            | `available`, `generate`, `generateObject` (JSON Schema output), `stream` (a `ReadableStream`), each taking `{ signal }`, and `createSession` (a session with `generate`, `generateObject`, `stream` and `prewarm` that lasts until its `signal` aborts): Apple's on-device model, macOS 26                                                                                                                                                                   |
| `app`           | `info`, `paths` (home, data, caches, documents, downloads, desktop, temporary, resources), `quit`, `relaunch`, `hide`, `focus`, `haptic`, `appearance`, `setAppearance`, `loginItem`, `setLoginItem`, `addRecentDocument`, `recentDocuments`, `clearRecentDocuments`                                                                                                                                                                                         |
| `audio`         | `record` (with `maxDuration`, `overwrite` and `signal`; answers a recording whose `pause()`, `resume()` and `stop()` control it), `recordings`: microphone recordings to M4A or WAV, needing `permissions.microphone`                                                                                                                                                                                                                                        |
| `auth`          | `sensor`, `verify` (with `password`, `maxAge`, `scope` and `signal`), `verifiedAt`, `forget`, `hasChanged`, and the `guard()` middleware: Touch ID or the account password                                                                                                                                                                                                                                                                                   |
| `bluetooth`     | `state`, `scan`: the radio's state and a timed scan for Bluetooth LE devices                                                                                                                                                                                                                                                                                                                                                                                 |
| `calendar`      | `list` calendars and reminders lists, then open one: `events(id)` to `list`, `add`, `update` and `remove` events, `reminders(id)` to `list`, `add`, `update`, `complete` and `remove` reminders; no id opens the default, dates come back as `Date`s, and a wrong id fails with `not-found`                                                                                                                                                                  |
| `clipboard`     | `readText`, `readHTML`, `readImage` (base64 PNG), `readFiles`, `formats`, `write({ text, html, image, files })`, `writeText`, `clear`, `changeCount`                                                                                                                                                                                                                                                                                                         |
| `contacts`      | `list` a page at a time or by `ids`, `search` by name, email or phone, `get` by id, `select` from the system picker; `fields` reads only what you name; the `contacts:change` event                                                                                                                                                                                                                                                                          |
| `crashes`       | `setMetadata` (a JSON merge patch every later report and `crash` event carries), the `trackRoute()` middleware, `reports`, `clear`: crash reports saved from earlier runs, with frames and images to symbolicate against a dSYM                                                                                                                                                                                                                              |
| `dialogs`       | `open` (files, folders or either, one or `multiple`), `save`, `alert` (any buttons, answering the label pressed), `confirm` (`true` for the confirm button), each closed by its `signal`                                                                                                                                                                                                                                                                     |
| `dock`          | `setBadge`, `badge`, `bounce`, `cancelBounce`, `setProgress`, `setIcon`                                                                                                                                                                                                                                                                                                                                                                                      |
| `env`           | `get`, `all`: the environment variables the app was launched with, read-only                                                                                                                                                                                                                                                                                                                                                                                 |
| `files`         | `file(path)` (a Bun-style handle: `name`, `type`, `text`, `json`, `bytes`, `stream`, `slice`, `exists`, `stat`, `write`, `writer`, `delete`, `watch`), `dir(path)` (`exists`, `create`, `delete`, `list`, `glob`, `file`, `dir`, `watch`), `write(destination, data)` (text, bytes, a `Blob`, a `Response` or another file; creates parent folders), `cp`, `rename`, `bookmark`, `resolveBookmark` (bookmark data as `Uint8Array`); paths may start with `~` |
| `handoff`       | `createActivity` (`set`, `clear`): the Handoff and Spotlight activity of a window, ended by `clear` or the `signal` given to `set`                                                                                                                                                                                                                                                                                                                           |
| `hotkeys`       | `define`, `createHotkey`, `createHotkeys` (map, listen, invoke), `bind`, `unbind`, `binding`, `parse`: system-wide hotkeys as a catalog with handlers and middleware; `bind` fails with `taken` when another app or hotkey holds the combination                                                                                                                                                                                                             |
| `intents`       | `define`, `createIntent`, `createIntents` (`map`, `listen`, `invoke`): Shortcuts and Siri actions as a catalog with handlers and middleware                                                                                                                                                                                                                                                                                                                  |
| `keychain`      | `createStorage({ service?, label?, schema?, auth?, sync?, group? })`: an async `localStorage` of generic passwords with `get`, `set`, `has`, `delete`, `keys` and `clear`; a Standard Schema per key makes values typed JSON, `auth: { reason, maxAge? }` puts Touch ID or the password in front of every `get`, and `sync` / `group` (a `keychainGroups` short name; provisioned signature only) keep items in iCloud Keychain or a shared access group     |
| `language`      | `detect`, `tokenize`, `entities`, `sentiment`, `embedding`, `similarity`, `translate` (macOS 26, installed languages), `translationStatus`, `availableLanguages`                                                                                                                                                                                                                                                                                             |
| `location`      | `current({ accuracy, timeout, maximumAge, signal })`, where `timeout: 0` answers only a held fix within `maximumAge`; `watch({ accuracy, distance, signal })`                                                                                                                                                                                                                                                                                                |
| `maps`          | `search`, `complete`, `resolve`, `geocode`, `reverseGeocode`, `directions`, `eta`, `snapshot` (base64 PNG with markers), `attach` (a live map over a page element, with `map:select` and `map:region` events), `open`                                                                                                                                                                                                                                        |
| `menu`          | `setCommandEnabled`, `setCommandChecked`, `setCommandLabel`, `setStatusTitle`, `setStatusSymbol`, `setStatusVisible`, `popup`                                                                                                                                                                                                                                                                                                                                |
| `ml`            | `load` answers a model with `inputs`, `outputs`, `metadata`, `classifier`, `predict` and `close` (multi-array outputs as `{ shape, data: Float32Array }`): a Core ML model compiled once per launch, relative paths inside the `--public` folder                                                                                                                                                                                                             |
| `music`         | `search`, `library`, `get`, `tracks`, `subscription`: the Apple Music catalog and the user's library, every item a `{ kind, id, source }` ref; `player` (`play` replaces the queue with songs, albums or playlists, `resume`, `pause`, `stop`, `seek`, `next`, `previous`, `set`, `state`, `watch`, and `queue` with `entries`, `add`, `remove`, `skipTo`, `clear`): the app's own player. The first call asks for `appleMusic`; failures are `MusicError`s  |
| `navigation`    | `tab`, `tabs`, `select`, `visit`, `back`, `forward`, `sheet` (answers the value its page passes to `dismiss`), `dismiss`, `setBadge`, `on`: the window's native sections and sheets from `window.navigation`                                                                                                                                                                                                                                                 |
| `net`           | `connect` (TCP, optional TLS) answers a socket read with `for await`, with `write`, `end` and `close`; `listen` a server that yields each client as a socket; `bind` a UDP port that yields each datagram and replies with its own `send`; `send` one datagram. `encoding: "bytes"` yields `Uint8Array`, and a `signal` aborts a pending call with `aborted` and closes what it opened; servers accept on `127.0.0.1` unless given a `host`                  |
| `notifications` | `define`, `createNotification`, `createNotifications` (`map`, `listen`, `show`, `invoke`): kinds of notification with buttons, replies and handlers; `show`, `get` (a handle that can `update` or `dismiss`), `dismiss`, `list`                                                                                                                                                                                                                              |
| `now-playing`   | `set`, `clear`, `enableCommands`: the app in Control Center's Now Playing and on the media keys                                                                                                                                                                                                                                                                                                                                                              |
| `os`            | `info`: macOS version, architecture, host name, processors, memory, uptime, locale, time zone, home and temporary folders, user, and whether the app is sandboxed                                                                                                                                                                                                                                                                                            |
| `pdf`           | `info`, `text`, `render` (base64 PNG), `merge`                                                                                                                                                                                                                                                                                                                                                                                                               |
| `permissions`   | `query`, `request`, `watch`, `openSettings`, `define` (a feature's required and optional kinds, read and asked for together), for the declared kinds plus `notifications`, `screenRecording`, `accessibility` and `fullDiskAccess`                                                                                                                                                                                                                           |
| `power`         | `keepAwake` (while a callback runs or until a `signal` aborts), `state` (power source, battery, thermal state, Low Power Mode, idle time, screen lock)                                                                                                                                                                                                                                                                                                       |
| `process`       | `run`, `spawn`, `which`: executables with arguments as an array, never through a shell; `spawn` answers a subprocess streaming `stdout` and `stderr`; `{ signal }` stops either; a sandboxed app runs only executables inside its bundle                                                                                                                                                                                                                     |
| `quick-look`    | `preview`, `close`: files in the Quick Look panel                                                                                                                                                                                                                                                                                                                                                                                                            |
| `screen`        | `displays`, `cursor`, `displayAt`, `capture` (PNG bytes of a display or part of it; needs Screen Recording)                                                                                                                                                                                                                                                                                                                                                  |
| `services`      | `define`, `createService`, `createServices` (`map`, `listen`, `invoke`): Services menu entries as a catalog with handlers and middleware                                                                                                                                                                                                                                                                                                                     |
| `settings`      | `define` with `toggle`, `text`, `select`, `number`, `section`, `tab` and `page`; `get`, `set`, `all`, `reset`, `open(tab?)`; `middleware()` for `ctx.settings`; `view()` for a page drawn natively                                                                                                                                                                                                                                                           |
| `shazam`        | `recognize` (the microphone, a `file` or `audio` bytes), `listen` (an async iterable of songs until its signal aborts), `addToLibrary`: songs from the Shazam catalog; both recognizers take a `signal`                                                                                                                                                                                                                                                      |
| `shell`         | `openExternal` and `openPath` (with `app` and `background`; apps and scripts only with `allowApps`), `appFor`, `showInFinder`, `trash`, `share`                                                                                                                                                                                                                                                                                                              |
| `sound`         | `play` (with `volume` and `signal`), `beep`, `names`: the alert sound, and system and bundled sounds by name                                                                                                                                                                                                                                                                                                                                                 |
| `speech`        | `say` and `transcribe` (each with `signal`), `pause`, `resume`, `speaking`, `voices` (with the `default` one), `listen` for dictation from the microphone, and `speech` events with each word read (`transcribe` and `listen` need `permissions.speechRecognition`, `listen` also `permissions.microphone`)                                                                                                                                                  |
| `spotlight`     | `createIndex` (`set`, `delete`, `replace`, `clear` per domain, with `expiresIn`) and `clear`: the app's records in Spotlight search                                                                                                                                                                                                                                                                                                                          |
| `sqlite`        | `open(name)` binds `query`, `exec`, `batch` (one transaction), `begin`, `transaction`, `path`, `close` and `remove` to one database; `transaction(callback, { timeout, signal })` hands the callback `(tx, signal)`, commits a success and rolls back a failure, a throw or an abort; one-off `query`, `exec`, `batch`, `path`, `close`, `remove` and `list`; integers past 2^53 as `bigint`                                                                 |
| `ui`            | `vstack`, `hstack`, `zstack`, `text`, `image`, `spacer`, `divider`, `gauge`, `date` for the view trees a widget or a native Settings page shows, and `form`, `field`, `toggle`, `picker`, `button`, `setting` for a Settings page's inputs, as plain JSON nodes                                                                                                                                                                                              |
| `updates`       | `check`, `install`: a signed update from `updateFeed`                                                                                                                                                                                                                                                                                                                                                                                                        |
| `vision`        | `detectText`, `detectBarcodes`, `detectFaces`, `classify`, `analyze` (several of them on one read of the image), `liftSubject` (the subject's PNG bytes and where it sits, or `null`): images as a `Uint8Array` or a file path, every call with a `signal`                                                                                                                                                                                                   |
| `weather`       | `current` (with alerts), `forecast` (`by` day, hour or minute over an `in` duration), `attribution`: WeatherKit in metric or imperial units (the Mac's by default), each with a `signal` and the attribution Apple requires                                                                                                                                                                                                                                  |
| `widgets`       | `define`, `view`, `set`, `get`, `delete`, `placed`: a catalog of widgets, what each shows, and the sizes placed                                                                                                                                                                                                                                                                                                                                              |
| `windows`       | `open`, `get` and `current` answer an `AppWindow` (string `id`; `list` answers every one) with `info`, `navigate`, `reload`, `focus`, `close`, `setTitle`, `bounds`, `setBounds`, `center`, `setMinimized`, `setFullScreen`, `setAlwaysOnTop`, `setEdited`, `setFile`, `tabs`, `mergeAllWindows`, `find`, `print`, `printToPDF` and `on`                                                                                                                     |

#### Cancelling A Call

Every call that can take a while or wait on the person takes `{ signal }`: a dialog, a Touch ID check, a recording, a transcription, a location fix, a model's answer, a socket. Aborting the signal fails the call with `aborted` at once and stops the work in Swift, and an already aborted signal fails without reaching Swift. A call that answers a stream (an async iterable or a `ReadableStream`) ends that stream when the signal aborts, and a call that holds something (`power.keepAwake`, a handoff activity, a SQLite transaction) lets go of it. `cancelled` stays for the person dismissing a prompt, so a route can tell the two apart. Pass the request's signal from a route so work stops when the page goes away:

```typescript
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import { isFailure } from "@sdxc/result";

router.post(routes.import, async ({ request }) => {
	let picked = await dialogs.open({ types: ["md"], signal: request.signal });
	if (isFailure(picked) || picked.data === null) return new Response(null, { status: 204 });
	return importFile(picked.data);
});
```

The signal works on every macOS the app runs on, 14.0 included.

#### Types

`DesktopEvents`, `DesktopEventType` and `DesktopListener` type `on()`, `NativeMessage` is what `call()` sends, and `NativeFunctions` is what `defineNative` answers. `CallOptions`, `NativeErrorCode` and `DesktopListenerOptions` type `call()`, `NativeError.code` and `on()`'s options, and `SFSymbol` names every SF Symbol the config and modules accept. Each module exports the types of its own options and answers, such as `windows.OpenOptions` or `notifications.ShowOptions`.

### `@sdxc/desktop/data-table`

#### `createSqliteDatabaseAdapter(name: string, options?: SqliteAdapterOptions): DatabaseDriver`

A `remix/data-table` driver for the database `name`, kept at `~/Library/Application Support/<identifier>/Databases/<name>.sqlite`. Statements run off the main thread, one at a time. `db.transaction()` is atomic: its statements commit together or roll back together, nested scopes use savepoints, migrations run one transaction each, and other callers wait until the scope ends. `transactionTimeout` (default 15000ms) rolls back a scope that sits that long without a statement, and a server reload rolls back every open one. `db.wipe()` deletes the database file, and `db.close()` closes its connection.

### `@sdxc/desktop/test`

#### `stubNative(stubs?: NativeStubs): NativeStub`

Answers native calls in a test from `stubs`, keyed `"<module>.<method>"`, each a `{ value }`, an `{ error: { code, message? } }`, or a function of the call's arguments. A call with no stub fails with `unknown-method`. The answer records `calls` and has `restore()`.

#### `sendEvent(type: DesktopEventType, detail: unknown): void`

Delivers an event to `on()` listeners the way the host does.

#### `localizeConfig(config: AppConfig): Result<LocalizedBuild | null, Error>`

Resolves a localized config's labels in every language the way the build does, so a test fails on a missing translation.

#### Types

`NativeStubs`, `NativeStub`, `StubAnswer`, `LocalizedBuild` and `LocaleBuild`.

### `@sdxc/desktop/test/sqlite`

#### `sqliteStubs(): NativeStubs`

Stubs for the `sqlite` module over fresh in-memory `node:sqlite` databases, one per name, so queries, migrations and transaction rollbacks run for real, blobs and big integers round-trip, and `remove` and `list` answer from those databases: `stubNative({ ...sqliteStubs() })`.

### `node:async_hooks` in the server bundle

What `node:async_hooks` and `async_hooks` resolve to in the server bundle: `AsyncLocalStorage` with `run(store, fn, ...args)`, `getStore()`, `enterWith(store)`, `exit(fn, ...args)`, `disable()`, the `defaultValue` and `name` options, and the static `bind(fn)` and `snapshot()`; `AsyncResource` with `runInAsyncScope()`, `bind()`, static `bind()`, `asyncId()` and `emitDestroy()`; and `executionAsyncId()`, `triggerAsyncId()`, `executionAsyncResource()` and a `createHook()` whose callbacks never run. See [Pattern: Request Context With AsyncLocalStorage](#pattern-request-context-with-asynclocalstorage).

## Command line

```sh
bunx @sdxc/desktop --help
```

Every command exits 0 when done, 1 when a tool it runs fails, and 2 for a usage error or an input it cannot read.

### `build <server>`

Writes and signs `<out>/<name>.app` from the module that calls `serve()`. With a config, it fills `Info.plist` from it (URL schemes, file types, activities, icon, copyright, category, `menuBarOnly`, permission usage strings), builds the widgets into `Contents/PlugIns`, and generates the App Intents. A real identity signs with a secure timestamp and the hardened runtime, which notarization requires.

| Flag                      | Use                                                                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `--config <file>`         | A module whose default export is `defineApp({ … })`; the flags below override it                                                                                   |
| `--name <name>`           | The app's name. Required without `--config`                                                                                                                        |
| `--identifier <id>`       | The bundle identifier. Defaults to the config's, else `dev.sdxc.desktop.<name>`                                                                                    |
| `--app-version <version>` | The version Finder shows. Defaults to the config's, else `0.0.1`                                                                                                   |
| `--client <file>`         | A browser entry bundled into `/assets/` with its chunks; repeatable                                                                                                |
| `--stylesheet <file>`     | A stylesheet bundled into `/assets/` with its imports; repeatable                                                                                                  |
| `--public <dir>`          | A folder copied into `/assets/` as it is                                                                                                                           |
| `--icon <file>`           | A square PNG of 1024px or more. Overrides the config's `icon`                                                                                                      |
| `--universal`             | Compile the host for Apple silicon and Intel Macs                                                                                                                  |
| `--sign <identity>`       | The codesign identity, or `-` for ad hoc. Defaults to the keychain's Apple Development certificate, else Developer ID, else ad hoc                                 |
| `--out <dir>`             | Where the `.app` goes. Defaults to `dist`                                                                                                                          |
| `--app-store`             | Sandbox the app, embed `--profile`, and sign with the keychain's Apple Distribution certificate unless `--sign` names one                                          |
| `--profile <file>`        | A provisioning profile to embed: the Mac App Store one `--app-store` requires, or a Developer ID or development one for the config's `capabilities`. Also on `dev` |
| `--json`                  | Print `{ app, executable, name, identifier, version }`                                                                                                             |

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

## Pattern: Touch ID In Front Of A Page

`auth.guard()` from `@sdxc/desktop/macos/auth` is middleware that runs `verify()` before every request it guards, so navigating to the page shows the Touch ID prompt and a request that does not pass never reaches its handler. The request's signal closes the prompt when the user navigates away, and `maxAge` lets the page's own follow-up requests reuse the check:

```typescript
import * as auth from "@sdxc/desktop/macos/auth";

router.map(
	routes.vault,
	lazy(
		() => import("~/app/http/controllers/vault"),
		[
			auth.guard({
				reason: "show your private note",
				scope: "vault",
				password: true,
				maxAge: 5 * 60_000,
			}),
		],
	),
);
```

The host keeps each pass under its `scope` (the reason when none is given) for the whole app, so every window and the server share it, and only a check with the same scope reuses it. A pass that allowed the password satisfies only checks that allow it too. A failed check answers 401 unless `onFailure(context, error)` returns another response, such as a redirect home with a notice; the error's code is `cancelled` (the user dismissed the prompt), `locked` (the sensor is locked and the password is not allowed), `unavailable` or `failed`. A request that goes away mid-check skips `onFailure`, and `verify` itself fails with `aborted` when its `signal` fires.

`verifiedAt(scope)` answers when a scope last passed as a `Date`, and `forget()` drops every pass, for a Lock menu item, or one scope's with `forget(scope)`. `hasChanged()` answers whether the enrolled fingers or face changed since the last pass; a change also makes every check prompt again. `sensor()` answers `"touchID"`, `"opticID"` or `null`, for a button's label.

## Pattern: A Settings Window With Tabs

Put the catalog in its own module, pass it to `defineApp({ settings })`, and declare it once for the types. With tabs, keys are `tab.key`; a section only adds a header. A page shows one of the app's routes, as a tab or as a row:

```typescript
import * as settings from "@sdxc/desktop/macos/settings";

export default settings.define({
	general: settings.tab(
		{ label: "General", symbol: "gearshape" },
		{
			badge: settings.toggle({ label: "Show the count", default: true }),
			appearance: settings.section("Appearance", {
				theme: settings.select({
					label: "Theme",
					default: "system",
					options: [
						{ value: "system", label: "System" },
						{ value: "dark", label: "Dark" },
					],
				}),
			}),
		},
	),
	account: settings.page({
		label: "Account",
		symbol: "person.crop.circle",
		href: "/settings/account",
	}),
});
```

`settings.middleware(settingset)` publishes the values as `ctx.settings` (`ctx.settings.general.theme`), with the defaults outside the app. A page route answering HTML shows in a web view; one answering `settings.view(tree)` draws natively, and its `ui.form` posts back to the router:

```typescript
import * as ui from "@sdxc/desktop/macos/ui";

router.get(routes.settingsAccount, () =>
	settings.view(
		ui.form("/settings/account", [
			ui.field("name", { label: "Name", value: user.name }),
			ui.setting("general.badge"),
			ui.button("Save", { prominent: true }),
			ui.button("Sign out", { command: "sign-out", role: "destructive" }),
		]),
	),
);
```

`ui.setting(key)` draws a declared setting's own control; a button with `command` sends a `command` event with `source: "settings"`.

## Pattern: Context Menus On Records

Mark an element with the menu's name and the record it stands for; a command chosen from that menu reaches the server with the nearest `data-mac-context` value.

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
<li data-mac-context-menu="note" data-mac-context={String(note.id)}>
	{note.body}
</li>
```

```typescript
import { on } from "@sdxc/desktop/macos";
import * as clipboard from "@sdxc/desktop/macos/clipboard";

on("command", async ({ command, source, context }) => {
	if (source !== "context-menu" || context === undefined) return;
	if (command === "copy-note") await clipboard.writeText(await noteBody(context));
	if (command === "delete-note") await deleteNote(context);
});
```

`menu.popup("note", { x, y })` opens the same menu from code and answers the chosen command instead of sending an event.

## Pattern: A Window With A Hidden Title Bar

`hiddenInset` keeps the traffic lights over the page, and `vibrancy` shows through wherever the page's background is transparent. Mark what moves the window with `data-mac-drag` (or the inherited `--mac-app-region: drag`); links, buttons, fields and `data-mac-no-drag` stay clickable.

```tsx
<header data-mac-drag>
	<h1>Notes</h1>
	<button type="button" data-mac-no-drag>
		New
	</button>
</header>
```

```typescript
import * as windows from "@sdxc/desktop/macos/windows";
import { isSuccess } from "@sdxc/result";

let opened = await windows.open("/notes/42", {
	titleBar: "hidden",
	vibrancy: "sidebar",
	tab: true,
});
if (isSuccess(opened)) {
	let win = opened.data;
	await win.setEdited(true);
	win.on("close", () => drafts.discard(42), { once: true });
	session.set("note-window", win.id); // later: windows.get(id)
}
```

`open` answers an `AppWindow`; its `id` is an opaque string that `windows.get(id)` turns back into a handle, and every call on a closed window's handle fails with `not-found`. `tab: true` opens beside the calling window as a tab and `tab: win` beside that window; `window.tabbing` in the config decides whether new windows tab on their own, and `window.newTab` what the tab bar's "+" opens. `activate: false` opens a window without bringing the app forward.

## Pattern: Dropping Files On A List

Files dropped from Finder on an element marked `data-mac-drop` reach the server with their real paths. The element carries `data-mac-drop-over` while files hover it, and unmarked elements keep WebKit's own drop.

```tsx
<ul data-mac-drop="notes">…</ul>
```

```typescript
import { on } from "@sdxc/desktop/macos";
import * as files from "@sdxc/desktop/macos/files";
import { isSuccess } from "@sdxc/result";

on("drop", async ({ paths, target }) => {
	if (target !== "notes") return;
	for (let path of paths) {
		let text = await files.file(path).text();
		if (isSuccess(text)) await createNote(text.data);
	}
});
```

## Pattern: Streaming Responses And WebSockets

A body still being written reaches the page as it is written, chunked, so `EventSource`, streamed `fetch()` bodies and streamed HTML arrive incrementally; when the page stops reading, the stream is cancelled. A page opens a WebSocket on a relative URL, and the matching route accepts it:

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

serve(router);
```

```typescript
let socket = new WebSocket("/echo");
socket.addEventListener("open", () => socket.send("ping"));
```

A route that answers anything else refuses the upgrade with its status, and the page sees `error` and a `close` with code `1006`. A page's sockets close when it leaves the page.

## Pattern: Calling Outside APIs From Routes

The router runs in a hidden WebKit view, so a browser's `fetch()` would hold its requests to other origins to CORS. `serve()` replaces `fetch()` there: an `http(s)` URL on another origin goes through the host's URLSession, while relative URLs, the loopback origin, `data:` and `blob:` stay with WebKit. Route code calls `fetch()` as on any server:

```ts
let response = await fetch("https://api.github.com/user", {
	headers: { Authorization: `Bearer ${token}`, "User-Agent": "Notes" },
	signal: AbortSignal.timeout(10_000),
});
let cookies = response.headers.getSetCookie();
```

- Headers go out as given, `Cookie`, `Origin`, `Host` and `User-Agent` included; only the connection's own (`Connection`, `Content-Length`, `Transfer-Encoding`…) are dropped.
- Responses set cookies in a jar of the app's own, apart from the pages' WebKit cookies and saved across launches. A request with its own `Cookie` header sends exactly that; `credentials: "omit"` skips the jar.
- `redirect: "follow"` (the default) sets `redirected` and `url`; `"manual"` answers the `3xx` itself; `"error"` rejects. `AbortSignal.timeout()` sets a time limit.
- The body streams: Swift pushes each chunk once the code reading it caught up, and pauses the download meanwhile, so a large file never piles up in the view. An aborted signal cancels the URLSession task.
- Failures reject with a `TypeError`, as `fetch()` does, whose `cause` is a `NativeError` with code `redirect`, `timeout`, `offline`, `tls` or `failed`, before or after the head.

Page code keeps the browser's CORS; it reaches a server without CORS headers through one of the app's routes. `defineApp({ server: { nativeFetch: false } })` leaves the server view's `fetch()` as WebKit's. Requests use the system proxy and TLS settings, and App Transport Security still refuses plain `http://` except to local hosts. URLSession holds back a `text/plain` body sent without `X-Content-Type-Options: nosniff` until 512 bytes arrive, to sniff its type; other types stream from the first byte.

## Pattern: The Loopback Server

Every page loads from `http://127.0.0.1:<port>/`, a server the Swift host runs, so WebKit treats the app as a real origin: it follows redirects, stores cookies (those with an expiry across launches), and fires the Navigation API events Remix's client navigation needs. Nothing about it is a route or a setting the app writes; this is what an app can count on:

- **The port is stable.** It is derived from the bundle identifier, in the range 49152–65535, so cookies and page storage, both keyed by origin, survive a relaunch. `server: { port }` in the config names one to try first. When the port is taken, the app falls back to another one for that launch, and the pages start on a fresh origin without the earlier cookies and storage.
- **Only the app's windows can use it.** The host opens each window through `/__desktop/session`, which trades a one-time token for an `HttpOnly`, `SameSite=Strict` cookie holding a secret made at launch. A request without that cookie, with a `Host` other than `127.0.0.1:<port>`, or changing state from another site's `Origin` gets `403`, so other processes and websites in the user's browser reach nothing. The router never sees that cookie.
- **The server shares the pages' origin.** The hidden view runs on the same `http://127.0.0.1:<port>`, loading its bundle from `/__desktop/server/`, a path the host answers from the app bundle and never hands to the router. Its `localStorage` and IndexedDB are the pages' own, so a value a page writes is there when the router renders the next request, and `storage` events reach both sides. The bundle's `fetch("/path")` reaches its own router through the loopback server; a request to another origin goes through URLSession instead.
- **Links leave the app by origin.** A link to the app's origin stays in the window; any other `http:`, `https:`, `mailto:` or custom-scheme link opens in the app macOS assigns to it.

## Pattern: Notifications With Actions And Replies

Declare each kind of notification once with its data and buttons, give it a handler, and listen with a runner. The runner registers the buttons and answers every click, action and reply through the kind's handler:

```typescript
import * as notifications from "@sdxc/desktop/macos/notifications";
import * as s from "remix/data-schema";

export const notificationset = notifications.define({
	saved: {
		data: s.object({ note: s.number() }),
		actions: {
			snooze: { title: "Remind Me in 10 Minutes", background: true },
			append: { title: "Add a Line", background: true, reply: { placeholder: "More…" } },
		},
		dismiss: true,
	},
});

let saved = notifications.createNotification(
	notificationset.saved,
	async ({ type, action, data, reply }) => {
		if (type === "click") return openNote(data.note);
		if (action === "append" && reply) await appendLine(data.note, reply);
	},
);

export const notificationRunner = notifications
	.createNotifications(notificationset)
	.map(notificationset.saved, saved);

await notificationRunner.listen({ signal });

let shown = await notificationRunner.show(notificationset.saved, {
	title: "Note saved",
	data: { note: 42 },
});
if (isSuccess(shown)) await shown.data.update({ subtitle: "Synced" });
```

A click on the notification is `type: "click"`, and clearing one is `"dismiss"` for a kind with `dismiss: true`. `at` schedules a notification, `group` threads it with others, and `list()` answers what is scheduled or shown. The handle `show` answers updates it in place or withdraws it with `dismiss()`, `notifications.get(id)` makes one for an id from earlier, and a `signal` given to `show` withdraws it when the work is cancelled. Ask for permission with `permissions.request("notifications")`.

## Pattern: A Hotkey From Any App

A hotkey works while another app is in front. Declare the catalog, give each hotkey a handler, and listen with the combination the person picked, falling back to the catalog's `shortcut`:

```typescript
import { isSuccess } from "@sdxc/result";
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import * as windows from "@sdxc/desktop/macos/windows";

export const hotkeyset = hotkeys.define({
	quickCapture: { shortcut: "ctrl+option+cmd+n" },
});

let quickCapture = hotkeys.createHotkey(hotkeyset.quickCapture, async () => {
	await windows.open("/capture");
});

export const hotkeyRunner = hotkeys
	.createHotkeys(hotkeyset)
	.map(hotkeyset.quickCapture, quickCapture);

await hotkeyRunner.listen({ signal, bindings: { quickCapture: savedShortcut } });

let picked = hotkeys.parse(value);
if (isSuccess(picked)) await hotkeys.bind(hotkeyset.quickCapture, picked.data);
```

`listen` answers the first hotkey that failed to bind (`invalid`, `taken` or `failed`) and unbinds them all when `signal` aborts. `bind` replaces the hotkey's combination and keeps the old one when the new one is taken.

## Pattern: Services, Shortcuts And Siri

Services add entries to every app's Services menu; intents become Shortcuts actions, and those with `phrases` (naming the app as `{app}`, ten intents at most) also become App Shortcuts in Spotlight and Siri. Each is a catalog the config imports, a handler per entry, and a runner that listens:

```typescript
import * as intents from "@sdxc/desktop/macos/intents";
import * as services from "@sdxc/desktop/macos/services";

export const serviceset = services.define({
	titleCase: { label: "Title Case", sendTypes: ["text"], returnTypes: ["text"] },
});

export const intentset = intents.define({
	addNote: {
		title: "Add Note",
		parameters: { text: { title: "Text", type: "string" } },
		phrases: ["Add a note in {app}"],
		symbol: "note.text",
	},
});
```

```typescript
import { defineApp } from "@sdxc/desktop/config";

import { intentset, serviceset } from "./catalogs.js";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	services: serviceset,
	intents: intentset,
});
```

```typescript
import * as intents from "@sdxc/desktop/macos/intents";
import * as services from "@sdxc/desktop/macos/services";

import { intentset, serviceset } from "./catalogs.js";

let titleCase = services.createService(serviceset.titleCase, ({ selection }) =>
	toTitleCase(selection.text),
);

let addNote = intents.createIntent(intentset.addNote, async ({ params, signal }) => {
	await createNote(String(params.text), { signal });
	return "Added the note.";
});

await services.createServices(serviceset).map(serviceset.titleCase, titleCase).listen({ signal });
await intents.createIntents(intentset).map(intentset.addNote, addNote).listen({ signal });
```

A handler's answer replaces the selection or becomes Siri's reply; a failed `Result` reports the failure instead. Its `signal` aborts at the host's deadline or when the runner stops listening, and `middleware` on the handler or the runner publishes context the handler reads with `get`. A service's `selection` holds the `text`, `urls` or `files` its `sendTypes` asked for. Parameter types are `string`, `number`, `integer`, `boolean` and `date` (an ISO 8601 string), and an `optional` one is `null` when left empty. A runner's `invoke()` runs one entry in a test. macOS lists services and actions once a signed build has run from `/Applications`.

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
import { on } from "@sdxc/desktop/macos";
import * as handoff from "@sdxc/desktop/macos/handoff";
import * as spotlight from "@sdxc/desktop/macos/spotlight";

const NOTES = handoff.createActivity({ type: "com.example.notes.note", search: true });
const SEARCH = spotlight.createIndex({ domain: "notes" });

await NOTES.set({ title: note.title, path: `/notes/${note.id}` }, { signal });

await SEARCH.set([{ id: String(note.id), title: note.title, path: `/notes/${note.id}` }]);

on("continue", (detail) => {
	if (detail.source === "spotlight") markOpened(detail.id);
});
```

`set` advertises what the calling page's window shows (pass `window` to name another) until its `signal` aborts, a later `set` replaces it, or `NOTES.clear()` ends it. A Spotlight index answers one domain: `set` adds records, replacing those with the same ids, `replace` swaps the whole domain in one batch, and `delete(ids)` and `clear()` remove them; records stay across launches unless the index has an `expiresIn`. Continuing either opens its `path` in the active window before `continue` arrives.

## Pattern: Store Data In SQLite

The server reads no files, so migrations ship in the bundle as plain SQL. `db.transaction()` applies a multi-step change whole or not at all; inside it, query through the scope's `tx`, since a call through `db` waits for the scope to end.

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

await db.transaction(async (tx) => {
	await tx.create(notes, { id: 2, body: "Moved" });
	await tx.delete(notes, 1);
});
```

## Pattern: Node APIs In The Server Bundle

The server bundle runs in WebKit, so `build` bundles it for the browser: Bun swaps `buffer`, `events`, `path`, `util`, `string_decoder`, `url`, `querystring`, `assert`, `stream`, `punycode` and `timers` for browser implementations, and `process`, `Buffer`, `global` and `setImmediate` exist as globals before the app's code runs. `fs`, `child_process`, `net` and `os` bundle as empty or partial stand-ins; reach for the native modules instead: `files`, `process`, `net`, `os` and `env`. `worker_threads`, `cluster` and an `http` server have no equivalent; the router is the server.

```typescript
import * as process from "@sdxc/desktop/macos/process";

let result = await process.run("git", ["log", "-1", "--format=%s"], { cwd: "~/Code/app" });

let tail = await process.spawn("/usr/bin/tail", ["-f", "/tmp/build.log"], { signal });
if (isSuccess(tail)) for await (let chunk of tail.data.stdout) append(chunk);
```

`async_hooks` resolves to a working `AsyncLocalStorage` and `AsyncResource` (see [Pattern: Request Context With AsyncLocalStorage](#pattern-request-context-with-asynclocalstorage)). `process.env` holds only what the build defined; read the launch environment with `env.get()`. A sandboxed build runs only executables it ships inside its bundle (sign each with the `com.apple.security.inherit` entitlement); `process.run` answers `unsupported` for anything else, and `os.info().sandboxed` tells which build is running. Pass `{ signal }`, such as `ctx.request.signal`, to `run` or `spawn`: aborting stops the process (`SIGTERM`, then `SIGKILL` two seconds later), and a call still waiting fails with `aborted`. The signal works on every macOS the app runs on, 14.0 included.

## Pattern: Running The Server In Bun

`defineApp({ runtime: "bun" })` moves the router out of the hidden WebKit view into a Bun executable that `build` compiles with `bun build --compile` into `Contents/Helpers/<name> Server`. The app code stays the same: `serve(router)` listens on a private Unix socket instead, `upgradeWebSocket()` becomes Bun's own upgrade, and `call()` and `on()` reach every native module over a second socket. Pick it when the server needs what WebKit lacks: `node:*` built-ins, `bun:sqlite`, npm packages written for Node, child processes and real sockets.

```typescript
// config/app.ts
export default defineApp(() => ({
	name: "Notes",
	identifier: "com.example.notes",
	runtime: "bun",
}));

// bootstrap/server.ts
import { createFileStorage, serve } from "@sdxc/desktop";
import { createSqliteDatabase } from "remix/data-table/sqlite";

let storage = globalThis.localStorage ?? createFileStorage();
let db = createSqliteDatabase({ filename: `${process.env.DESKTOP_DATA_DIR}/app.sqlite` });
serve(createRouter({ storage, db }));
```

What changes:

- **Size.** The helper carries Bun's runtime: about 60 MB per architecture (62 MB for the notes app, against about 2.5 MB with WebKit), and about 130 MB for a `--universal` build, whose two executables `lipo` joins.
- **Signing.** `build` signs the helper before the app, with the hardened runtime and `com.apple.security.cs.allow-jit`, without which Bun's JIT stays off and code runs about 6× slower. A sandboxed build adds `com.apple.security.app-sandbox` and `com.apple.security.inherit`, so the helper runs in the app's sandbox. A native addon (`.node`) would also need `com.apple.security.cs.disable-library-validation`, which `build` leaves out.
- **Storage.** The page and server share `localStorage` only in the WebKit runtime; in Bun, keep server state in `createFileStorage()`, the keychain or SQLite. `remix/data-table/sqlite` opens `bun:sqlite` with real transactions, and `@sdxc/desktop/data-table` keeps working through the native module.
- **Requests.** The loopback server still checks the `Host`, the session cookie and the origin, then forwards each request it accepts to the helper as HTTP/1.1, streaming the answer back and tunnelling WebSocket bytes. The helper's own `fetch()` follows no CORS, and `AsyncLocalStorage` is Bun's own.
- **Its life.** The host starts the helper when the app launches and opens windows once it listens, restarts it with backoff when it exits (sending a `crash` event), stops it on quit, and writes its standard output and error into the host log as `server:` lines. `dev` recompiles it on every change and restarts it before reloading the windows. The environment carries `DESKTOP_RUNTIME=bun`, `DESKTOP_DATA_DIR` (Application Support) and `DESKTOP_RESOURCES`.

## Pattern: Request Context With AsyncLocalStorage

`node:async_hooks` in the server bundle is a runtime `build` ships, so middleware that keeps per-request state in `AsyncLocalStorage` (`remix/async-context-middleware`, a request logger, a tracing span) works as on Node: the store follows every `await`, `.then()`, timer, event listener and `for await` loop the request starts, and concurrent requests never see each other's.

```typescript
import { AsyncLocalStorage } from "node:async_hooks";

let requests = new AsyncLocalStorage<{ id: string }>();

let router = createRouter({
	middleware: [(ctx, next) => requests.run({ id: crypto.randomUUID() }, next)],
});

export function requestId(): string | undefined {
	return requests.getStore()?.id;
}
```

WebKit resumes an `await` without running any code of the app's, so `build` rewrites each `await`, each `yield` of an async generator and each `for await` in the bundle, its npm dependencies included, to restore the store as the function resumes. That costs about 0.1 µs per `await` (an `await` in a tight loop takes about 4× as long) and one extra microtask per `await`. `defineApp({ server: { asyncContext: false } })` skips the rewrite; a store then holds only during synchronous code. The Bun runtime uses Bun's own `AsyncLocalStorage`.

## Pattern: Music, Recognition, Now Playing And Weather

```typescript
import { on } from "@sdxc/desktop/macos";
import * as music from "@sdxc/desktop/macos/music";
import * as nowPlaying from "@sdxc/desktop/macos/now-playing";
import * as shazam from "@sdxc/desktop/macos/shazam";
import * as weather from "@sdxc/desktop/macos/weather";
import { isSuccess } from "@sdxc/result";

let heard = await shazam.recognize({ seconds: 10, signal: request.signal });
if (isSuccess(heard) && heard.data?.appleMusicID) {
	await music.player.play([{ kind: "song", id: heard.data.appleMusicID }]);
}

await nowPlaying.set({ title: "Reading: Groceries", artist: "Notes", rate: 1 });
await nowPlaying.enableCommands(["toggle", "seek"]);
on("media-command", ({ command }) => {
	if (command === "toggle") toggleReading();
});

let today = await weather.current({ latitude: 41.39, longitude: 2.17 });
let hours = await weather.forecast({
	latitude: 41.39,
	longitude: 2.17,
	by: "hour",
	in: "12 hours",
});
```

`nowPlaying` needs nothing declared. The others need `capabilities` and `build --profile`. Show `attribution.combinedMarkLightURL` (or the dark mark) linked to `attribution.legalPageURL` wherever WeatherKit data appears, as Apple's terms require; a weather alert links to its `detailsURL`.

## Pattern: Maps, On-Device AI And Vision

```typescript
import * as ai from "@sdxc/desktop/macos/ai";
import * as language from "@sdxc/desktop/macos/language";
import * as maps from "@sdxc/desktop/macos/maps";
import * as speech from "@sdxc/desktop/macos/speech";
import * as vision from "@sdxc/desktop/macos/vision";
import { isSuccess } from "@sdxc/result";

let map = await maps.snapshot({
	center: note.place,
	radius: 500,
	markers: [{ ...note.place, title: note.title }],
});

let summary = await ai.stream(`Summarize this note in one sentence:\n${note.body}`, {
	signal: request.signal,
});
if (isSuccess(summary)) return new Response(summary.data.pipeThrough(new TextEncoderStream()));

let text = await vision.detectText(droppedImage, { signal: request.signal });
let detected = await language.detect(note.body);
let english = await language.translate(note.body, { to: "en" });
let memo = await speech.transcribe(recording.path);
```

`maps.attach()` lays a live, interactive Apple map over an element from a page island, with no token or quota. The map follows the element as it moves, resizes and scrolls inside its containers, and goes away when the signal aborts or the page loads another document. `set()` changes what it shows, and pin taps and region changes reach the element as bubbling `map:select` and `map:region` events:

```tsx
let attach = ref((node, signal) => {
	void maps.attach(node, {
		markers: places.map((place, index) => ({ ...place, id: String(index) })),
		routes: route ? [route] : [],
		signal,
	});
});

<div mix={[attach, css({ height: "280px" }), on("map:select", (event) => select(event.id))]} />;
```

The map draws above the page, so it hides while an open dialog or popover outside it overlaps the element, and while a modal dialog is open. It trails the page by a frame while scrolling, which reads best in a fixed pane. `interactive: false` keeps pin taps and leaves the scroll wheel to the page.

`maps`, `vision`, `language`, `pdf` and `ml` need nothing declared. `ai` and `language.translate` answer `unsupported` below macOS 26; check `ai.available()` before offering an AI feature (it fails with `unavailable` while Apple Intelligence is off and `not-ready` while the model downloads), and `language.translationStatus()` before offering a translation, since its languages must be downloaded in System Settings first. `audio.record` needs `permissions.microphone`, `speech.transcribe` needs `permissions.speechRecognition`, and `speech.listen` needs both.

## Pattern: Your Own Swift Module

List Swift files in `native.sources`. Every non-private class adopting `NativeModule` in them joins the host's modules under its `name`; a name a built-in module uses is skipped and logged:

```swift
import Foundation

final class TempoModule: NativeModule {
	let name = "tempo"
	private var taps: [Date] = []

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		switch method {
		case "tap":
			taps = Array((taps + [Date()]).suffix(8))
			guard let first = taps.first, let last = taps.last, taps.count > 1 else { return reply(.value(nil)) }
			let bpm = 60 / (last.timeIntervalSince(first) / Double(taps.count - 1))
			Host.shared.emit("tempo", ["bpm": bpm])
			reply(.value(["bpm": bpm]))
		case "reset":
			taps = []
			reply(.done)
		default:
			reply(.unknown(name, method))
		}
	}
}
```

```typescript
import { defineNative, on } from "@sdxc/desktop/macos";

declare module "@sdxc/desktop/macos" {
	interface DesktopEvents {
		tempo: { bpm: number };
	}
}

let tempo = defineNative<{ tap(): { bpm: number } | null; reset(): void }>("tempo");
await tempo.tap();
on("tempo", ({ bpm }) => updateMetronome(bpm));
```

The Swift an app module can use:

| Symbol                                                         | What it does                                                                                                                                                                                                                                           |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NativeModule`                                                 | `name` and `call(method, args, reply)`, on the main actor; call `reply` exactly once, from any thread                                                                                                                                                  |
| `NativeArgs`                                                   | The call's argument object, read with `string`, `number`, `int`, `bool`, `strings`, `object`, `objects` and `data` (a `Uint8Array` argument as `Data`)                                                                                                 |
| `NativeReply`                                                  | `.value(json)` (strings, numbers, booleans, arrays, dictionaries, `nil`), `.done`, `.bytes(data)` (a `Uint8Array` in TypeScript), `.error(code:message:)`, `.invalid(message)`, `.aborted(message)`, `.cancelled(message)`, `.unknown(module, method)` |
| `NativeCancellation.track(args, ongoing:) { … }`, `.end(args)` | Runs the closure when the caller's `signal` aborts; call `track` before the first `await`, and `end` when `ongoing` work finishes by itself                                                                                                            |
| `Host.shared.emit(type, detail)`                               | Sends an event to `on(type)` on the server and `desktop:<type>` in pages                                                                                                                                                                               |
| `Privacy.declared(kind)`, `Privacy.undeclared(kind)`           | Whether `permissions` declares a kind, and the `undeclared` failure to answer when it does not                                                                                                                                                         |
| `Log.write(message)`                                           | A line in the host's log                                                                                                                                                                                                                               |

A method the TypeScript side calls with a `signal` gets a `callId` argument; `track` keys the work by it, and the host answers `<module>.cancel` itself. A framework the Swift imports links automatically. Ask for a protected resource only after `Privacy.declared`, since macOS ends an app that asks without the usage string.

## Pattern: Testing Native Calls

```typescript
import { createSqliteDatabaseAdapter } from "@sdxc/desktop/data-table";
import { on } from "@sdxc/desktop/macos";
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

In the App Sandbox (`--app-store`, or `sandbox: true` to try it on a direct build) the app reaches the network, files the user picks or drops, `~/Downloads` and the declared permissions. Its data folder, with the SQLite databases and `~` in `files` paths, moves to `~/Library/Containers/<identifier>/Data`. A picked file stays reachable for that run only, so keep the bytes `files.bookmark(path)` answers and reopen it next launch with `files.resolveBookmark(bookmark)`.

## Pattern: Debugging And Smoke-Testing The Window

`DESKTOP_DEBUG=1` writes the request trace and each page's text to a log in the temporary directory and lets Safari's Develop menu attach to both web views; the log names each request's method and path, never its query or cookies. `DESKTOP_SMOKE=<file.js>` also runs that script after every page load and saves a PNG of each page:

```sh
DESKTOP_SMOKE=smoke.js dist/Notes.app/Contents/MacOS/Notes
```

```js
globalThis.__desktopSmoke = async (load) => {
	if (load === 1) return document.title === "Notes" ? "done" : "fail: wrong page";
};
```

The function is called with 1, 2, … per document load, so a run that navigates with Remix sees only load 1. A string starting with `"fail"` quits with status 1; `"done"` first checks the loopback server's refusals over raw connections (no cookie, a foreign `Host`, a cross-site `Origin`, a spent token, a chunked body after `100 Continue`, two requests on one connection), then quits with status 0, or 1 when one of them fails.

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
