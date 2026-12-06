# @sdxc/desktop

Run a Remix fetch router as a native macOS app inside WebKit, with no TCP port and no third-party shell.

A hidden web view runs your server bundle and a visible one shows its pages. The window loads `app://local/`, and a small Swift host hands each request to `router.fetch()` in the hidden view. Cookies, redirects and form posts work as they do on a server, files under `/assets/` are served from the app bundle, and the hidden view's `localStorage` survives a quit. Menus, settings and widgets are declared in TypeScript, and the server reaches the clipboard, keychain, notifications, the dock and more through typed calls into Swift.

## Installation

```sh
npm add @sdxc/desktop
```

Building an app needs macOS 14 or later with the Xcode command line tools (`xcode-select --install`), and [Bun](https://bun.sh) on `PATH`.

## Usage

### Serve a router

The server entry builds your router and calls `serve()`. Pass the hidden view's `localStorage` so cookies with an expiry survive a quit:

```ts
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

The bundle runs in WebKit, so it can import anything that runs in a browser and nothing that needs `node:` or `cloudflare:workers`. Routes may load their controllers with `import()`: the server bundle is split into chunks the hidden view loads on first use.

### Build the app

```sh
bunx @sdxc/desktop build bootstrap/server.ts --name Notes
open dist/Notes.app
```

Add a browser entry, a stylesheet and a folder of static files, all served under `/assets/`:

```sh
bunx @sdxc/desktop build bootstrap/server.ts --name Notes \
	--client bootstrap/browser.ts \
	--stylesheet resources/app.css \
	--public public
```

Pages link them as `/assets/browser.js`, `/assets/app.css` and `/assets/<file>`.

### Declare the app

A config file declares what macOS needs before the server runs: the window, commands and the menus, dock menu and menu bar item that run them, settings, widgets, URL schemes and file types. Pass it with `--config`:

```ts
import { defineApp } from "@sdxc/desktop/config";

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.example.notes",
	commands: {
		"new-note": { label: "New Note", shortcut: "cmd+n", href: "/" },
		"copy-latest": { label: "Copy Latest Note", shortcut: "cmd+shift+c" },
	},
	menus: [menu("Notes", (item) => [item.command("new-note"), item.command("copy-latest")])],
	statusItem: {
		symbol: "note.text",
		items: (item) => [item.command("new-note"), item.role("quit")],
	},
	settings: (setting) => ({
		notify: setting.toggle({ label: "Notify when a note is saved", default: false }),
	}),
	widgets: {
		recent: {
			name: "Recent notes",
			description: "Your latest notes.",
			families: ["small", "medium"],
		},
	},
	urlSchemes: ["notes"],
}));
```

Every list of menu entries (`menu`, `item.submenu`, `dockMenu`, `statusItem.items`) is a callback handed the item builders, and `settings` is one handed the setting builders. `defineApp` also takes a plain object when the app declares no menus or settings. Either way it answers plain config, with the settings' types kept for `typedSettings<typeof app>()`.

A command with `href` opens that path. Any other command reaches the server as a `command` event. Settings get a native Settings window (⌘,) and persist across launches.

### Talk to macOS

`@sdxc/desktop/native` calls Swift from the server bundle or a browser island. Every function answers a `Result`, and outside the app every call fails with code `unavailable`, so the same code runs in tests and in a browser:

```ts
import { clipboard, dock, notifications, settings } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";

