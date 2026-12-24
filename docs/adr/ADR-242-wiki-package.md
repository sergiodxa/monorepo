# ADR-242: Wiki Package

## Status

**Accepted** - 2026-12-24

## Background

Two games in this repository, `dungeon-game` and `civitas`, need a wiki that explains their story,
rules, items, enemies, buildings and maps. A documentation site covers guides and references. A game
wiki needs more: links between pages by name, categories, infoboxes, "what links here", spoilers and
content that follows the game's numbers as they change.

The same need exists outside this repository, so the wiki is a package an app installs, for a site
that is only a wiki and for one that adds a wiki to something else. A previous package with a similar
goal, `@sdxc/blog-engine`, owned its database, login, admin, roles and theme. Its only consumer never
shipped, and it was removed on 2026-09-30.

## Context

### What established tools do

| Tool      | Setup                                                                | Content                   | Design                        |
| --------- | -------------------------------------------------------------------- | ------------------------- | ----------------------------- |
| MediaWiki | Upload PHP files, run a web installer, add its `LocalSettings.php`   | Database, every revision  | Skins in PHP                  |
| WordPress | Upload PHP files, enter the database, create an admin in the browser | Database                  | Themes: PHP templates, blocks |
| Jekyll    | `jekyll new`, `jekyll serve`                                         | Markdown files in folders | Liquid layouts and includes   |

This package takes the working folder with overridable defaults from Jekyll, the template fallback
from WordPress, and red links, categories and full history from MediaWiki.

### What game wikis use

MediaWiki's documentation, a game wiki running on it (Minecraft Wiki) and Wikipedia's current skin were read
for this decision. Fandom refuses automated reading, so what is said of it comes from search summaries.

| Element                                             | Seen on                              | Here                   |
| --------------------------------------------------- | ------------------------------------ | ---------------------- |
| Infobox with several images and grouped rows        | All of them; groups collapse, Fandom | Phase 1                |
| Tabs, notices, collapsible sections, item icons     | Minecraft Wiki                       | Phase 1                |
| Navigation box listing every sibling page           | Minecraft Wiki                       | Phase 2                |
| Sortable tables, "for other uses" lines, sounds     | Minecraft Wiki                       | Phase 2                |
| Tables queried from stored data                     | MediaWiki, with the Cargo extension  | Phase 2, as page lists |
| Light or dark, and page width                       | Wikipedia; themes on Fandom          | Phase 2                |
| Map markers that filter by category                 | Fandom, MediaWiki extensions         | Later                  |
| Page previews when pointing at a link               | MediaWiki, with an extension         | Later                  |
| Uploads, editing one section                        | MediaWiki                            | Phase 4                |
| Talk pages, comments, discussions, blogs, user code | MediaWiki, Fandom                    | Out of scope           |

### Repository pieces this builds on

| Package                         | Used for                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `@sdxc/markdown`                | Parsing pages, `[[wiki links]]`, custom tags, headings, plain text for search |
| `@sdxc/liquid`                  | Theme templates, rendered to Remix components                                 |
| `@sdxc/i18n`                    | Interface messages, typed keys and values                                     |
| `@sdxc/authz`                   | Abilities, roles and the default policy                                       |
| `@sdxc/wysiwyg`, `@sdxc/diff`   | The editor, and comparing revisions                                           |
| `remix/data-table`              | The database store                                                            |
| `@sdxc/search`                  | Search in the database store                                                  |
| `@sdxc/pagination`              | Cursors for every list                                                        |
| `@sdxc/http`                    | Cache policies and validators                                                 |
| `@sdxc/workers-cache`           | Tags and purging, on Cloudflare                                               |
| `@sdxc/ui`, `remix/component`   | The interface                                                                 |
| `@sdxc/auth`, the `r3-auth` app | Login in our own apps; the package depends on neither                         |

### Constraints

- A deployed Worker cannot read the repository's files, so a wiki in files is bundled at build time.
- `db.transaction()` is not atomic on Cloudflare D1, so a save cannot rely on one.
- `router.map()` refuses a route map with nested groups, so each group is mapped separately.
- `@sdxc/liquid` treats template text as trusted code.

## Decision

Add `@sdxc/wiki`. The app supplies pages, users and theme files; the package supplies the routes,
screens, links, search, languages and editor.

### Setup

Everything is configured in one module, `app/initializers/wiki.ts` in our apps:

