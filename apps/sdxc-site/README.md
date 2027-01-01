# sdxc

Documentation and marketing site for the published `@sdxc/*` packages: what the collection
is, why the packages look alike, and which one to reach for.

Production URL: https://sdxc.dev

## Start

```sh
bun install
sdxc run typegen
bun dev
```

In a fresh clone, copy `.env.example` to `.dev.vars` first. `bun dev` extracts the `@sdxc/u`
and `@sdxc/ui` catalogue from the packages, then serves the site at http://localhost:3007.
Run `sdxc run typegen` again whenever you change a binding in `cloudflare.config.ts`.

## Everyday commands

```sh
sdxc make controller about                 # a page, mapped in routes/web.ts
sdxc make command cache/purge              # then: sdxc run cache purge
sdxc run about                             # the app's name and the versions it runs on
bun run catalogue                          # re-extract the catalogue without restarting
bun check                                  # format, lint and types, from the repo root
```

`sdxc make` writes the file where it belongs with a test beside it, and maps it so it works
right away. `sdxc doctor` also runs `.config/sdxc/checks/guides-match-cli.ts`, which checks
every `sdxc …` line the guides show against the CLI in this checkout: a line the CLI refuses
fails, and a command or flag no guide in `resources/docs/sdxc/` shows is a warning. Tests run from the repository root with `vp test run --project sdxc-site`.

## Cloudflare Services

Configured in `cloudflare.config.ts` and deployed with the `cf` CLI.

- **KV** (`CACHE`) holds what the site reads back from GitHub: the changelog and the
  sponsor roster, current and past. Every other page renders from files in the deployed
  bundle.
- **Webhook** (`POST /webhooks/sponsors`) refreshes the sponsor roster into KV whenever
  GitHub reports a sponsorship change, so `/sponsors` never waits on GitHub. The hook is
  created on the GitHub Sponsors dashboard with the `GITHUB_SPONSORS_WEBHOOK_SECRET` secret
  as its secret and `application/json` as its content type.
- **Cron** (`0 5 * * 1`, Mondays) refreshes the roster too, catching a missed delivery.
- **Custom domain** `sdxc.dev`; `sdxc.sergiodxa.com` stays attached and permanently redirects
  page reads to the same path on `sdxc.dev`.
- **Web Analytics** loads the Cloudflare Insights beacon from the document layout, using the
  `sdxc.dev` site token already registered in the account. In the dashboard, set that site to
  "Enable with JS Snippet installation" so the edge does not also inject a second beacon.

Observability is enabled, with traces head-sampled at 10%.

## Features

- **The landing page is a markdown file.** `resources/content/home.md` holds the whole
  pitch, written in a small tag vocabulary — `hero`, `section-block`, `split`, `stats`,
  `actions`, `feature-grid`, `code-tabs`, `package-groups`, `note` — whose components live
  in `resources/components/`. Editing the copy is editing that one file.
- **Every band sits in one frame.** Each section draws a rule across the page, dashed rails
  down both sides of the content column and a marker where they meet, so the page reads as
  one frame the sections are set into. The frame is `resources/components/band.tsx`.
- **Every tag has an attribute schema**, so a mistyped attribute is a parse error
  carrying the line it sits on rather than a section that renders blank.
- **The package list comes from the workspace.** Names and descriptions are read from
  `packages/*/package.json` at build time and grouped by the taxonomy in
  `resources/content/groups.ts`, so a newly published package appears here the day it
  ships and a stale description is impossible.
- **The counts are counted.** `{% $packageCount %}` and its siblings resolve from the
  same manifests, so a sentence about the collection cannot drift from it.
- **Code blocks are highlighted server-side** by the `@sdxc/highlight` walk visitor,
  which returns tokens rather than markup.
- **A demo burst is shed.** When one isolate sees more than 40 demo requests in 10 seconds,
  those demo addresses answer `503` for five minutes, before the router renders. The showcase
  pages and the rest of the site keep serving. See
  [ADR-009](../../docs/adr/sdxc-site/ADR-009-shed-demo-bursts.md).
- **Almost no first-party JavaScript.** Pages are server-rendered HTML; the tab strip is
  CSS-only and the sidebar collapses through a checkbox, so the islands are the copy button,
  which needs script to reach the clipboard, the search box, which reloads the search dialog's
  frame as the reader types (the dialog's trigger is a plain link to `/search`, which works
  without it), and the option-group sync, which records a switch and carries it to the other strips on the
  page.
- **A tab strip can name the choice it offers.** Every strip naming the same group — the
  install commands all name `package-manager` — shares one selection, kept in a single cookie
  and read while the page renders, so the manager a reader picked is the one the server draws
  and nothing changes under them after hydration. A strip that names no group is remembered
  nowhere, because two sets of samples are rarely the same question asked twice.