await dock.setBadge(3);
await clipboard.writeText("Copied from a route");
let notify = await settings.get<boolean>("notify");
if (isSuccess(notify) && notify.data) await notifications.show({ title: "Note saved" });
```

| Module          | What it reaches                                                                 |
| --------------- | ------------------------------------------------------------------------------- |
| `app`           | Info, folders, quit and relaunch, appearance, launch at login, recent documents |
| `auth`          | Touch ID, or the account password                                               |
| `clipboard`     | Text, HTML and PNG images                                                       |
| `dialogs`       | Open, save and message panels                                                   |
| `dock`          | The badge, bouncing and a progress bar                                          |
| `files`         | Reading, writing and listing files                                              |
| `keychain`      | Generic passwords, under the bundle identifier unless you name a service        |
| `menu`          | Enabling, checking and renaming commands, the menu bar item, pop-up menus       |
| `notifications` | Permission, scheduled notifications with actions                                |
| `power`         | Keeping the Mac awake, battery, thermal state, idle time and screen lock        |
| `screen`        | Displays, their frames and scale, and the cursor position                       |
| `settings`      | The declared settings; `typedSettings<typeof config>()` types keys and values   |
| `shell`         | Opening URLs and files, Finder, the Trash and the share picker                  |
| `shortcuts`     | Global shortcuts that work while another app is in front                        |
| `sqlite`        | SQLite databases in the app's data folder: queries, scripts, batches            |
| `updates`       | Checking `updateFeed` and installing a signed update, with progress events      |
| `widgets`       | The data each declared widget shows                                             |
| `windows`       | Opening, placing, minimizing and closing windows, find in page, print and PDF   |

`on(type, listener)` hears what macOS sends: `command`, `setting`, `open-url`, `open-file`, `notification`, `download`, `appearance`, `activity`, `power` (sleep, wake, lock, battery, thermal), `screen`, `window` (focus, resize, close…) and `update`. Pages receive the same events as `desktop:<type>` DOM events.

`@sdxc/desktop/test` answers calls in a test with `stubNative({ "dock.setBadge": { value: null } })` and delivers events with `sendEvent(type, detail)`.

### Shape the window

`window.titleBar` hides the title bar (`"hiddenInset"` keeps the traffic lights over the page, `"hidden"` also drops the title) and `window.vibrancy` puts a translucent material behind a page whose background is transparent; `windows.open` takes both per window. With a hidden title bar, mark what moves the window with `data-desktop-drag` or the inherited `--desktop-app-region: drag` (WebKit drops `-webkit-app-region`); links, buttons, fields and `data-desktop-no-drag` stay clickable.

The `find`, `findNext` and `findPrevious` roles add the find bar to a menu, and the `recent` role adds Open Recent, filled from `app.addRecentDocument` and answered as an `open-file` event.

### Context menus and global shortcuts

`contextMenus` declares native right-click menus by name. A right-click inside an element with `data-desktop-context-menu="<name>"` shows that menu instead of WebKit's, and a command chosen from it reaches the server with the nearest `data-desktop-context` value:

```ts
export default defineApp(({ menu }) => ({
	commands: {
		"copy-note": { label: "Copy" },
		capture: { label: "Quick Note", shortcut: "cmd+shift+space", global: true, href: "/" },
	},
	contextMenus: { note: (item) => [item.command("copy-note")] },
}));
```

```tsx
<li data-desktop-context-menu="note" data-desktop-context={String(note.id)}>
	{note.body}
</li>
```

```ts
on("command", ({ command, source, context }) => {
	/* source is "context-menu", context the id */
});
```

A command with `global: true` keeps its shortcut while another app is in front; `shortcuts.register(shortcut, command)` adds one at runtime and fails with `taken` when another app holds it. `menu.popup(items, { x, y })` shows a menu from code and answers the chosen command.

### Store data in SQLite

The host keeps SQLite databases in `~/Library/Application Support/<identifier>/Databases/<name>.sqlite`. `@sdxc/desktop/data-table` drives one with `remix/data-table`. The server runs in WebKit and reads no files, so migrations ship in the bundle as plain SQL:

```ts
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

Statements run one at a time off the main thread. Each commits on its own, and a data-table transaction does not roll back, so write multi-step changes to be safe to repeat. `sqlite.batch()` from `@sdxc/desktop/native` runs several statements in one real transaction.

In tests, `sqliteStubs()` from `@sdxc/desktop/test/sqlite` answers the `sqlite` module from in-memory `node:sqlite` databases, so queries and migrations run for real: `stubNative({ ...sqliteStubs() })`.

### Hydrate islands

Client entries hydrate with `run()` from `remix/component`. Links and forms load whole documents: WebKit lets a page on a custom scheme intercept only fragment changes, so Remix's client navigation never takes over. Pass `resolveFrame` from `@sdxc/desktop/client` so frame reloads land on the page a redirect went to:

```ts
import { resolveFrame } from "@sdxc/desktop/client";
import { run } from "remix/component";

run({ resolveFrame, loadModule: (url, name) => import(url).then((module) => module[name]) });
```

### Debug and smoke-test the window

`DESKTOP_DEBUG=1` writes the request trace and each page's text to a log in the temporary directory and lets Safari's Develop menu attach to both web views:

```sh
DESKTOP_DEBUG=1 dist/Notes.app/Contents/MacOS/Notes
```

`DESKTOP_SMOKE=<file.js>` also runs that script in the window after every page load and saves a PNG of each page. The script defines `globalThis.__desktopSmoke`, called with 1, 2, … per load; returning `"done"` quits with status 0, and a string starting with `"fail"` quits with status 1:

```js
globalThis.__desktopSmoke = async (load) => {
	if (load === 1) return document.title === "Notes" ? "done" : "fail: wrong page";
};
```

## Command line

```sh
bunx @sdxc/desktop --help
```

With [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit) installed, `sdxc pkg desktop …` runs the same command line, using the version your project installs. Every command exits 0 when done, 1 when a tool it runs fails, and 2 for usage errors or an input it cannot read.

### `build <server>`

Writes and signs `<out>/<name>.app`. `--json` prints `{ app, executable, name, identifier, version }`.