```ts
import { files, Wiki } from "@sdxc/wiki";
import { en, es } from "@sdxc/wiki/localization";
import { bestiary } from "@sdxc/wiki/theme/bestiary";

export const wiki = new Wiki({
	name: "Dungeon Game Wiki",
	base: "/wiki",
	language: en,
	translations: [es],
	source: files(
		import.meta.glob("../../wiki/content/**/*.md", { query: "?raw", import: "default" }),
		{ language: "en", translations: ["es"] },
	),
	menu: ["Caves", "Forest", "Ruins"],
	theme: bestiary(
		{ accent: "#b45309", logo: "/images/wiki/logo.png" },
		import.meta.glob("../../wiki/theme/*", { query: "?raw", import: "default", eager: true }),
	),
	tags: { "spell-card": { attributes: SPELL_CARD, component: SpellCard } },
	render: renderWiki,
});
```

The app's router then calls `wiki.map(router)`. There is no separate configuration file, because the
initializer would have to import it.

- **`render(context, page, init)`** puts a screen in the app's own HTML document. It receives the title,
  description, language, canonical address, alternates, styles and body. The wiki's styles go before the app's,
  because they declare the order of the cascade layers.
- **`menu`** names the pages every screen links to. A page nobody has written is left out.

Content and theme live in one folder at the app's root, so a wiki moves between apps as a unit:

```text
wiki/
  content/
    home.md
    caves.md
    enemies/skeleton.md
    es/
      caves.md
  theme/
    article.boss.liquid
    theme.css
```

`wiki` joins `APP_ROOT_FOLDERS` in `test/app-layout.ts`, and the layout check of `sdxc doctor`
accepts it. `sdxc create --template wiki` writes a site that is only a wiki, with the same layout,
sample pages in files, and no database or login.

### Pages

A page is Markdown with frontmatter:

```md
---
title: Skeleton
categories: [Enemies, Caves]
aliases: [skeletons]
template: boss
sort: skeleton
icon: /images/skeleton-icon.png
spoiler: false
infobox:
  images:
    - { src: /images/skeleton.png, caption: At rest }
    - { src: /images/skeleton-attack.png, caption: Attacking }
  groups:
    - rows:
        - { id: role, label: Role, value: Rusher }
        - { label: Found in, value: "[[Caves]]" }
    - title: Combat
      collapsed: true
      rows:
        - { id: life, label: Life, value: 1 }
---

The first enemy most adventurers meet. It guards the [[Caves]].
```

- **The file path is the address.** The title is separate, and each alias redirects to the page.
- **`color`** is the page's own accent, so the pages of a place look like that place.
- **`group`** names the category whose pages are its neighbors. A theme shows them as a list, or as links to the
  previous and the next one.
- **`highlight: true`** on an infobox row marks a fact a theme may show large, unless the row is a spoiler.
- **`sort`** overrides the title in alphabetical lists, for languages such as Japanese whose
  characters do not show their reading.
- **An infobox may come from code.** The wiki reads finished pages from its source and never knows
  where a value came from, so a game reads its own catalog and returns pages with exact numbers.
- **An infobox** holds captioned images and groups of rows. A group may have a title and start collapsed, a
  value may hold wiki links and icons, and a group or row may be marked as a spoiler.
- **A disambiguation page** sets `disambiguation: true` and lists the pages a name may mean. A page that shares
  its name sets `see: "[[Skeleton (disambiguation)]]"`, which prints the "for other uses" line above the text.
- **The end of a page** shows its navigation boxes, its categories, the date it last changed when the source
  gives one, and the content's license when `license` is set on the wiki.

### Tags

Registered tags are the only markup beyond Markdown and an allowlist of HTML. The package registers
the tags below, and the app adds its own through `tags`, each with an attribute schema and a component. The
renderer, the editor and the check command read the same registry.

| Tag           | Shows                                                                |
| ------------- | -------------------------------------------------------------------- |
| `spoiler`     | Text hidden until the reader reveals it                              |
| `infobox`     | An infobox inside the text, for a page about several things          |
| `gallery`     | Captioned images, opened larger                                      |
| `tabs`, `tab` | Views of the same thing, such as a drop table per difficulty         |
| `notice`      | A framed message, such as "this changes in the next version"         |
| `collapsible` | A section that starts closed                                         |
| `item`        | A link to a page with its icon: `<item page="Iron sword" />`         |
| `sound`       | A player with a title                                                |
| `sortable`    | The Markdown table inside it, with columns the reader can sort       |
| `cards`       | Links to chosen pages, each with its icon and color                  |
| `page-list`   | Pages chosen by category, as a list, or as a table of infobox values |
| `nav-box`     | A grid of related pages by group, with the current page marked       |
| `map`         | An image with markers that link to pages                             |

