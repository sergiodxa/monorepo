# ADR-008: Every Package Gets Its Own Site Under `/pkg/<name>`

## Status

**Accepted** - 2026-12-07, implemented 2026-12-07

## Background

sdxc.dev has one sidebar for every guide. It held 267 guides in 24 frontmatter sections when
`@sdxc/desktop` started getting one guide per native macOS module: 48 more, beside the 18 desktop
guides already there. A sidebar of 300+ entries routes nobody, and most of those new guides are
about one package only.

`@sdxc/u` and `@sdxc/ui` already escaped the shared sidebar: each draws its own tree under
`/api/u` and `/api/ui`, because a catalogue of hundreds of pages is a site, not a page. This ADR
gives every package that shape.

## Context

- **Routes today.** `/docs/*slug` serves a guide from `resources/docs/**/*.md`; `/api/:name` serves
  a package's README; `/api/u/:utility`, `/api/ui/:component`, `/api/ui/:subpath/:slug`,
  `/api/icons` and `/api/icons/:icon` serve the catalogues; each has a `.md` twin.
- **Placement.** A guide's sidebar section comes from its frontmatter `section`; its URL comes from
  its path. `listGuides()` in `app/services/docs.ts` groups them, and `app/services/navigation.ts`
  builds the four sidebars (guides, packages, u, ui).
- **Who reads the guide list.** About a dozen modules build `routes.docs.show.href({ slug })`
  themselves: the hub, the guide page, the Markdown twin, search, `llms.txt`, the sitemap, the
  feed, the MCP `guide` resource, `listGuidesAbout` on package pages, the contact page and the
  changelog.
- **How guides map to packages.** Counting each guide's `@sdxc/*` imports (leaving out helpers such
  as `result`, `http`, `validate`): `desktop` 18 (+48 macOS APIs), `kit` 32 (the `sdxc` command;
  most import nothing), `novel` 16, `markdown` 9, every other package 5 or fewer. More than 100
  guides import three or more packages: most guides are tasks that span the collection.
- **Every README has a `## API` heading** (154 of 154), so the API section can be cut out of any
  README without per-package configuration.
- **The root is taken.** Eight package directories (`search`, `mcp`, `health`, `webhooks`, `robots`,
  `sitemap`, `rss`, `icons`) already match a top-level route, so packages cannot live at `/<name>`.

## Decision

### Every package has a site under `/pkg/<name>`

| URL                         | Page                                                    |
| --------------------------- | ------------------------------------------------------- |
| `/pkg`                      | Every package, grouped by the taxonomy (today's `/api`) |
| `/pkg/<name>`               | The package's entry page                                |
| `/pkg/<name>/<kind>`        | The list of one kind of content                         |
| `/pkg/<name>/<kind>/<slug>` | One item of that kind                                   |
| `/pkg/<name>/api`           | The README's `## API` section, and only that section    |

Every page answers as Markdown too, through a `.md` suffix or a request sent with
`Accept: text/markdown`; a negotiated page answers with `Vary: Accept`, and `app/http/caching.ts`
keys its cached copy on the representation.

The kinds are:

| Kind                                          | Packages              |
| --------------------------------------------- | --------------------- |
| `guides`                                      | every package         |
| `utilities`                                   | `u`                   |
| `components`                                  | `ui`                  |
| `mixins`, `behaviors`, `animations`, `styles` | `ui`, one per subpath |
| `gallery`                                     | `icons`               |

A kind segment names what its entries are, so `guides/<slug>` and `components/<slug>` can never
collide. `gallery` is the one segment naming a page instead: icons have no pages of their own,
and an icon opens in a dialog over the gallery.

### Examples

- **desktop**: `/pkg/desktop`, `/pkg/desktop/guides`, `/pkg/desktop/guides/first-app`,
  `/pkg/desktop/guides/menus-and-shortcuts`, `/pkg/desktop/guides/macos/ai`, `/pkg/desktop/api`.
  The macOS API guides keep a `macos/` segment: it matches the import path
  (`@sdxc/desktop/macos/files`) and keeps them apart from topic guides of the same name
  (`guides/files` and `guides/macos/files` both exist).
- **u**: `/pkg/u`, `/pkg/u/utilities`, `/pkg/u/utilities/stack`, `/pkg/u/api`.
- **ui**: `/pkg/ui`, `/pkg/ui/components`, `/pkg/ui/components/<component>`,
  `/pkg/ui/mixins/<slug>` (and `behaviors`, `animations`, `styles`), `/pkg/ui/api`. Theming and
  every namespace's Foundations page become guides: `/pkg/ui/guides/theming`,
  `/pkg/ui/guides/foundations`, `/pkg/ui/guides/blog-foundations`.
- **icons**: `/pkg/icons`, `/pkg/icons/gallery?q=arrow`, `/pkg/icons/api`.
- **jwt** (no guides of its own yet): `/pkg/jwt`, `/pkg/jwt/guides` (listing the cross-package
  guides that use it), `/pkg/jwt/api`.

### The entry page is written for the package

`/pkg/<name>` is a hub like `/docs`, for one package: where to start, its sections and what it
gives a reader. It is not the README. It opens with a hero that fills the viewport below the
header; scrolling snaps once from the hero into the hub (`scroll-snap-type: y proximity`, CSS
only), and never between sections, so find-in-page and anchors work normally. On phones and under
`prefers-reduced-motion` the hero is shorter and nothing snaps.

The hero and hub are generated from the package's manifest and guides (name, description, install
line, sections, how many guides and applications use it), so all 154 packages get one without
writing copy. A package gets hand-written entry copy in `resources/pkg/<name>/index.md` when it
earns it, `desktop` first.

