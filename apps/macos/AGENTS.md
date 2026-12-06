# macos Agents Guidelines

A native macOS window that runs a Remix 3 app inside WebKit. It is not a Worker.

## Rules

- MUST keep the Swift host in `host/` and the Remix app in the usual folders (`routes/`,
  `app/`, `resources/`, `bootstrap/`). `bootstrap/server.ts` is the script the hidden
  web view runs, not a Worker entry.
- MUST map routes in `app/initializers/router.tsx` directly. The shell bundles one script,
  so a `lazy()` import has no second file to load.
- MUST keep the note list in `app/models/notes.ts`. It is process memory. Do not add a
  database, a cookie session or a TCP port to make the demo remember more.
- MUST build the `.app` with `bun run build` from this directory (or
  `bun run --filter @apps/macos build` from the repo root). That script is the one that
  knows how the bundle and the binary fit together.
- MUST NOT add `cloudflare.config.ts`, a Worker binding, or an `sdxc deploy`. There is
  nothing to deploy. `sdxc create` writes a Worker, which this app is not.

## Reference Files

| Concern                                   | File                            |
| ----------------------------------------- | ------------------------------- |
| Swift window, scheme handler, smoke check | `host/Sources/main.swift`       |
| Bundle the script and compile the `.app`  | `scripts/build.sh`              |
| Router the hidden view runs               | `app/initializers/router.tsx`   |
| The function Swift calls                  | `bootstrap/server.ts`           |
| Home page and the form action             | `app/http/controllers/home.tsx` |