`page-list` and `nav-box` read the source when the page renders, so nobody maintains them by hand:

```md
<page-list category="Enemies" columns={["role", "life"]} />

<nav-box title="Enemies" groups={["Caves", "Forest", "Ruins"]} category="Enemies" />
```

`columns` names rows by `id`, which stays the same in every translation. A `nav-box` row holds the pages in both its group's category and the box's. The app can attach one to every page
of a category with `navBoxes`, so it needs no tag in each page. Both leave out what a page marks as a spoiler.

Tabs, collapsible sections and spoilers work without JavaScript where HTML allows it, and every tab's content is
in the page, so search engines and a printed page have it.

`<spoiler>` works inline and as a block. A tag definition in `@sdxc/markdown` declares one of the two
today, so supporting both in one tag is a change there. The server always renders spoilers hidden, so
one cached page serves every reader. Showing them all is a choice kept in `localStorage`. Search
results, descriptions and link previews leave spoiler text out.

### Storage

The source is an object with one method per question the wiki asks, so each can be its own query.
Every method answers a `Result`, left out here:

```ts
interface WikiSource {
	pages: {
		find(slug: string, language: string): Promise<Page | null>;
		existing(targets: string[], language: string): Promise<Map<string, PageSummary>>;
		translations(slug: string): Promise<string[]>;
		list(options: ListOptions): Promise<List<PageSummary>>;
		search(query: string, options: ListOptions): Promise<List<SearchHit>>;
		linkingTo(slug: string, options: ListOptions): Promise<List<PageSummary>>;
		random(language: string): Promise<PageSummary | null>;
	};
	categories: {
		list(language: string): Promise<CategorySummary[]>;
		pages(names: string[], options: ListOptions): Promise<List<PageSummary>>; // in all of them
	};
}

interface WikiStore extends WikiSource {
	pages: WikiSource["pages"] & {
		create(page: NewPage, by: Author): Promise<Page>;
		update(slug: string, language: string, change: PageChange, by: Author): Promise<Page>;
		rename(slug: string, to: string, by: Author): Promise<void>;
		delete(slug: string, language: string, by: Author): Promise<void>;
	};
	revisions: {
		find(id: string): Promise<Revision | null>;
		list(slug: string, language: string, options: ListOptions): Promise<List<RevisionSummary>>;
		recent(options: ListOptions): Promise<List<RevisionSummary>>;
	};
}
```

`ListOptions` carries the language and a cursor. A `PageSummary` carries the title, icon, spoiler mark and
infobox values, which is what `item`, `page-list` and `nav-box` draw from. The package ships three implementations:

| Implementation         | Is a         | For                                                                     |
| ---------------------- | ------------ | ----------------------------------------------------------------------- |
| `fromPages(load)`      | `WikiSource` | Pages built in code; answers every method from memory                   |
| `files(modules, …)`    | `WikiSource` | Markdown files; `fromPages` over what they parse to                     |
| `new DataTableStore()` | `WikiStore`  | A `remix/data-table` database, with table definitions and migration SQL |

The app owns and runs the migration, as it does for the `@sdxc/idempotency` store. `source` also
accepts a function of the request context, for an app whose database differs per request. A suite of
store tests is exported from `@sdxc/wiki/test`, for apps that write their own.

A source without the writing methods is a read-only wiki: the editing routes are not mapped, and
`user` and `policy` are not needed.

#### Saving without a transaction

A revision holds the page's full text and a number, unique per page and language. `update` names the
revision the editor started from:

1. Insert the revision with the next number. The unique index makes this the commit point, so of two
   people saving from the same revision, one fails and is shown the other's change.
2. Update the page row, which is a copy of the latest revision.
3. Replace the page's rows of links, categories and search text.

Steps 2 and 3 are derived from the revision. When one fails, the previous page stays readable, and
opening the editor or running the repair command completes it. `rename` changes the page's rows in every
language in one statement, then adds the redirect.

### Addresses

`base` is `/wiki`, `/docs`, `/` or any other fixed path, and every link is built from it.

