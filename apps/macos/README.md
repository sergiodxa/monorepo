# macos

A notes app that runs as a native macOS window, built with [`@sdxc/desktop`](../../packages/desktop). Its pages come from a Remix 3 router running inside WebKit; nothing listens on a port.

There is no production URL. The app is a local `.app`.

## Build

From the repository root, after `bun install`:

```sh
bun run --filter @apps/macos build
open apps/macos/dist/Notes.app
```

`bun run build` runs `sdxc-desktop build`, which bundles `bootstrap/server.ts` for the hidden view, `bootstrap/browser.ts` and `resources/css/app.css` for `/assets/`, and compiles the Swift host into `dist/Notes.app`. `bun run start` from `apps/macos` builds and opens it.

## What you should see

The window opens on **Notes**, styled by `@sdxc/ui` in the system's light or dark mode. Adding a note posts the form, the action records it, and the page redirects back with a "Note added" confirmation the session flashed. The counter beside the field is a hydrated island. The dock icon and the menu bar item show how many notes there are, each note has a Copy button, and **Settings…** (or ⌘,) opens the native Settings window. Notes live in a SQLite database (`notes.sqlite` in the app's Application Support folder) through `remix/data-table`, migrated when the server starts. The session secret and the session's cookies live in the hidden view's `localStorage`. Both are still there after a quit.

The demo uses every module in `@sdxc/desktop/native`:

- **Private note (Touch ID and keychain).** The secret lives in the keychain and shows only after Touch ID (or your password) unlocks it. An unlock lasts five minutes for every window. The menu bar icon becomes an open lock meanwhile, and ⌘L locks it again.
- **Windows.** **Open in window** puts a note in a window of its own, ⇧⌘N opens another notes window, and the **Windows** page lists every window with buttons to bring it forward, toggle full screen or close it.
- **Files.** **Export…** writes the notes as Markdown where a save panel says, and **Show in Finder** reveals the file. **Import…** adds each line of a picked file and bounces the dock icon. **Delete all…** asks in a native alert first. A refused note beeps.
- **About.** It shows the version and the Mac it runs on. Its controls switch light or dark mode, open the app at login, check for and install updates, open the data folder or remix.run, and relaunch.
- **Dock, menu bar, widget, clipboard, notifications and settings**, as above.

## Smoke test

```sh
bun run smoke
```

Builds the app and runs it with `DESKTOP_SMOKE=app/test/smoke.js`. The script types into the field to check the counter hydrated, adds a note, checks the confirmation, the dock badge, the widget's data and a setting through the native modules, copies the note and checks the clipboard (putting back what was there), and opens About. There it checks the app's details, stores, reads and deletes a keychain item, opens, lists and closes a second window, and clicks a link off the app to check the window stays. It then quits with status 0, or 1 at the first failure. Touch ID, dialogs and the Settings window need a person, so they stay out of the smoke run. The log and a PNG of each page go to the temporary directory, and the first line printed names the log.

`DESKTOP_DEBUG=1 dist/Notes.app/Contents/MacOS/Notes` writes the same log without driving the window and opens both web views to Safari's Develop menu.

## Architecture

- `config/app.ts` declares the app with `defineApp()`: the Notes menu, the dock menu and menu bar item that run its commands, the Settings window, the Recent notes widget and the `sdxc-notes:` scheme.
- `bootstrap/server.ts` opens and migrates the notes database (`app/initializers/database.ts`, migrations in `database/migrations.ts`), builds the router over it and `localStorage`, calls `serve()` from `@sdxc/desktop`, and starts `app/initializers/desktop.ts`, which answers menu commands and setting changes.
- `app/services/vault.ts`, `transfer.ts`, `system.ts` and `notice.ts` hold the private note, export and import, the About controls, and the one-time message a page shows after a button.
- `app/services/desktop.ts` keeps the dock badge, the menu bar title and the widget in line with the notes, copies a note to the clipboard, and sends a notification when the setting asks for one.
- `app/initializers/router.tsx` runs the session middleware and publishes the note list as `ctx.notes`, and maps every route through `lazy()`. Each controller is its own chunk the hidden view loads on first use.
- `bootstrap/browser.ts` hydrates the counter island and passes the desktop frame resolver to `run()`.
- `app/test/smoke.js` is the script the smoke run hands the window.

## Routes

| Method | Path                   | What it does                                              |
| ------ | ---------------------- | --------------------------------------------------------- |
| GET    | `/`                    | Lists the notes and shows the form                        |
| POST   | `/`                    | Records a note and redirects back, or refuses it          |
| POST   | `/copy`                | Copies a note to the clipboard and redirects              |
| POST   | `/settings`            | Opens the native Settings window and redirects            |
| GET    | `/about`               | App details and the appearance, login and update controls |
| GET    | `/favicon.ico`         | Empty 204, so the icon request is not a 404 page          |
| GET    | `/vault`               | The private note, once Touch ID unlocked it               |
| POST   | `/vault`               | Saves the private note to the keychain                    |
| POST   | `/vault/unlock`        | Asks for Touch ID and unlocks the private note            |
| POST   | `/vault/lock`          | Locks the private note                                    |
| GET    | `/notes/:index`        | One note, the page a note's window shows                  |
| POST   | `/notes/:index/window` | Opens a note in its own window                            |
| GET    | `/windows`             | Every open window                                         |
| POST   | `/windows/:id`         | Focuses, closes or toggles full screen for a window       |
| POST   | `/export`              | Saves the notes as Markdown through a save panel          |
| POST   | `/import`              | Adds the lines of a file picked in an open panel          |
| POST   | `/clear`               | Deletes every note after a native alert                   |
| POST   | `/reveal`              | Shows the last export in Finder                           |
| POST   | `/system`              | Runs an About page control                                |

## Scripts

| Script      | What it does                                   |
| ----------- | ---------------------------------------------- |
| `build`     | Builds `dist/Notes.app` with `sdxc-desktop`    |
| `dev`       | Builds, opens the app and reloads it on change |
| `start`     | Builds, then opens the app                     |
| `package`   | Builds a universal app, then a DMG and a zip   |
| `smoke`     | Builds, then drives the window through the app |
| `typecheck` | Type-checks the Remix app with `tsc`           |

Tests run from the repository root: `vp test run --project macos`.

## Known limitations

- **macOS only.** The host is AppKit and WebKit.
- **No client navigation.** Islands hydrate, and links and forms load whole documents, because WebKit allows client navigation on a custom scheme only for fragment changes.
- **Widgets need a real signing identity.** The Recent notes widget builds and receives data, but macOS shows it only when the app is signed with an Apple-issued identity, such as an Apple Development certificate. `bun run build` signs with the one in your keychain when there is one, and ad hoc otherwise.
- **No Node, and no Cloudflare.** Anything the server bundle imports has to run in a browser.

## Cloudflare

None. The app does not deploy.
