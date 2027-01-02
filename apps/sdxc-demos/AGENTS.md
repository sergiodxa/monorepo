# AGENTS.md — sdxc-demos

Instructions for working in this app. The root `AGENTS.md` still applies; this file
covers what is specific to the demo host.

## What this app is

Live demos of invented products built on the `@sdxc` packages. Each case study stays on
sdxc.dev; the demo itself runs at `https://demo.sdxc.dev/:slug`. Nothing here is behind a
login.

## Things that cannot change

- **`demo.sdxc.dev`** is the custom domain declared in `cloudflare.config.ts`. A deploy
  that drops it takes that address offline.
- **Every request reaches the Worker.** `assets.runWorkerFirst` is `true`, so the burst
  flag can answer `503` before a demo or one of its pictures is served.
- **The burst flag lives in KV.** Isolates cannot count a burst. The fifteen-minute cron
  reads `workersInvocationsAdaptive` and writes or extends `blocked`.

## Rules

- **One address per demo.** `/:slug` serves a landing, a docs site, an app, a blog or a
  personal site. Frames, streams and files sit under that path. `/health`, `/robots.txt`
  and `/media/*` are mapped first so a slug cannot swallow them.
- **Keep crawlers out.** `robots.txt` is `Disallow: /`. Demo pages send `noindex`.
- **The bare host redirects** to `https://sdxc.dev/showcase?kind=demo`.
- **Delta's history is extracted at build time.** `scripts/extract-delta.ts` needs a full
  git clone; a shallow checkout writes empty history documents.
- **Capture screenshots from this origin.** Showcase shots of a demo open
  `DEMOS_ORIGIN`, or `http://localhost:3008` while this app is running.
