# sdxc demos

Live demos of invented products built on the `@sdxc` packages. Each case study stays on
[sdxc.dev](https://sdxc.dev/showcase); the demo itself runs here.

Production URL: https://demo.sdxc.dev

## Start

```sh
bun install
sdxc run typegen
bun dev
```

In a fresh clone, copy `.env.example` to `.dev.vars` first. `bun dev` extracts the catalogue
and Delta's git history, then serves the demos at http://localhost:3008.
Run `sdxc run typegen` again whenever you change a binding in `cloudflare.config.ts`.

## Everyday commands

```sh
bun check                                  # format, lint and types, from the repo root
bun scripts/extract-delta.ts               # rewrite Delta's history documents
```

Tests run from the repository root with `vp test run --project sdxc-demos`.

## Cloudflare Services

Configured in `cloudflare.config.ts` and deployed with the `cf` CLI.

| Service          | Binding                      | Purpose                                                                |
| ---------------- | ---------------------------- | ---------------------------------------------------------------------- |
| KV               | `CACHE`                      | Holds the burst block flag. A missing key means demos answer as usual. |
| Assets           | `ASSETS`                     | The demos' own static files, such as generated art under `/demos/`.    |
| Version metadata | `CF_VERSION_METADATA`        | The deployed version `/health` reports.                                |
| Secret           | `CLOUDFLARE_ANALYTICS_TOKEN` | Reads `workersInvocationsAdaptive` for this script.                    |

- **Custom domain** `demo.sdxc.dev`.
- **Cron** `*/15 * * * *` reads the last fifteen minutes of invocations. Crossing 8,000
  requests writes the block flag for twenty minutes. A continuing burst extends it to one
  hour, then six hours. The TTL lifts the flag. The cron cannot run if the account spending
  limit has already stopped Workers.
- Every request reaches the Worker, so a blocked host answers `503` before a demo renders.

Observability is enabled, with traces head-sampled at 10%.

## Features

- **One address per demo.** `/:slug` serves a landing, a docs site, an app, a blog or a
  personal site. Frames, streams and files sit under that path.
- **The bare host redirects** to `https://sdxc.dev/showcase?kind=demo`.
- **Crawlers are asked to leave.** `robots.txt` is `Disallow: /`.
- **A blog demo is a folder of Markdown posts.** `resources/views/demo-blogs/<slug>/index.tsx`
  declares the blog and draws its pages.

## Routes

| Route              | Description                                    |
| ------------------ | ---------------------------------------------- |
| `/`                | Redirects to the showcase of demos on sdxc.dev |
| `/:slug`           | The demo itself                                |
| `/:slug/frames/*`  | One fragment of a demo screen                  |
| `/:slug/streams/*` | A streamed part of a demo app                  |
| `/:slug/files/*`   | A file a demo app offers                       |
| `/media/*`         | Demo video clips, with byte ranges             |
| `/health`          | Whether the Worker answers                     |
| `/robots.txt`      | Asks crawlers to leave the host alone          |

## Scripts

| Script      | Description                                                                  |
| ----------- | ---------------------------------------------------------------------------- |
| `dev`       | Extract the catalogue and Delta's history, then start the development server |
| `build`     | Extract, then build for production                                           |
| `catalogue` | Extract the catalogue alone                                                  |
| `delta`     | Extract Delta's git history alone                                            |
| `start`     | Preview the production build                                                 |
| `cli`       | The app's command line, which `sdxc run` starts                              |
| `typecheck` | Type check the app with `tsc`                                                |

## Deployment

```bash
sdxc deploy --skip migrate
```

Set `CLOUDFLARE_ANALYTICS_TOKEN` with `cf workers secrets update` before the first deploy
that declares it. Attach `demo.sdxc.dev` as the custom domain. The app has no database.

## Environment Variables

See `.env.example`.
