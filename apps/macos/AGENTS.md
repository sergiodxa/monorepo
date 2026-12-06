# macos Agents Guidelines

A notes app built with `@sdxc/desktop`: a native macOS window that runs a Remix 3 router inside
WebKit. It is not a Worker.

## Rules

- MUST keep the Remix app in the usual folders (`routes/`, `app/`, `resources/`, `bootstrap/`).
  `bootstrap/server.ts` is the script the hidden web view runs and `bootstrap/browser.ts` the
  one the window runs; neither is a Worker entry.
- MUST map routes through `lazy()`; the build splits the server bundle so each controller is a
  chunk the hidden view loads on first use.
- MUST keep state in the storage `createWebRouter` receives, which is the hidden view's
  `localStorage` in the window and a fresh memory storage in tests.
- MUST build with `bun run build` from this directory (or `bun run --filter @apps/macos build`
  from the repo root), and check a change to the shell with `bun run smoke`, which drives the
  built window and exits non-zero on failure. CI never compiles the app.
- MUST change how the shell works in `packages/desktop`, never by adding host code here.
- MUST NOT add `cloudflare.config.ts`, a Worker binding, or an `sdxc deploy`. There is
  nothing to deploy.

## Reference Files

| Concern                               | File                            |
| ------------------------------------- | ------------------------------- |
| The router, its middleware and routes | `app/initializers/router.tsx`   |
| The script the hidden view runs       | `bootstrap/server.ts`           |
| The island runtime the window runs    | `bootstrap/browser.ts`          |
| Home page and the form action         | `app/http/controllers/home.tsx` |
| The smoke run                         | `app/test/smoke.js`             |
