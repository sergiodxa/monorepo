# macos

A notes app that runs as a native macOS window, built with [`@sdxc/desktop`](../../packages/desktop). Its pages come from a Remix 3 router running inside WebKit, reached through an HTTP server the app runs on `127.0.0.1` that only its own windows can use.

There is no production URL. The app is a local `.app`.

## Build

From the repository root, after `bun install`:

```sh
bun run --filter @apps/macos build
open apps/macos/dist/Notes.app
```

`bun run build` runs `sdxc-desktop build`, which bundles `bootstrap/server.ts` for the hidden view, `bootstrap/browser.ts` and `resources/css/app.css` for `/assets/`, and compiles the Swift host into `dist/Notes.app`. `bun run start` from `apps/macos` builds and opens it.

## What you should see

The window opens on **Notes**, styled by `@sdxc/ui` in the system's light or dark mode. Adding a note posts the form, the action records it, and the page redirects back with a "Note added" confirmation the session flashed, a tap on the trackpad and a quiet chime. Links, forms, redirects, Back and Forward update the page in place through Remix's client navigation, so islands keep their state. The counter beside the field is a hydrated island, and while the field holds text the window's close button shows the unsaved dot. The dock icon and the menu bar item show how many notes there are, each note has a Copy button, and **Settings…** (or ⌘,) opens the native Settings window. Notes live in a SQLite database (`notes.sqlite` in the app's Application Support folder) through an [`@sdxc/data-model`](../../packages/data-model) model, migrated when the server starts. The session secret lives in the keychain, where page scripts cannot read it, so it is still there after a quit, and the session cookie lives in WebKit's cookie store while the app runs.

The demo uses every module under `@sdxc/desktop/macos`:

- **Private note (Touch ID and keychain).** The secret lives in the keychain, and opening its page asks for Touch ID (or your password) through the `auth.guard()` middleware. A pass lasts five minutes for every window. The menu bar icon becomes an open lock meanwhile, and ⌘L or **Lock** forgets the pass.
- **Windows and tabs.** Windows prefer tabs, and the tab bar's **+** starts a new note. **Open in window** puts a note in a window of its own, a note's right-click menu also opens it in a new tab, ⇧⌘N opens another notes window, and **Notes › Tabs** moves between tabs, merges every window or shows them all. The **Windows** page lists every window with its tab count and buttons to bring it forward, merge every window into its tabs, toggle full screen or close it. The windows and tabs open at quit come back at launch.
- **Files.** **Export…** writes the notes as Markdown where a save panel says and shows the file as the window's proxy icon; **Show in Finder** reveals it, **Open in TextEdit** (or whichever app macOS picks for Markdown) opens it, and **Quick Look** previews it. **Import…** adds each line of a picked file and bounces the dock icon, and so does dropping Markdown or text files on the notes list (outlined while they hover), on the Dock icon, or opening one from Finder. **Delete all…** asks in a native alert first. A refused note beeps.
- **Hotkey.** ⌃⌥⌘N brings the notes forward from any app.
- **Handoff and Spotlight.** A note's page is its window's current activity, so another device can continue it and search can suggest it, and every note is indexed in Spotlight under one domain, replaced in a batch whenever the notes change. Opening a result brings the app forward on that note.
- **Notifications, Services and Shortcuts.** With **Notify when a note is saved** on, macOS asks for permission the first time, and the saved-note notification, a kind declared in `config/notifications.ts` with its buttons in the app's language, offers **Remind Me in 10 Minutes**, which shows it again later, and **Add a Line**, whose reply is added to the note. **New Note From Selection** in any app's Services menu saves the selected text, and the **Add Note** shortcut does the same from Shortcuts, Siri or Spotlight ("Add a note in Notes"). The notes list follows the live count, so notes saved this way appear without a reload.
- **Reminders, contacts and speech.** A note's page and right-click menu turn it into a reminder due tomorrow at 9:00 and read it aloud with the Mac's voice, with **Stop** to cut it off. **Add a Contact…** on a note's page opens the system contact picker and adds the picked name, with an email or phone number, as the note's last line.
- **About.** It shows the version and the Mac it runs on, how many voices are installed and how many reminders are waiting. Its controls switch light or dark mode, open the app at login, check for and install updates, open the data folder or remix.run, relaunch, and save a screenshot of the display (asking for Screen Recording first, or opening its privacy pane once refused). It lists each permission the app declares (camera, location, Reminders) with its status and an **Ask…** button while macOS never asked, or **Change…** to open its privacy pane, says where the notes are written once location is allowed and keeps that place current while the page is open, shows a note count streamed from the router, a console that talks to the router over a WebSocket, and the crash reports the host saved, with a button that clears them.
- **Dock, menu bar, widget, clipboard, notifications and settings**, as above.

