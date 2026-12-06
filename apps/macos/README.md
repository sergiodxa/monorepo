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

The window opens on **Notes**, styled by `@sdxc/ui` in the system's light or dark mode. Adding a note posts the form, the action records it, and the page redirects back with a "Note added" confirmation the session flashed. The counter beside the field is a hydrated island. The dock icon and the menu bar item show how many notes there are, each note has a Copy button, and **Settings…** (or ⌘,) opens the native Settings window. Notes, the session secret and the session's cookies live in the hidden view's `localStorage`, so they are there after a quit.

## Smoke test

```sh
bun run smoke
```

Builds the app and runs it with `DESKTOP_SMOKE=app/test/smoke.js`. The script types into the field to check the counter hydrated, adds a note, checks the confirmation, the dock badge, the widget's data and a setting through the native modules, copies the note and checks the clipboard (putting back what was there), opens About, clicks a link off the app to check the window stays, and quits with status 0, or 1 at the first failure. The log and a PNG of each page go to the temporary directory, and the first line printed names the log.

`DESKTOP_DEBUG=1 dist/Notes.app/Contents/MacOS/Notes` writes the same log without driving the window and opens both web views to Safari's Develop menu.

## Architecture

- `config/app.ts` declares the app with `defineApp()`: the Notes menu, the dock menu and menu bar item that run its commands, the Settings window, the Recent notes widget and the `sdxc-notes:` scheme.
- `bootstrap/server.ts` builds the router over `localStorage`, calls `serve()` from `@sdxc/desktop`, and starts `app/initializers/desktop.ts`, which answers menu commands and setting changes.
- `app/services/desktop.ts` keeps the dock badge, the menu bar title and the widget in line with the notes, copies a note to the clipboard, and sends a notification when the setting asks for one.
- `app/initializers/router.tsx` runs the session middleware and publishes the note list as `ctx.notes`, and maps every route through `lazy()`. Each controller is its own chunk the hidden view loads on first use.
- `bootstrap/browser.ts` hydrates the counter island and passes the desktop frame resolver to `run()`.
- `app/test/smoke.js` is the script the smoke run hands the window.

## Routes

| Method | Path           | What it does                                     |
| ------ | -------------- | ------------------------------------------------ |
| GET    | `/`            | Lists the notes and shows the form               |
| POST   | `/`            | Records a note and redirects back, or refuses it |
| POST   | `/copy`        | Copies a note to the clipboard and redirects     |
| POST   | `/settings`    | Opens the native Settings window and redirects   |
| GET    | `/about`       | A second page, to prove navigation               |
| GET    | `/favicon.ico` | Empty 204, so the icon request is not a 404 page |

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
