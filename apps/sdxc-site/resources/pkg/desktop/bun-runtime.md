---
title: Run the server in Bun
description: Move a desktop app's router out of the hidden WebKit view into a bundled Bun executable, for Node built-ins, Bun APIs and npm packages written for Node, and know what it costs.
section:
    title: Desktop apps
    order: 4.8
order: 19
lastUpdated: 2026-12-07
outcomes:
    - "When to pick the Bun runtime over the default WebKit one"
    - "How to keep server state and a SQLite database without localStorage"
    - "What the runtime adds to the app's size and signature"
---

By default the router runs in a hidden WebKit view: small and dependency-free, with web APIs only.
When the server needs `node:*` built-ins, `bun:sqlite`, an npm package written for Node, child
processes or real sockets, run it in Bun instead. Your routes and native calls stay the same.

```bash
npm add @sdxc/desktop @sdxc/result remix
```

## Turn it on

Set `runtime` in the app's config:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp(() => ({
	name: "Notes",
	identifier: "com.example.notes",
	runtime: "bun",
}));
```

`sdxc-desktop build` and `sdxc-desktop dev` compile the server with `bun build --compile` into
`Contents/Helpers/Notes Server`. The app starts that helper on launch, opens its windows once it
listens, restarts it with backoff when it exits (and sends a crash event), and stops it on quit.
`dev` recompiles it on every change and restarts it before reloading the windows. Its output shows
up in the app's log as `server:` lines.

## Keep state without localStorage

Bun has no `localStorage`, and pages and server no longer share one. Keep small values in a file
with `createFileStorage()`, which writes `storage.json` in the app's Application Support folder, and
use the WebKit storage when the same code runs there:

```typescript {% title="bootstrap/server.ts" %}
import { createFileStorage, serve } from "@sdxc/desktop";
import { createSqliteDatabase } from "remix/data-table/sqlite";

import { createRouter } from "~/app/initializers/router";

let storage = globalThis.localStorage ?? createFileStorage();
let db = createSqliteDatabase({
	filename: `${process.env.DESKTOP_DATA_DIR}/app.sqlite`,
});

serve(createRouter({ storage, db }));
```

`remix/data-table/sqlite` opens the file with `bun:sqlite`, with real transactions. The native
`sqlite` module and `@sdxc/desktop/data-table` keep working too, as do every other native module
and `on()` events.

## What else changes

- `fetch()` to other sites follows no CORS rules, and `AsyncLocalStorage` is Bun's own.
- WebSockets still go through `upgradeWebSocket(request)`, and streamed responses stream.
- `process.env` carries `DESKTOP_RUNTIME=bun`, `DESKTOP_DATA_DIR` (Application Support) and
  `DESKTOP_RESOURCES` (the bundle's `Resources`).

## What it costs

- **Size.** Bun's runtime adds about 60 MB per architecture: an app of about 2.5 MB becomes about
  62 MB, or about 130 MB with `--universal`.
- **Signing.** The build signs the helper before the app, with the hardened runtime and
  `com.apple.security.cs.allow-jit`, without which Bun's JIT stays off and code runs about 6×
  slower. A sandboxed build also signs it with `com.apple.security.app-sandbox` and
  `com.apple.security.inherit`, so it runs in the app's sandbox. An npm package with a native
  `.node` addon would also need `com.apple.security.cs.disable-library-validation`, which the
  build leaves out.
- **Review.** Notarization checks the helper like any executable; try it before your first release.
  For the Mac App Store, expect review to look at an embedded JavaScript runtime.

## Where to go next

- [Node APIs in a desktop app](/pkg/desktop/guides/node-apis) — what the default WebKit runtime
  offers in place of Node, if the size matters more.
- [Store data](/pkg/desktop/guides/store-data) — the native SQLite module, which works in both
  runtimes.
- [Ship your app](/pkg/desktop/guides/ship-your-app) — signing, notarizing and the App Sandbox.