## Smoke test

```sh
bun run smoke
```

Builds the app and runs it with `DESKTOP_SMOKE=app/test/smoke.js`. The script drives the whole run from the first page load, so a second document load means client navigation fell back and fails it. It first checks the page is on the loopback origin, that a request without the session cookie gets `403`, and that `EventSource` reads the note stream. It types into the field to check the counter hydrated, adds a note, checks the confirmation, the dock badge, the widget's data, a setting and the live count through the native modules and the note stream, copies the note and checks the clipboard (putting back what was there), and follows the About link. There it checks the app's details, stores, reads and deletes a keychain item, opens a second window and checks it shows the note, lists and closes it and a tab, indexes and removes a Spotlight item, reads each permission's status, the crash reports and the scheduled notifications, waits for the streamed count, sends a message through the echo socket, clicks a link off the app to check the window stays, and goes Back, Forward and Back again. Once the script is done, the host checks over raw connections that the loopback server refuses a missing cookie, a foreign `Host`, a cross-site `Origin` and a spent sign-in token, and reads a chunked body and two requests on one connection. It then quits with status 0, or 1 at the first failure. Touch ID, dialogs, permission prompts and the Settings window need a person, so they stay out of the smoke run. The log and a PNG of each page go to the temporary directory, and the first line printed names the log.

`DESKTOP_DEBUG=1 dist/Notes.app/Contents/MacOS/Notes` writes the same log without driving the window and opens both web views to Safari's Develop menu.

## Architecture

- `config/app.ts` declares the app with `defineApp()`: tabbed windows that come back at launch, the Notes menu and its Tabs submenu, a note's right-click menu, the dock menu and menu bar item that run its commands, the Settings window, the Recent notes widget, the `sdxc-notes:` scheme, the Markdown and text file types, the Services entry, the Add Note shortcut, the note activity type and the permissions with their reasons.
- `bootstrap/server.ts` opens and migrates the notes database (`app/initializers/database.ts`, migrations in `database/migrations.ts`), builds the router over it and `localStorage`, calls `serve()` from `@sdxc/desktop`, and starts `app/initializers/desktop.ts`, which answers menu commands, opened and dropped files, continued activities, the saved-note notification's buttons, the Services entry, the shortcut, the Quick Note hotkey and setting changes.
- `app/models/notes.ts` keeps the notes in SQLite, in the table `database/schema.ts` declares; every store over one database hears the others' changes, which the note stream and the live count follow.
- `app/services/vault.ts`, `transfer.ts`, `system.ts`, `capabilities.ts` and `notice.ts` hold the private note, export, import and Quick Look, the About controls, the permissions, voices and crash reports About lists, and the one-time message a page shows after a button.
- `app/services/desktop.ts` keeps the dock badge, the menu bar title, the widget and Spotlight in line with the notes, copies a note to the clipboard, and sends the saved-note notification with its actions. `capture.ts` saves text from Services, Shortcuts and notification replies, `note-actions.ts` turns a note into a reminder or speech or adds a picked contact to it, and `echo.ts` is the socket's side of the echo console.
- `resources/components/` holds the islands: the live note count, the echo console, the unsaved-changes marker on the note field, the note page's Handoff activity and the live location on About.
- `app/initializers/router.tsx` runs the session middleware and publishes the note list as `ctx.notes`, and maps every route through `lazy()`. Each controller is its own chunk the hidden view loads on first use.
- `app/initializers/router.tsx` also runs `app/http/middleware/i18n.ts`, which reads the Mac's languages from WebKit's `Accept-Language` and publishes `ctx.locale` and `ctx.intl`. Every visible string is a typed key in `resources/locales/en.ts`, with Spanish in `es.ts`; text macOS shows outside a request (notifications, the widget, Shortcuts replies and the menu commands, relabelled at launch) uses `systemTranslation()` from `app/initializers/i18n.ts`, bound to the language `os.info()` reports.
- `bootstrap/browser.ts` hydrates the islands with Remix's `run()`, which also runs client navigation, after registering a translator for the page's `<html lang>`.
- `app/test/smoke.js` is the script the smoke run hands the window.

