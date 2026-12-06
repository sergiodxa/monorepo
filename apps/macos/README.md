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

The window opens on **Notes**, styled by `@sdxc/ui` in the system's light or dark mode. Adding a note posts the form, the action records it, and the page redirects back with a "Note added" confirmation the session flashed. The counter beside the field is a hydrated island. Notes, the session secret and the session's cookies live in the hidden view's `localStorage`, so they are there after a quit.

## Smoke test

```sh
bun run smoke
```

Builds the app and runs it with `DESKTOP_SMOKE=app/test/smoke.js`. The script adds a note, checks the confirmation and the note, types into the field to check the counter hydrated, opens About, clicks a link off the app to check the window stays, and quits with status 0, or 1 at the first failure. The log and a PNG of each page go to the temporary directory, and the first line printed names the log.

`DESKTOP_DEBUG=1 dist/Notes.app/Contents/MacOS/Notes` writes the same log without driving the window and opens both web views to Safari's Develop menu.

## Architecture

- `bootstrap/server.ts` builds the router over `localStorage` and calls `serve()` from `@sdxc/desktop`.
- `app/initializers/router.tsx` runs the session middleware and publishes the note list as `ctx.notes`, and maps every route through `lazy()`. Each controller is its own chunk the hidden view loads on first use.
- `bootstrap/browser.ts` hydrates the counter island and keeps links and forms as document loads, which the package's redirect page needs.
- `app/test/smoke.js` is the script the smoke run hands the window.

## Routes

| Method | Path           | What it does                                     |
| ------ | -------------- | ------------------------------------------------ |
| GET    | `/`            | Lists the notes and shows the form               |
| POST   | `/`            | Records a note and redirects back, or refuses it |
| GET    | `/about`       | A second page, to prove navigation               |
| GET    | `/favicon.ico` | Empty 204, so the icon request is not a 404 page |

## Scripts

| Script      | What it does                                   |
| ----------- | ---------------------------------------------- |
| `build`     | Builds `dist/Notes.app` with `sdxc-desktop`    |
| `start`     | Builds, then opens the app                     |
| `smoke`     | Builds, then drives the window through the app |
| `typecheck` | Type-checks the Remix app with `tsc`           |

Tests run from the repository root: `vp test run --project macos`.

## Known limitations

- **macOS only.** The host is AppKit and WebKit.
- **No client navigation.** Islands hydrate, and links and forms load whole documents.
- **No Node, and no Cloudflare.** Anything the server bundle imports has to run in a browser.

## Cloudflare

None. The app does not deploy.
