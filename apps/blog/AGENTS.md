# blog Agent Guidelines

This document defines app-specific rules for `apps/blog`.

## Rules

- MUST keep the app SSR-only using `remix/component/server` rendering (`renderToString`) and HTML responses.
- MUST keep the Worker entry point in `bootstrap/worker.ts` and router creation in `createWebRouter()` in `app/initializers/router.tsx`.
- MUST map every route through `lazy()` from `@sdxc/lazy-route`, so a cold isolate imports the controllers it serves rather than the whole route table. A new route added with a static import silently puts its module back on every cold start.
- MUST pass a CMS route's guards as `lazy()`'s second argument (`CMS_GUARDS` / `CMS_WRITE_GUARDS`), never as a `middleware` field wrapping the loader: a stand-in is an object, not a function, so it cannot be an action object's `handler`.
- MUST read and write data through `ctx.models` (the `@sdxc/data-model` models in `app/models/`, published by the `models()` middleware in requests and jobs), never ad-hoc DB queries in controllers. Logic that spans post types lives in `app/services/posts.ts` and takes `ctx.models`; a pure rule over post values lives in `app/models/post-values.ts`, which no model imports back.
- MUST read anything that varies by post kind — stored type, `kind:` names, topic and permalink, index emoji and labels, ActivityPub object type — from the registry in `app/models/kinds.ts`, never from a list of kinds of its own; a new kind is one registry entry plus the code that genuinely treats it differently.
- MUST serve a kind's listing as its topic through the shared topic controller, never a controller or view of its own: the kind's topic row is seeded by migration (query `kind:<name>` in the form `PostSearch.canonical` writes, built-in through the registry's `topic` slug), its page is `<topic>: get("/<topic>")` in `routes/web.ts` mapped with `router.map(routes.<topic>, kindTopic("<topic>"))`, and its feeds answer at `/<topic>.rss`, `.atom` and `.json` through the `topic` routes in `routes/rss.ts`, `atom.ts` and `json-feed.ts` with no route of their own. A kind whose rows need their own look adds a case to `TopicPost` in `app/services/topics.ts` and to `TopicViewModel`; otherwise it lists as an activity row.
- MUST store a topic's query only through `ctx.models.topics`, which canonicalizes it, and look a topic up by query with `findByQuery`/`findForTags`, never by comparing raw query text.
- MUST write a post through its type's model (`ctx.models.articles`, `tutorials`, `notes`, `tils`, `likes`, `glossary`, `releases`), whose callbacks keep the post's search document current; a delete is `tombstone(id)`, which every read then skips through the base model's default scope.
- MUST treat post publish state as:
  - `published_at === null` => published
  - `published_at` in the past => published
  - `published_at` in the future => preview
- MUST serve in `app/http/controllers/post.tsx` only the kinds whose registry entry has `permalink: "page"` (articles, tutorials, notes, TILs and releases); any other `postType` must return 404.
- MUST keep DB-facing fields in `snake_case` (`author_id`, `published_at`, `created_at`, etc.).
- MUST style every component and view with `@sdxc/u` utility mixins in a `mix` array, not `css({ ... })` objects; `u.raw({ ... })` is the only escape hatch, for properties the package has no utility for.
- MUST express every length through the shared scales: spacing as a scale multiple (`u.p(4)`, `u.gap(2)`), radius as a named token (`u.rounded("lg")`), and font size as a named step (`u.text("sm")`). Off-scale one-off values (`0.45rem`, `0.7rem`, `1.05rem`, `borderRadius: "clamp(...)"`) are not acceptable, even to preserve an existing look.
- MUST express color through the `@sdxc/u` color utilities against the five semantic tones — `neutral`, `brand`, `success`, `warning`, `danger` — as in `u.bg("brand.tint")` / `u.fg("neutral.emphasis")` / `u.border({ width: 1, color: "neutral" })`. Never hand-write a `var(--ui-*)` string in a component.
- MUST reach for a `@sdxc/ui` component before hand-styling markup that the catalog already covers (`Button`, `LinkButton`, `Input`, `Select`, `TextArea`, `Label`, `Form`, `Card`, `Badge`, `Heading`, `Link`, `NavLink`, `Table`, `Modal`, `Typeset`, …), and MUST render every one as JSX, never call it as a plain function.
- MUST keep `resources/css/colors.css` limited to the raw `--ui-color-{tone}-{50..950}` palette scales and the `--ui-font-*` overrides; the semantic `--ui-{tone}-*` layer comes from `@sdxc/ui/theme.css` and MUST NOT be redeclared here.
- MUST assemble the `<html>`/`<head>`/`<body>` shell only in `resources/layouts/document.tsx`; page shells (`blog.tsx`, `cms.tsx`) compose it and contribute their own chrome. The stylesheet order (reset, app palette, theme, then page stylesheets), the `<title>`/meta tags, and the client entry script live there and nowhere else, so a change lands once.
- MUST keep every link and form a full document navigation: `bootstrap/browser.ts` stops the runtime's `navigate` listener before `run()`, and that listener MUST NOT be re-enabled without re-testing navigation on Safari. Soft navigation made navigating out of a post flash unstyled there: the runtime keeps every generated atomic rule in one constructed `adoptedStyleSheets` entry and releases the rules the incoming page doesn't use (57 of 145 leaving a post), which Safari repaints during. Keying the head children, serving every stylesheet on every page, and wrapping the swap in a view transition all failed to fix it. The document shell loads the entry as `<script type="module" async>` plus a matching `modulepreload` — `async`, never a deferred plain module script, or a late-arriving frame template waits on the slowest frame on the page.
- MUST put every hydrated component (`clientEntry()`) in its own file under `resources/components/`, declaring its module path as `/resources/components/<file>.tsx#<Export>` (the key `loadModule` looks up), with `type` props since they are serialized. A public page MUST work without it: the island adds behavior to server-rendered markup that already does the job (the search dialog is a plain `GET` form before its islands load).
- MUST resolve a server-rendered `<Frame>` through `ctx.router.fetch()` (as `render()` from `remix/middleware/render` does), never a network `fetch()` of the page's own URL, which leaves the frame empty in production.
- MUST link the document's stylesheets and client entry through `ctx.assets`, which the router's `assets()` middleware (`@sdxc/assets-middleware`) resolves through `assetResolver` in `app/initializers/assets.ts` from the asset manifest `@pitlane/vite-plugin-remix` writes; `viewRenderer()` hands it to every view as the `assets` prop, and the view passes it to its layout and on to `resources/layouts/document.tsx`: a build hashes every file, so a hand-written `/assets/...` URL or a `?url` stylesheet import names a file the next build renames. `public/_headers` serves everything under `/assets/` with `Cache-Control: public, max-age=31536000, immutable`, so a browser keeps each hashed file for a year; a hand-placed file in `public/` stays outside `/assets/`, where it is revalidated. A stylesheet joins by a side-effect `import "….css"` in `resources/layouts/document.tsx`, in cascade order.
- MUST keep the `bootstrap/browser.ts` glob to `resources/components/`, where the islands live: a layout or view in the client bundle compiles its stylesheets a second time, and that copy differs from the server's by vendor prefixes, so every page would link both.
- MUST keep code-block syntax colors in `resources/css/highlight.css` as a dedicated theme (not a flat reuse of generic UI text colors), while its chrome (surface, border, gutter, selection) derives from the app's palette scales. The file declares the `--highlight-*` properties that `@sdxc/highlight/styles.css` paints each token type from; the selectors themselves belong to the package.
- MUST ensure changes pass `bunx tsc -p apps/blog/tsconfig.json`.
- MUST use namespaces for types only; no runtime values, functions, or classes inside namespaces.
- MUST receive `ctx` as a handler argument in `app/http/controllers/**/*` (actions, handlers, and inline middleware callbacks) and use that value directly.
- MUST read the database in HTTP handlers from `ctx.db`, published by `database()` from `@sdxc/database-middleware` in the router, and in job handlers from the same `ctx.db`, published by its `./jobs` entry in the dispatcher.
- MUST keep Cloudflare/environment typing declarations in `config/*.d.ts` (outside `app/`) and include them in app TS config.
- MUST derive production mode in `bootstrap/worker.ts` from runtime request/environment signals, not `import.meta.env.PROD`.

- MUST serve every ActivityPub URL through `ctx.activityPub` (the `Federation` that `createFederation` in `app/services/activitypub.ts` builds and the `activityPub` middleware publishes): `/activitypub/*` answers `ctx.activityPub.fetch(ctx.request)`, and a page that also has an ActivityStreams form answers `ctx.activityPub.respond(...)` before any `ctx.cache(...)` declaration.
- MUST keep every negotiated variant of a URL other than its HTML out of the edge cache (`NEGOTIATED_ACTIVITY` for ActivityStreams, no `ctx.cache` for Markdown picked from `Accept`): Workers Cache keys an entry by URL and serves a hit without running the Worker, so a stored variant reaches every client of that URL.
- MUST enqueue `jobs.activityPub.publish` with `changedAt` wherever `jobs.webmentions.send` is enqueued for a post, so followers see every create, edit and delete.
- MUST check a note's or TIL's content with `checkShort()` from `app/services/share.ts` before saving it, re-rendering the form with 422 when it fails: the text shared on X is the content made plain by `shortContent()`, every link a bare URL weighing 23, plus the permalink, and a saved post's text must fit X. A note's slug comes from `notes.nextSlug()` on create and never changes, since followers hold its permalink.
- MUST NOT change `ACTOR_ID`, `INBOX_ID` or the other ids in `config/activitypub.ts`, nor the post permalinks they federate under: followers' servers cache them, and a change orphans every follower.

- SHOULD keep controller logic small and move reusable data transforms to models or helpers.
- SHOULD keep color and typography changes consistent with the black, emerald, and silver style: the `neutral` scale is a near-achromatic cool silver (hue 250) whose dark end supplies the black, while `brand` is a blue-leaning emerald (hue 162) running near the sRGB ceiling — restraint belongs to the neutrals, not to brand, which is mostly link text and goes dusty grey if desaturated.
- MUST keep every chroma in `resources/css/colors.css` inside the sRGB gamut for its own lightness, and verify it rather than eyeballing it: a chroma the gamut cannot hold does not fail loudly, it silently renders as a different lightness and hue, which flattens adjacent steps into the same color. The ceiling collapses hardest toward emerald at mid lightness, toward yellow at low lightness, and toward red at high lightness, so `brand`, `warning`, and `danger` are all ceiling-pinned across part of their range.
- SHOULD validate route params early and return `notFound("<h1>404 Not Found</h1>")` on invalid routes.
- SHOULD prefer a semantic tone (`u.fg("neutral.muted")`) over a raw palette step (`u.bg("color.neutral.200")`) in component styles.
- SHOULD reach for the `success` / `warning` / `danger` tones for status and destructive affordances rather than overloading `brand`.
- SHOULD keep `/colors` route updated when tokens are added/removed.
- SHOULD narrow unknown values with type guards, schema validation, or explicit interfaces instead of unsafe assertions.
- SHOULD construct expensive middleware dependencies once (module-level cache/factory), not per request, unless request-scoped behavior is required.
- SHOULD prefer batched DB queries over per-id fanout (`Promise.all` N+1 patterns), especially in feed/rss/sitemap paths.

- MAY add new semantic UI tokens if needed for accessibility or interaction states.
- MAY add small helper utilities for repeated publish/preview logic.
- MAY extend `highlight.css` token tuning when readability regresses for specific languages (TS/JSX/shell).

- MUST NOT reintroduce support for non-public post types in `app/http/controllers/post.tsx` without explicit product direction.
- MUST NOT mark items with `published_at === null` as preview.
- MUST NOT use direct `#hex` colors, or any raw color literal, in `resources/**/*.tsx`.
- MUST NOT hoist a `mix` array or a style object to a module-level constant; write `mix` inline at the call site and accept the repetition, extracting a Handle-pattern component instead when markup genuinely repeats.
- MUST NOT reintroduce app-local copies of components the design system already ships (button, input, select, modal).
- MUST NOT bypass `@sdxc/markdown` for markdown parsing, or `@sdxc/markdown/remix` for rendering one.
- MUST NOT use `as any` anywhere in this app (`apps/blog/**/*`), including tests, scripts, controllers, middleware, repositories, views, and config files.
- MUST NOT call `getContext()` inside controllers when `ctx` is available.

- SHOULD NOT add component-specific color tokens when an existing semantic token can represent the same purpose.
- SHOULD NOT introduce client hydration requirements for public pages; an island enhances markup that already works.
- SHOULD NOT duplicate schema/table definitions that already exist in `database/schema`.

- MAY NOT change established URL structures (`/articles/:slug`, `/tutorials/:slug`, `/bookmarks`, `/colors`) without explicit request.

### Documentation

- MUST write JSDoc comments for every exported class, function, method, variable, type, interface, and constant in this app.
- MUST write JSDoc comments for non-exported, non-private module symbols when they are part of a file's behavior contract (helpers, mappers, normalizers, comparators, etc.).
- MUST write JSDoc comments for every non-private member of exported classes (including static members, instance methods, getters/setters, and constructor when present).
- MUST write JSDoc comments for inline controller callbacks (middleware callbacks, action handlers, and route handlers) inside controller definitions.
- MUST make JSDoc describe the exported symbol behavior/purpose, never the export mechanics (for example, avoid comments like "Exports the module default value.").
- MUST make JSDoc explain intent and contract (the why/guarantee), not only restate syntax or obvious code behavior.
- MUST document non-obvious behavior and invariants when relevant (fallbacks, ordering assumptions, publish/preview semantics, normalization rules, nullability contracts, redirect/404 behavior).
- MUST keep JSDoc descriptions short and focused (1 to 3 lines when a description is needed).
- MUST keep JSDoc examples hyper-focused and inline (no fenced Markdown code blocks inside `@example`).

- MAY include JSDoc `@param` tags with concise descriptions for each parameter when there are parameters.
- MAY include JSDoc `@returns` tags with concise descriptions when there's a return value.
- MAY include JSDoc `@template` tags with concise descriptions when there are generic type parameters.
- MAY include up to 3 JSDoc `@example` tags for practical usage snippets.

- SHOULD use `@param` and `@returns` on handlers/model methods where request context, side effects, or response contracts are not obvious.
- SHOULD document edge-case behavior (empty inputs, invalid params, missing records, legacy data shapes) when a symbol intentionally handles those cases.

- MUST NOT use placeholder or template wording in JSDoc (for example: "Defines ...", "Represents ...", or "Handles ..." without meaningful contract detail).
- MUST NOT duplicate type names or signatures in prose when that adds no new information.

## Reference Files

- Routing and mapping
  - `routes/web.ts`
  - `app/initializers/router.tsx`
  - `app/http/middleware/view-renderer.tsx` (the `ctx.render` controllers reach)
- Public controllers
  - `app/http/controllers/feed.tsx`
  - `app/http/controllers/topic.tsx` (every kind's listing and every author's topic)
  - `app/http/controllers/topics.tsx`
  - `app/http/controllers/post.tsx`
  - `app/http/controllers/colors.tsx`
- UI components
  - `resources/layouts/document.tsx`
  - `resources/layouts/blog.tsx`
  - `resources/layouts/cms.tsx`
- Client islands
  - `bootstrap/browser.ts`
  - `resources/components/search-keys.ts`
  - `resources/components/search-box.tsx`
- Styling system
  - `resources/css/colors.css`
  - `resources/css/highlight.css`
  - `packages/u/README.md` (utility mixin catalog and the scale contract)
  - `packages/ui/README.md` (component catalog)
  - `packages/ui/src/theme.css` (the semantic `--ui-*` layer this app's palette feeds)
- Data layer
  - `database/schema/index.ts`
  - `app/models/index.ts` (the registry `ctx.models` binds)
  - `app/models/posts.ts` (the base model every post type extends)
  - `app/models/articles.ts`, `app/models/tutorials.ts`, `app/models/likes.ts`, `app/models/glossary.ts`, `app/models/releases.ts`
  - `app/models/post-values.ts` (publish state, ordering, bookmark URLs, tutorial tags)
  - `app/models/followers.ts` (the ActivityPub followers, and the store the federation takes)
  - `app/models/kinds.ts` (the post kind registry)
  - `app/models/topics.ts` (saved searches; a kind's topic is built in)
  - `app/services/topics.ts` (a topic's query and the posts behind its matches)
  - `app/services/posts.ts` (reads across post types)
  - `app/models/feed.ts`, `app/models/search.ts`, `app/models/redirect.ts` (stores outside the data-model registry)
- Federation
  - `app/services/activitypub.ts`
  - `app/services/federated-posts.ts`
  - `app/jobs/activitypub/process.ts`
  - `app/jobs/activitypub/publish.ts`
  - `config/activitypub.ts`
  - `packages/activitypub/README.md`
- Markdown integration
  - `packages/markdown/src/index.ts`
  - `packages/markdown/src/remix/index.tsx`