- **Guides are markdown with validated frontmatter.** `resources/docs/**/*.md` carry a
  `title`, `description`, `section` and `order`, which is what the `/docs` sidebar and the
  hub are built from — no page lists another page by hand.
- **A package's reference is its own README.** The same file npm and GitHub show, with
  its links rewritten to site URLs, framed by the install line, subpath exports,
  dependencies and the applications that depend on it, all read from manifests.
- **Documentation pages are cached.** Every input to one is a file in the bundle, so a
  page carries a long `Cache-Control` and a weak `ETag` over the bytes rendered, and a
  client whose copy is current gets a `304`.
- **The showcase holds every demo.** `/showcase` lists the applications and product landings
  in production (`resources/content/apps.ts`) and every demo, `?kind=` narrowing it;
  `/showcase/<slug>` is a case study written as `resources/content/showcase/<slug>.md`, and
  `/showcase/<slug>/demo` is the demo itself. `bun scripts/capture-showcase.ts [slug…]`
  (needs `cwebp`) re-shoots a case study's screenshots in light and dark from a running
  `vp preview` on port 4317 (`SHOWCASE_ORIGIN` points elsewhere, `--scheme=dark` takes one
  scheme), and every old `/demo` address answers a `308` to its new one. It also writes each
  item's `card.png`, the cover its social card draws (`--cards` rewrites only those).
- **A blog demo is a folder of Markdown posts.** `resources/views/demo-blogs/<slug>/index.tsx`
  declares the blog (author, theme, kinds, page size) and draws its pages; its posts are
  `posts/*.md` with front matter. One controller serves every blog the same addresses: a
  mixed feed at the root narrowed by `?type=`, `<kind>/<slug>`, `archive`, `tags`, `search`,
  `about`, `subscribe` and `rss.xml`, so a new blog writes only its own design.
- **Demo HTML is reused at the edge.** Landings, docs sites, blogs and app screens
  use the existing build-keyed Workers Cache: a hit skips rendering the demo, while a miss
  keeps the renderer's stream and frame fallbacks.
  Docs query strings keep search and feedback states distinct; remembered package-manager
  choices remain private to the reader. Missing pages keep their `404` responses, and the
  dev server renders afresh on every request.
- **Fingerprinted assets stay in the browser.** `public/_headers` gives Vite's hashed
  `/assets/*` files `Cache-Control: public, max-age=31536000, immutable`. A new build
  changes the URLs, so repeat visits reuse the files without conditional network requests;
  HTML and stable public URLs keep their own cache policies.

## Routes

| Route                                                                      | Description                                                         |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `/`                                                                        | The landing page                                                    |
| `/docs`                                                                    | The guides hub, routing a reader by intent                          |
| `/docs/<slug>`                                                             | One handwritten guide from `resources/docs`                         |
| `/api`                                                                     | Every published package, grouped and filterable                     |
| `/api/:name`                                                               | One package's README, framed by its manifest's facts                |
| `/api/u`, `/api/u/:utility`                                                | The `@sdxc/u` catalogue and one utility's reference                 |
| `/api/ui`, `/api/ui/:component`                                            | The `@sdxc/ui` catalogue and one component's reference              |
| `/api/ui/:subpath/:slug`                                                   | One mixin, behavior, animation or style recipe                      |
| `/api/u/:utility.md`, `/api/ui/:component.md`, `/api/ui/:subpath/:slug.md` | The markdown twin of any catalogue page                             |
| `/api/icons`                                                               | Every `@sdxc/icons` icon, filtered and restyled by its query string |
| `/api/icons/:icon`, `/api/icons/:icon.md`                                  | One icon's page and its markdown twin                               |
| `/frames/icons/:icon`                                                      | One icon's detail, for the gallery's dialog                         |
| `/docs/packages/*`                                                         | Permanent redirects to the same path under `/api`                   |

Each part draws its own sidebar: the guides under `/docs`, every package but the two
catalogues under `/api`, and one each for `@sdxc/u` and `@sdxc/ui` under their own paths.
The pager steps only through the sidebar of the page being read.

## Scripts

| Script      | Description                                              |
| ----------- | -------------------------------------------------------- |
| `dev`       | Extract the catalogue, then start the development server |
| `build`     | Extract the catalogue, then build for production         |
| `catalogue` | Extract the catalogue alone                              |
| `start`     | Preview the production build                             |
| `cli`       | The app's command line, which `sdxc run` starts          |
| `typecheck` | Type check the app with `tsc`                            |

## Deployment

```bash
sdxc deploy --skip migrate
```

It builds, then uploads the build with `sdxc run deploy` (`cf deploy --prebuilt`). The site
has no database, so there is no migration step. A published release redeploys it from CI
through the Deploy app workflow (`sdxc-site` only); the same workflow also runs on demand.

## Environment Variables

See `.env.example`.