### Guides belong to one place

- A guide whose subject is one package lives in that package's site, as
  `resources/pkg/<name>/**/*.md`. The folder names the package and the URL; frontmatter keeps
  `section` and `order`, and gains an optional `group: { title, order }` for collapsible groups
  inside a section (the six macOS API groups).
- A guide that spans packages stays at `/docs/<slug>`. `/docs` holds only those guides and lists no
  package site.
- A package's `guides` list shows its own guides, then "Guides that use @sdxc/<name>", which link to
  their `/docs` URLs rather than copying them, so each guide has one canonical URL.

### One registry builds every link

- A `PackageSite` registry names each package's kinds and how to list them. `guideHref(guide)`
  returns `/docs/<slug>` or `/pkg/<name>/guides/<slug>`, and every reader of the guide list
  (search, `llms.txt`, the sitemap, the feed, MCP, the hub, the pager) calls it instead of
  building `routes.docs.show.href` itself.
- `listGuides(site)` and `buildGuidesNav(site)` take the site. A package's sidebar is its entry
  page, its guides by section and group, its catalogue kinds, then API.

### Old addresses redirect

Every old address answers a permanent redirect, the query string kept:

| Old                                       | New                                    |
| ----------------------------------------- | -------------------------------------- |
| `/api`                                    | `/pkg`                                 |
| `/api/<name>`                             | `/pkg/<name>`                          |
| `/api/u/<utility>`                        | `/pkg/u/utilities/<utility>`           |
| `/api/ui/theming`, `/api/ui/*foundations` | `/pkg/ui/guides/…`                     |
| `/api/ui/<component>`                     | `/pkg/ui/components/<component>`       |
| `/api/ui/<subpath>/<slug>`                | `/pkg/ui/<subpath>/<slug>`             |
| `/api/icons`                              | `/pkg/icons/gallery`                   |
| `/api/icons/<icon>`                       | `/pkg/icons/gallery?q=<icon>`          |
| `/docs/desktop-apps/<slug>`               | `/pkg/desktop/guides/<slug>`           |
| `/docs/macos-apis/<module>`               | `/pkg/desktop/guides/macos/<module>`   |
| `/docs/sdxc/<slug>`                       | `/pkg/kit/guides/<slug>`               |
| `/docs/visual-novels/<slug>`              | `/pkg/novel/guides/<slug>`             |
| `/docs/packages/*`                        | its `/pkg` target directly, in one hop |
| each `.md` twin of the above              | the same target with `.md`             |

A fragment never reaches the server, so `/api/<name>#<anchor>` lands on the entry page rather than
on the API section. The entry page carries a small script that forwards an anchor belonging to the
API section to `/pkg/<name>/api#<anchor>`.

`/frames/*`, `/llms.txt`, `/sitemap.xml`, `/rss.xml`, `/search`, `/search.json` and `/mcp` keep
their URLs; what they list moves to the new addresses.

### Search and machine-readable surfaces

- One search index still serves everything. A result's breadcrumb names its site
  (`@sdxc/desktop › macOS APIs`); an icon result links to `/pkg/icons/gallery?q=<name>`.
- `llms.txt` gets a heading per package site. The sitemap and feed list the new URLs, and drop the
  per-icon pages.
- The MCP `guide` resource's URIs become the guides' new `.md` URLs.

## Consequences

### Positive

- The 48 macOS API guides read in a desktop sidebar of their own, and the global `/docs` sidebar
  shrinks to the cross-package tasks.
- Every package, catalogue or not, has the same shape: an entry page, lists, items, API.
- A new kind of content is a new segment under the package, with no slug collisions to police.

### Negative

- Every package URL and about a hundred guide URLs change; search engines re-index through the
  redirects, and old `/api/<name>#<anchor>` links depend on the entry page's script.
- Icon pages go away: an icon is reachable only as a dialog over the gallery.
- A package with no guides of its own has a thin `guides` list until guides are written for it.

### Neutral

- Guide prose does not change: files move, frontmatter gains an optional `group`, and links to
  `/api/…` and moved `/docs/…` pages are rewritten to the new URLs in the same step, so no page
  links through a redirect.

## Implementation Plan

1. **The shared mechanism.** `/pkg` routes and their `.md`/`Accept` twins, the `PackageSite`
   registry, `guideHref`, sidebars, redirects, and every reader of the guide list switched to it,
   with tests that every old URL redirects and every listed URL answers. The `u`, `ui` and `icons`
   catalogues move in this step, since their routes move.
2. **desktop.** Move `resources/docs/desktop-apps/` and `macos-apis/` to `resources/pkg/desktop/`,
   once no agent is still writing in `macos-apis/`; add the `group` frontmatter and the entry copy.
3. **kit**, then **novel**, then **markdown**: move their guides the same way.
4. Every other package needs no move: its site comes from its README and the guides that use it.
5. Update `apps/sdxc-site/AGENTS.md` (the sidebars, Markdown twins and guide-location rules) and
   the `docs-pages` guidance this changes.

## Alternatives Considered

- **A docs area only for packages with ten or more guides** (desktop, kit, novel). Rejected for
  one shape across every package.
- **Packages at `/<name>`.** Eight package names already collide with site routes.
- **Keeping the README as the landing page**, or splitting it into `/reference`. Rejected: the
  entry page routes a reader like a hub, and `/api` holds the README's API section.
- **`/pkg/<name>/docs/<slug>` with catalogue guides under `docs/guides/`.** Rejected for
  inconsistency between catalogue and other packages; a kind segment per content type is uniform.