| Address                                | Screen                                             |
| -------------------------------------- | -------------------------------------------------- |
| `/`                                    | Home                                               |
| `/*slug`                               | Article                                            |
| `/-/search`, `/-/index`                | Search, every page in order                        |
| `/-/category/*name`                    | A category                                         |
| `/-/random`                            | Redirects to any page, uncached                    |
| `/-/links/*slug`                       | What links to a page                               |
| `/-/changes`                           | Recent changes, with a store                       |
| `/-/history/*slug`, `/-/compare/*slug` | Revisions of a page, with a store                  |
| `/-/edit/*slug`                        | The editor, with a store                           |
| `/-/account`                           | The signed-in reader's menu, as a private fragment |

Tools sit under `-`, so a page may be called "Search". At base `/`, an app's own static routes win over
wiki pages whichever is mapped first. A category's description is the optional page
`content/-/category/<name>.md`.

### Languages

`language` is what the root of `content/` is written in, and the fallback. Each entry in `translations`
is read from `content/<language>/` and served under `/<language>`. A page keeps the same address in
every language, and that shared path is what connects a page with its translations.

| Address     | Situation                                     | Answer                                                    |
| ----------- | --------------------------------------------- | --------------------------------------------------------- |
| `/caves`    | Exists                                        | The fallback page                                         |
| `/es/caves` | Translated                                    | The Spanish page                                          |
| `/es/caves` | Only in the fallback language                 | The fallback text in the Spanish interface, with a notice |
| `/es/nope`  | In neither                                    | 404, in Spanish                                           |
| `/caves`    | Only in a translation                         | 404, linking to the languages that have it                |
| `/pt/caves` | Portuguese not configured                     | Temporary redirect to `/caves`                            |
| `/pt/nope`  | Not configured, and no such page              | 404 with no redirect                                      |
| `/ai/tips`  | A page in a folder that looks like a language | The page: a real page wins over a language not configured |

- A page shown untranslated names the fallback page as canonical and marks its text with its own `lang`.
- A configured language's name is reserved, so a fallback folder named `es` is reported by the check
  command.
- The wiki never picks a language from `Accept-Language`, so an address answers the same for everyone. A
  menu links to a page's other languages.
- `[[Cuevas]]` on a Spanish page matches a Spanish title, alias or address, then a fallback one. A link
  is red only when none matches.
- Categories keep one name in every language, the one in the fallback pages. A translation of the category's
  description page gives the title readers see.
- Search shows results in the reader's language, then untranslated pages, labeled.
- Text is split into words with `Intl.Segmenter` before it is indexed and before it is searched, so
  Japanese is searchable. Lists sort with `Intl.Collator`.

Both options take `WikiLocalization` objects, which carry the language's code and every interface message.
English and Spanish ship with the package, and an app makes others:

```ts
const ja = localization("ja", {
	search: {
		results: "「{$query}」の検索結果：{$count :number}件",
		empty: "見つかりませんでした",
	},
	// every other key
});
```

The English messages are the reference for the type. A missing key fails to compile, and so does a
message reading a variable English does not provide. An app with `ja` as `language` needs no English.
The wiki translates with its own translator, so its keys stay out of the app's typed messages.

### Theme

The app keeps its document: `<html>`, scripts, stylesheets and security headers. Liquid templates
control what is inside `<body>`.

| Template           | Screen                            |
| ------------------ | --------------------------------- |
| `layout.liquid`    | What surrounds every screen       |
| `home.liquid`      | Home                              |
| `article.liquid`   | An article                        |
| `category.liquid`  | A category                        |
| `index.liquid`     | Every page in order               |
| `search.liquid`    | Search results                    |
| `links.liquid`     | What links to a page              |
| `not-found.liquid` | A missing page, with similar ones |

- **Fallback:** a page with `template: boss` uses `article.boss.liquid`, then `article.liquid`. An app's files
  replace only the ones they name. The package draws the lists of a theme that has no template for them, so a
  theme written before a list existed still shows it.
- **Tools:** history, compare, recent changes and the editor use the layout and colors of the theme, and
  their insides are fixed, so a theme cannot break editing.
- **Three levels:** settings (colors, fonts, logo, width) set CSS custom properties, templates replace
  markup, and `components` registers Remix components the templates can use.
- **Three themes ship with the package**, each at its own address so an app bundles only the one it uses:
  `@sdxc/wiki/theme/classic` (the default, a sheet with contents and an infobox beside the text), `/theme/banner`
  (a wide band in the page's color with its picture and main facts) and `/theme/bestiary` (the neighbors, the facts
  and the text in three columns). All have a phone layout and light and dark colors, and are written in Liquid,
  so they exercise what themes are given. `defineTheme(files)` makes another one.