| Flag                      | Use                                                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `--config <file>`         | A module whose default export is `defineApp({ … })`; the flags below override it                                                           |
| `--name <name>`           | The window title, the menus and the `.app` name. Required without `--config`                                                               |
| `--identifier <id>`       | The bundle identifier. Defaults to the config's, else `dev.sdxc.desktop.<name>`                                                            |
| `--app-version <version>` | The version Finder shows. Defaults to the config's, else `0.0.1`                                                                           |
| `--client <file>`         | A browser entry bundled into `/assets/`; repeatable                                                                                        |
| `--stylesheet <file>`     | A stylesheet bundled into `/assets/`; repeatable                                                                                           |
| `--public <dir>`          | A folder copied into `/assets/` as it is                                                                                                   |
| `--icon <file>`           | A square PNG of at least 1024px, made into `AppIcon.icns`. Overrides `config.icon`                                                         |
| `--universal`             | Compile the host for Apple silicon and Intel Macs                                                                                          |
| `--sign <identity>`       | The codesign identity, or `-` for ad hoc. Defaults to the keychain's Apple Development certificate, else its Developer ID one, else ad hoc |
| `--out <dir>`             | Where the `.app` goes. Defaults to `dist`                                                                                                  |

With a config, the build writes it to `Contents/Resources/app.json` for the host and fills `Info.plist` from it: `urlSchemes`, `fileTypes`, `icon` (relative to the config file), `copyright`, `category` and `menuBarOnly`, which runs the app without a Dock icon. Widgets declared in the config are built into `Contents/PlugIns`. A real identity signs with a secure timestamp and the hardened runtime, which notarization requires:

```sh
bunx @sdxc/desktop build bootstrap/server.ts --config config/app.ts --universal \
	--sign "Developer ID Application: Example Inc. (ABCDE12345)"
```

### `dev <server>`

Takes the same flags as `build`, builds the app and runs it with `DESKTOP_DEBUG=1`. Each change under the working directory (or each `--watch <dir>`, repeatable) rebuilds the bundles, without recompiling Swift, and the app reloads its server and then its windows. Changes under `--out`, `node_modules` and dot folders are ignored, and Ctrl-C quits the app.

### `package <app>`

Writes `<name>-<version>.dmg`, a compressed disk image that opens on the app beside an Applications shortcut, and `<name>-<version>.zip` for notarization and update feeds, next to the app or in `--out <dir>`. `--json` prints `{ app, name, version, dmg, zip: { path, sha256, size } }`.

### `notarize <file>`

Submits a `.dmg`, `.zip` or `.app` to Apple's notary service, waits for the verdict and staples the ticket to the submitted disk image or app, or to `--staple <path>`. A rejection exits 1 and names the `xcrun notarytool log` command that explains it. `--json` prints `{ file, id, status, stapled }`.

| Flag                        | Use                                                                        |
| --------------------------- | -------------------------------------------------------------------------- |
| `--keychain-profile <name>` | Credentials saved with `xcrun notarytool store-credentials`                |
| `--apple-id <email>`        | The Apple ID to submit as, with `--team-id` and `--password-env`           |
| `--team-id <id>`            | The developer team the Apple ID submits for                                |
| `--password-env <name>`     | The environment variable holding the Apple ID's app-specific password      |
| `--staple <path>`           | What to staple the ticket to; a submitted `.zip` is stapled only with this |

A release runs the three in order:

```sh
bunx @sdxc/desktop build bootstrap/server.ts --config config/app.ts --universal --sign "Developer ID Application: …"
bunx @sdxc/desktop package dist/Notes.app --out release
bunx @sdxc/desktop notarize release/Notes-1.0.0.dmg --keychain-profile notary
```

## API

### `serve(app: Fetcher, options?: ServeOptions): DesktopHandler`

Installs `app` as the window's server and returns the handler the Swift host calls, which a test can call directly with a method, a URL, headers and a base64 body. The router sees each request as `https://local/…`; redirects come back onto `app://local`.

`options.storage` is where cookies with an expiry are kept; without it, every cookie ends with the process.

`serve()` replaces the realm's `Response` with a subclass whose headers keep `Set-Cookie`, which a browser otherwise drops from a response a script builds.

### `createMemoryStorage(): KeyValueStorage`

A storage that lasts as long as the object, for tests and for state that should end with the process.

### Types

- `KeyValueStorage`: the `getItem`, `setItem` and `removeItem` part of Web Storage. `localStorage` fits it.
- `Fetcher`: anything with `fetch(request: Request): Promise<Response>`, such as a Remix router.
- `DesktopHandler` and `BridgeResult`: the function Swift calls and the status, header pairs and base64 body it reads back.

## Limitations

- macOS only. The window has one origin, so cookie domains are not compared.
- Responses are buffered and base64-encoded on their way to the window, and the server bundle's outbound `fetch()` is subject to CORS like any page's.
- Links and forms load whole documents, because WebKit allows client navigation on a custom scheme only for fragment changes.
- Widgets need the app and its extension signed with an Apple-issued identity (an Apple Development certificate works, and `build` picks one from the keychain by default); macOS does not load an ad-hoc signed widget extension.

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