## Routes

| Method | Path                    | What it does                                              |
| ------ | ----------------------- | --------------------------------------------------------- |
| GET    | `/`                     | Lists the notes and shows the form                        |
| POST   | `/`                     | Records a note and redirects back, or refuses it          |
| POST   | `/copy`                 | Copies a note to the clipboard and redirects              |
| POST   | `/settings`             | Opens the native Settings window and redirects            |
| GET    | `/about`                | App details and the appearance, login and update controls |
| GET    | `/favicon.ico`          | Empty 204, so the icon request is not a 404 page          |
| GET    | `/vault`                | The private note, after a Touch ID check                  |
| POST   | `/vault`                | Saves the private note to the keychain                    |
| POST   | `/vault/lock`           | Forgets the Touch ID pass and goes home                   |
| GET    | `/notes/:index`         | One note, the page a note's window shows                  |
| POST   | `/notes/:index/window`  | Opens a note in its own window                            |
| POST   | `/notes/:index/share`   | Shows the share picker for a note                         |
| POST   | `/notes/:index/remind`  | Adds a note to Reminders, due tomorrow at 9:00            |
| POST   | `/notes/:index/speech`  | Reads a note aloud, or stops                              |
| POST   | `/notes/:index/contact` | Adds a contact picked in the system picker to a note      |
| GET    | `/windows`              | Every open window, with its tab count                     |
| POST   | `/windows/:id`          | Focuses, merges, closes or toggles full screen for one    |
| POST   | `/export`               | Saves the notes as Markdown through a save panel          |
| POST   | `/import`               | Adds the lines of a file picked in an open panel          |
| POST   | `/clear`                | Deletes every note after a native alert                   |
| POST   | `/reveal`               | Shows the last export in Finder, or opens it in its app   |
| POST   | `/quick-look`           | Previews the last export in Quick Look                    |
| GET    | `/events/notes`         | Streams the note count as server-sent events              |
| GET    | `/socket/echo`          | A WebSocket that welcomes and echoes in capitals          |
| POST   | `/crashes/clear`        | Deletes the saved crash reports                           |
| POST   | `/system`               | Runs an About page control or opens a privacy pane        |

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
- **Shortcuts need full Xcode to build.** The Add Note shortcut's metadata comes from Xcode's App Intents processor, so `bun run build` needs Xcode, not only the Command Line Tools.
- **Widgets need a real signing identity.** The Recent notes widget builds and receives data, but macOS shows it only when the app is signed with an Apple-issued identity, such as an Apple Development certificate. `bun run build` signs with the one in your keychain when there is one, and ad hoc otherwise.
- **Some native text stays English.** Menu titles, links and submenus, the Settings window, the widget's gallery entry, the Services and Shortcuts entries and the permission prompts are read from `config/app.ts` at build time; only the declared commands are relabelled at launch.
- **No Node, and no Cloudflare.** Anything the server bundle imports has to run in a browser.

## Cloudflare

None. The app does not deploy.