- **What a template is given:** `wiki` (with its `menu`), `page` (with `color`, `image` and the highlighted `facts`),
  `list`, `siblings`, `languages`, and the elements `<wiki-content />`, `<wiki-infobox />`, `<wiki-see />`,
  `<wiki-nav-boxes />`, `<wiki-spoilers />` and `<wiki-reading />`, which the package draws. They take no attributes.
- **Articles are never evaluated as Liquid.** They are Markdown, which uses `{% %}` for its own tags.
- **Reading settings:** light, dark or the system's, and standard or wide pages. Like spoilers, they are kept in
  `localStorage` and applied in the browser before the first paint, so the cached page is the same for everyone.
  A theme gives colors for both light and dark, and the check command reports a pair with too little contrast.
- **Themes are files of the app.** Editing them in the browser is out of scope, since a template is
  trusted code.

```liquid
<main>
	<h1>{{ page.title }}</h1>
	{% if page.infobox %}<wiki-infobox />{% endif %}
	<wiki-content />
</main>
```

### Users and permissions

The app says who is reading, and the wiki decides with `@sdxc/authz`:

```ts
new Wiki({
	// …
	source: (ctx) => new DataTableStore(ctx.db),
	user: (ctx) => currentUser(ctx), // { id, name, roles } or null
	signIn: "/auth/login",
});
```

The package exports its abilities (create, update, rename, delete and protect) and a default policy:
`editor` creates, updates and renames pages that are not protected, and `admin` does everything. Restoring a revision is
an update. `policy` replaces the default. Reading is not an ability: every page is public, which is what
allows the shared cache.

Our apps sign people in at `r3-auth` through `@sdxc/auth`. `r3-auth` says who somebody is, and each app
maps that to wiki roles.

### Caching

- **Public pages** are the same for every reader and are cached by shared caches. A wiki in files is keyed
  by its build. A wiki in a database is tagged, and saving purges the page in every language; creating,
  renaming or deleting also purges the pages linking to it and the lists.
- **Pages that list others** carry the tag of each category they read. A save purges those tags when it changes
  the page's categories, title, icon or infobox.
- **The account menu** is a `<Frame loading="lazy">` on its own uncached address. Its fallback is a sign-in
  link of the same size, which works without JavaScript.
- **The edit link** is on every page, and opening the editor checks permission.

### Security

- Pages may be written by outsiders, so HTML outside the allowlist, unregistered tags and URLs that are
  not `http`, `https`, `mailto` or relative are removed when rendering, whatever the source.
- Submitted documents are checked with `@sdxc/markdown/schema` and written back as Markdown on the server.
- The app's router supplies cross-origin protection and rate limits.

### Writing

- **A section** has its own edit link, which opens the editor on that section and saves the whole page as one
  revision.
- **Uploads** need a `media` option, a Remix `FileStorage` such as `@sdxc/file-storage-r2` provides. The wiki
  accepts raster images only, checks the type from the bytes and serves them from its own address. Without
  `media`, pages reference images the app serves.

### Commands

Command handlers an app maps into its own command line:

| Command       | Does                                                                          |
| ------------- | ----------------------------------------------------------------------------- |
| `wiki check`  | Reports broken links, reserved names, missing translations and theme problems |
| `wiki import` | Copies `wiki/content/` into the store, as revisions                           |
| `wiki export` | Writes the store's latest pages to `wiki/content/`                            |
| `wiki repair` | Rebuilds pages, links, categories and search text from the latest revisions   |

The theme check adds to `@sdxc/liquid/plugin/check` a report of misspelled `wiki-*` elements, which that
check does not detect. An app may pass the ids its code knows, so the command lists game content with no
written page.

### Out of scope

- Private pages and per-page readers
- Editing themes in the browser, and approving changes before they are published
- Comments, talk pages, discussions, blogs and notifications
- Custom JavaScript, and templates written as wiki pages. Tags, page lists and Liquid themes cover their uses
- A standalone binary. The folder format holds nothing specific to Cloudflare, so one can be built later

Planned after the first release, each needing no change to the page format:

- Previews when pointing at a link, which leave spoilers out
- Maps whose markers filter by category, with a checklist kept in the reader's browser

## Consequences

### Positive

- **Starts without a database**: a folder of Markdown is a working wiki, and a database is added later with
  the same Markdown.
- **Follows the game**: numbers are read from the code the game runs, so a balance change reaches the wiki
  on the next deploy.
- **The app stays in charge**: router, document, headers, login and database remain the app's.
- **Partial translations are useful**: a language can launch with a few pages translated.

### Negative

- **A large surface**: storage, themes, localizations and policies are all public contracts.
- **Purging grows with lists**: a change to one enemy purges every page whose navigation box or list shows it.
- **Many store methods**: a custom store writes more than a dozen, which `fromPages` avoids only for reading.
- **Addresses favor one language**: a wiki whose file names are Japanese has Japanese addresses in English.
- **Derived rows can lag**: a save that fails midway shows the old page until it is repaired.
- **Theme variables are a contract**: renaming what a template reads breaks every theme that reads it.

### Neutral

- **The memory source holds every page**: fine for hundreds of pages in a bundle, while larger wikis belong
  in a database.
- **English is the reference for messages** while no wiki has to serve it.

## Implementation Plan

### Phase 1: Reading, in `dungeon-game`

Routes, `fromPages`, `files`, links, infoboxes, the three themes, the tags `cards`, `spoiler`, `infobox`, `gallery`,
`tabs`, `notice`, `collapsible` and `item`, both localizations and the
language rules. The content is the enemies, with infoboxes from the game's species. The first step
checks that the game's drawings, made with `@sdxc/raster`, can be produced as images on the server.

### Phase 2: A complete reading wiki

Search, categories, index, random page, what links here, disambiguation, the end of the page, the tags
`page-list`, `nav-box`, `sortable`, `sound` and `map`, reading settings, `wiki check`, and the
rest of the game's content.

### Phase 3: `civitas`

A second wiki, for building types, policies, scenarios and systems. Anything that only suits the first
game is corrected here. Buildings are drawn in the browser, so their pictures may need capturing.

### Phase 4: Writing, in `civitas`

`DataTableStore`, the store test suite, editor, history, permissions, section
editing, uploads, purging, import, export and repair.
`civitas` gains a D1 database and login through `r3-auth`.

### Phase 5: Release

The `wiki` template of `sdxc create`, the package README, a guide on sdxc.dev, and publishing to npm.

Each phase ships in a game before the next begins. The writing half is built only with an app using it.

## Alternatives Considered

### 1. A documentation site with the existing components

**Rejected because**: it has no categories, backlinks, infoboxes or page history, and every app would
assemble the same wiki again.

### 2. A complete engine that owns database, login and theme

**Rejected because**: that is what `@sdxc/blog-engine` was. An app with its own database and login had to
adopt the engine's.

### 3. One wiki per language

**Rejected because**: readers could not move between translations, and a page with no translation would be
missing instead of shown in the fallback language.

### 4. Translated addresses

**Rejected because**: something other than the path would have to connect translations, and stay correct
through renames.

### 5. A source with only `list` and `read`

**Rejected because**: search, categories and backlinks would load every page. `fromPages` keeps that
simplicity for wikis held in memory.

### 6. A static configuration file

**Rejected because**: the initializer would import it, and stores, users, tags and components are code.

## References

- [MediaWiki feature list](https://www.mediawiki.org/wiki/Manual:MediaWiki_feature_list)
- [MediaWiki's bundled extensions and skins](https://www.mediawiki.org/wiki/Bundled_extensions_and_skins)
- [Extension:Cargo](https://www.mediawiki.org/wiki/Extension:Cargo)
- [Minecraft Wiki: Skeleton](https://minecraft.wiki/w/Skeleton)
- [ADR-057: Request context instead of a service container](./ADR-057-request-context-instead-of-a-service-container.md)
- [ADR-119: Authz package](./ADR-119-authz-package.md)
- [ADR-129: App folder layout](./ADR-129-app-folder-layout.md)
- [ADR-220: Liquid templates](./ADR-220-liquid-templates.md)
- [ADR-239: Remix's lazy frames](./ADR-239-remix-lazy-frames-replace-lazy-frame.md)

## Current Progress

- [ ] Phase 1: Reading, in `dungeon-game`
- [ ] Phase 2: A complete reading wiki
- [ ] Phase 3: `civitas`
- [ ] Phase 4: Writing, in `civitas`
- [ ] Phase 5: Release

## Notes

Prototypes run while designing, none of them kept in the repository:

- The address and language rules answered as listed on the Remix router at `/wiki` and at `/`, except the
  page that exists only in a translation, which was added later.
- A localization with a missing key, and one reading an unknown variable, failed to compile.
- A Liquid layout and page rendered Remix components with their original values, escaped HTML in a title
  and dropped a `<script>`.
