# @sdxc/wiki

A wiki an app installs: Markdown pages with links by name, infoboxes, spoilers, languages and Liquid themes.

## Installation

```sh
npm add @sdxc/wiki
```

You also install its peers: [`@remix-run/component`](https://www.npmjs.com/package/@remix-run/component), [`@remix-run/fetch-router`](https://www.npmjs.com/package/@remix-run/fetch-router) and [`@remix-run/data-schema`](https://www.npmjs.com/package/@remix-run/data-schema). Results come from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result).

## Usage

### Mount a wiki

Give the wiki its pages and a function that puts a screen in your HTML document, then map it on your router.

```tsx
import type { WikiDocument } from "@sdxc/wiki";

import { unsafeHTML } from "@remix-run/component";
import { renderToString } from "@remix-run/component/server";
import { createRouter } from "@remix-run/fetch-router";
import { fromPages, Wiki } from "@sdxc/wiki";
import { en } from "@sdxc/wiki/localization";

async function render(_context: unknown, page: WikiDocument, init: ResponseInit) {
	let headers = new Headers(init.headers);
	headers.set("Content-Type", "text/html; charset=utf-8");

	let document = (
		<html lang={page.language}>
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<title>{page.title}</title>
				<style innerHTML={unsafeHTML(page.stylesheet)} />
			</head>
			<body>{page.body}</body>
		</html>
	);
	return new Response(`<!doctype html>${await renderToString(document)}`, { ...init, headers });
}

let wiki = new Wiki({
	name: "Birds of the coast",
	base: "/wiki",
	language: en,
	source: fromPages(
		() => [
			{
				slug: "home",
				language: "en",
				title: "Birds of the coast",
				body: "Start with the [[Osprey]].",
				categories: [],
				aliases: [],
				spoiler: false,
			},
			{
				slug: "raptors/osprey",
				language: "en",
				title: "Osprey",
				body: "It eats almost nothing but fish.",
				categories: ["Raptors"],
				aliases: ["Fish hawk"],
				spoiler: false,
			},
		],
		{ language: "en" },
	),
	render,
});

let router = createRouter();
wiki.map(router);
```

The page whose slug is `home` answers `/wiki`, and the other one answers `/wiki/raptors/osprey`. The wiki also answers a search, a list of every page, a page per category, what links to each page and a random page, all under `/wiki/-/`.

### Write pages in Markdown files

With Vite, `import.meta.glob` bundles a folder of pages. A file's path is its address.

```typescript
import { files } from "@sdxc/wiki";

let source = files(
	import.meta.glob("../wiki/content/**/*.md", { query: "?raw", import: "default" }),
	{ language: "en" },
);
```

A page is Markdown with optional frontmatter:

```md
---
title: Osprey
categories: [Raptors]
aliases: [Fish hawk]
icon: /images/osprey-icon.png
infobox:
  images:
    - { src: /images/osprey.jpg, caption: In flight }
  groups:
    - rows:
        - { label: Wingspan (cm), value: 170, highlight: true }
        - { label: Eats, value: "[[Herring]]" }
---

The osprey nests on [[Cliff|cliffs]] and on poles near the water.
```

`[[Osprey]]` links by title, alias or address, and `[[Cliff|cliffs]]` shows other text. A link to a page nobody has written is marked as missing.

### Choose a theme

Each theme has its own entry point, so only the one you import is bundled. All of them have a phone layout and light and dark colors.

```typescript
import { banner } from "@sdxc/wiki/theme/banner";

let theme = banner({ accent: "#0f766e", logo: "/images/logo.png", width: "wide" });
```

Pass it as the `theme` option of `new Wiki()`.

## API

### `new Wiki(options: WikiOptions)`

Configures a wiki once, when the app starts. It throws a `TypeError` for a `base` that is not a fixed path, and for a language that is repeated or has an invalid code.

- `name`: the wiki's name, shown where the theme has no logo.
- `base`: the path the wiki is mounted at, such as `/wiki` or `/`.
- `language`: the main language, served without a prefix.
- `translations`: the other languages, each served under its code, such as `/wiki/es`.
- `source`: where the pages come from.
- `render`: puts a screen in your document. Its response carries the status and headers of `init`.
- `menu`: the pages of the main menu, by title or address. One nobody has written is left out.
- `theme`: how it looks; `classic()` by default.
- `navBoxes`: boxes of related pages by category, such as `{ Enemies: { groups: ["Caves"] } }`. Every page of the category ends with its box.
- `license`: the `name` and `href` of the text's license, shown at the end of every page.
- `tags`: tags of your own that pages may use.
- `components`: components of your own that a theme's templates may use.
- `version`: names the build the pages come from, which turns caching on.

#### `wiki.map(router: WikiRouter): void`

Adds the wiki's addresses to a router. Your own routes win over a wiki page at the same address, whichever is mapped first.

### `WikiDocument`

What `render` receives:

- `title`, `description` and `language`, for `<title>`, the description and `<html lang>`.
- `canonical`: the path search engines should index.
- `alternates`: each translation's `language` and `href`, for `<link rel="alternate">`.
- `index`: whether search engines may index the address.
- `stylesheet`: the theme's styles. Place them before your own stylesheets, because they declare the order of the cascade layers.
- `body`: the screen.

### `files(modules: WikiFiles, options: FilesOptions): WikiSource`

Reads pages from bundled Markdown files, on the first request that needs one. `options.fill` changes each text before it is read, as `textFiller` does. Addresses start after the folder named `content`, or after the folder every file shares. One invalid page fails the whole source, with an error that names every page to correct.

### `readPages(modules: WikiFiles, options: FilesOptions): Promise<Result<Page[], WikiContentError>>`

The pages `files` answers with, to join them with pages your app writes.

### `textFiller(options: TextFillerOptions): (text: string, language: string) => string`

Writes your app's numbers, names and tables into texts that ask for them:

- `{{path}}`: a number, such as `{{house.people}}`.
- `{{percent path}}`, `{{loss path}}` and `{{gain path}}`: a share, what a multiplier takes away and what it adds, as a percentage.
- `{{name path}}`: a name in the page's language. `{{lower path}}` and `{{upper path}}` start it in lowercase or uppercase, as the sentence needs.
- `{{table id}}`: a table. `markdownTable(columns, rows)` writes one.

`options.formats` adds your own, such as `{{money path}}`. A placeholder nothing answers stays in the text, and the checker reports it.

### `fromPages(load, options: FromPagesOptions): WikiSource`

Answers from pages held in memory. `load` returns the pages of every language, or a `Result` or a promise of them. It runs on the first request and again only after it fails.

### `parsePage(text: string, address: PageAddress): Result<Page, WikiContentError>`

Reads one Markdown file into a page. It refuses an unknown frontmatter field, so a misspelled `spoiler` stops the page instead of giving its secret away.

### `WikiSource`

The interface behind both sources, for pages kept somewhere else. Each method is one question, so a database can answer it with one query. A page that does not exist is an answer, never a failure.

- `pages`: `find`, `existing`, `translations`, `list`, `search`, `linkingTo` and `random`.
- `categories`: `list` and `pages`.

`pages.all` is optional and answers every page at once, for the checker.

### `Page`

A page in one language. `slug`, `language`, `title`, `body`, `categories`, `aliases` and `spoiler` are required; frontmatter fills in the last four.

- `template`: a variant of the article's template, such as `species` for `article.species.liquid`.
- `sort`: replaces the title when ordering lists.
- `icon`: a small image shown beside links to the page.
- `color`: the page's own accent.
- `group`: a category whose pages are this one's neighbors, which a theme lists beside it.
- `infobox`: images and groups of rows. A row or a group may be a `spoiler`, a group may start `collapsed`, and a theme may show a `highlight` row large.
- `see`: Markdown for a "for other uses" line above the text.
- `disambiguation`: whether the page lists what an ambiguous name may mean.
- `updatedAt`: when it last changed.

### Tags

Pages may use these tags beside Markdown. An attribute a tag does not know is an error.

| Tag                                 | Shows                                                              |
| ----------------------------------- | ------------------------------------------------------------------ |
| `<spoiler title>`                   | Text hidden until the reader opens it, as a block or inside a line |
| `<infobox title images groups />`   | An infobox inside the text                                         |
| `<cards pages={[…]} />`             | Cards that link to pages, with their icons and colors              |
| `<gallery>`                         | The Markdown images inside it, opened larger                       |
| `<tabs>` with `<tab title>`         | Views of the same thing                                            |
| `<notice kind title>`               | A framed message; `kind` is `note`, `tip`, `warning` or `danger`   |
| `<collapsible title>`               | A section that starts closed                                       |
| `<item page label />`               | A link to a page beside its icon                                   |
| `<page-list category columns />`    | The pages of a category, or a table of their infobox rows          |
| `<nav-box category groups title />` | A box of related pages, with a row per group                       |
| `<sortable>`                        | The table inside it, sorted by pressing a heading                  |
| `<sound src title />`               | A labeled player, as a block or inside a line                      |
| `<map src alt markers={[…]} />`     | A picture with numbered markers that link to pages                 |

`page-list` and `nav-box` name a category as pages write it, and leave out pages and values marked as spoilers. `page-list` also takes several categories, for the pages in all of them. A marker of a map is `{ page, x, y }`, with `x` and `y` in percent of the picture.

### `WikiScript`

A component for the document's `<head>`. It adds what a reader chooses, and remembers it in the browser:

- a button that shows or hides every spoiler,
- a button for light or dark colors and for a standard or wide page,
- and the buttons that sort a `<sortable>` table.

Without it, each spoiler still opens on its own, colors follow the system and a table keeps its order.

### `WIKI_SCRIPT_HASH`

The hash of that script, for a Content Security Policy that lists it instead of a nonce.

### `SpoilerToggle`

The button by itself, which the themes place through `<wiki-spoilers />`. It takes `translate` and the attributes of a `<button>`.

### `defineTheme(files: Record<string, string>): ThemeFactory`

Makes a theme from Liquid templates and a `theme.css`. It needs `layout.liquid`, `home.liquid`, `article.liquid` and `not-found.liquid`. The lists have templates of the package, which `index.liquid`, `category.liquid`, `search.liquid` and `links.liquid` replace.

### `classic`, `banner` and `bestiary`

The themes, at `@sdxc/wiki/theme/classic`, `/theme/banner` and `/theme/bestiary`. Each is called as `theme(settings?, files?)`, where `files` replaces its templates by name and adds your `theme.css` after its styles.

- `classic`: a sheet with the contents on one side and the infobox on the other.
- `banner`: a wide band in the page's color, with its picture and highlighted facts.
- `bestiary`: the group's pages, the infobox and the text, in three columns.

The settings are `accent`, `logo`, `width` (`"standard"` or `"wide"`) and `pixelated`, which keeps pixel art sharp.

### `en`, `es` and `localization(code, messages)`

The languages of the interface, from `@sdxc/wiki/localization`. `localization` defines another one, and a missing message fails to compile.

### `checkWiki(wiki: Wiki, options?: CheckWikiOptions): Promise<Result<WikiProblem[], WikiSourceError>>`

Finds what to correct in a wiki, from `@sdxc/wiki/check`. It runs outside a Worker, in a script or a test. `options.ids` are ids of your own that should have a page.

Each problem has a `kind`, a `severity`, a `message`, the `subject` it is about and the `pages` it is found in.

- **Errors:** `invalid-page`, `unfilled-text`, `reserved-name`, `unknown-language`, `duplicate-name` and `invalid-theme`.
- **Warnings:** `broken-link`, `missing-translation`, `unknown-category`, `empty-list`, `unknown-column`, `unknown-menu-page`, `low-contrast` and `uncovered-id`.

A file with invalid frontmatter hides the links of every page, so correct those first and check again.

### `checkCommand` and `checkHandler(wiki, options?)`

The same check as a command, from `@sdxc/wiki/commands`.

### `createAddresses(options: AddressesOptions): Addresses`

Builds links to the wiki from elsewhere in your app, with `home(language)`, `page(slug, language)`, `index(language)`, `category(name, language)`, `search(language)`, `links(slug, language)` and `random(language)`.

### Errors

- `WikiSourceError`: the source could not be read. Its `cause` is what the storage reported.
- `WikiContentError`: a page is invalid. The message names the page and what to correct.
- `WikiThemeError`: a template is invalid. The message names the template.

### Types

- `TemplateVariables` and the other `Template*` types: what a template may read.
- `ThemeSettings`, `Theme` and `ThemeFactory`: a theme's settings, the theme they make and the function that makes it.
- `WikiTag`: a tag of your own.
- `Infobox`, `InfoboxGroup`, `InfoboxRow` and `InfoboxImage`: the parts of an infobox.
- `PageSummary`, `SearchHit`, `CategorySummary`, `List`, `ListOptions` and `SourceResult`: what a source takes and answers.

## Pattern: Build pages from your own data

When your app already has the numbers, let it write the pages, so they never disagree with it.

```typescript
import type { Page } from "@sdxc/wiki";

import { fromPages } from "@sdxc/wiki";

const PLANETS = [
	{ id: "mars", name: "Mars", moons: 2, radius: 3389.5 },
	{ id: "venus", name: "Venus", moons: 0, radius: 6051.8 },
];

function planetPage(planet: (typeof PLANETS)[number]): Page {
	return {
		slug: `planets/${planet.id}`,
		language: "en",
		title: planet.name,
		body: `${planet.name} is one of the [[Planets]].`,
		categories: ["Planets"],
		aliases: [],
		group: "Planets",
		spoiler: false,
		infobox: {
			groups: [
				{
					rows: [
						{ id: "moons", label: "Moons", value: planet.moons, highlight: true },
						{ id: "radius", label: "Radius (km)", value: planet.radius },
					],
				},
			],
		},
	};
}

let source = fromPages(() => PLANETS.map(planetPage), { language: "en" });
```

A number is printed the way the page's language writes it: `3,389.5` in English and `3389,5` in Spanish.

## Pattern: Keep numbers in texts up to date

Write a page by hand and let your app say the numbers in it.

```md
---
title: Moving to Mars
---

Bring {{supplies.water}} liters of water. Everything weighs {{loss gravity.mars}} less.
```

```typescript
import { files, textFiller } from "@sdxc/wiki";

const NUMBERS = { supplies: { water: 1200 }, gravity: { mars: 0.38 } };

let modules = import.meta.glob("../wiki/content/**/*.md", { query: "?raw", import: "default" });

export let source = files(modules, {
	language: "en",
	fill: textFiller({ numbers: NUMBERS }),
});
```

The page says `1,200` and `62%`, and follows the next change of either.

## Pattern: Publish in several languages

Put each translation in a folder named after its language, at the same path as the original.

```text
wiki/content/
  home.md
  raptors/osprey.md
  es/
    home.md
    raptors/osprey.md
```

```typescript
import { files, Wiki } from "@sdxc/wiki";
import { en, es } from "@sdxc/wiki/localization";

import { render } from "./document.js";

export let wiki = new Wiki({
	name: "Birds of the coast",
	base: "/wiki",
	language: en,
	translations: [es],
	source: files(import.meta.glob("../wiki/content/**/*.md", { query: "?raw", import: "default" }), {
		language: "en",
		translations: ["es"],
	}),
	render,
});
```

- A page keeps its address in every language: `/wiki/raptors/osprey` and `/wiki/es/raptors/osprey`.
- One with no translation shows its original text, with a notice, inside the translated interface.
- Name `categories` and `group` in the main language on every page.

## Pattern: Hide what a reader may not want to know

Mark spoilers in the text, in the infobox or on the whole page.

```md
---
title: The lighthouse keeper
infobox:
  groups:
    - rows:
        - { label: Lives in, value: The lighthouse }
        - { label: Real name, value: Ada Marsh, spoiler: true }
---

The keeper is <spoiler>the captain's sister</spoiler>.

<spoiler title="The last chapter">

She turns the light off.

</spoiler>
```

`spoiler: true` in a page's frontmatter keeps the page out of automatic lists. Spoilers are also left out of the page's description and of its highlighted facts.

## Pattern: Cache pages for every reader

Name the build with `version`. Pages are then kept for five minutes, by shared caches too, and an unchanged one answers `304`.

```typescript
import { Wiki } from "@sdxc/wiki";
import { en } from "@sdxc/wiki/localization";

import { render } from "./document.js";
import { source } from "./source.js";

export let wiki = new Wiki({
	name: "Birds of the coast",
	base: "/wiki",
	language: en,
	source,
	version: "8f3c2a1",
	render,
});
```

A shared cache repeats a CSP nonce to every reader, so give these pages a policy without one. The hash allows the only script the wiki needs:

```typescript
import { WIKI_SCRIPT_HASH } from "@sdxc/wiki";

let policy = [
	"default-src 'self'",
	`script-src 'self' '${WIKI_SCRIPT_HASH}'`,
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data:",
].join("; ");
```

Render `<WikiScript />` in the document's `<head>` to use it.

## Pattern: Change one template of a theme

Pass only the files you want to replace. A page with `template: species` uses `article.species.liquid`, and every other page keeps the theme's own article.

```typescript
import { classic } from "@sdxc/wiki/theme/classic";

const SPECIES = `<article class="wiki-article">
	<h1>{{ page.title }}</h1>
	{% for fact in page.facts %}
		<p>{{ fact.label }}: <strong>{{ fact.value }}</strong></p>
	{% endfor %}
	<wiki-infobox />
	<div class="wiki-content" lang="{{ page.language }}"><wiki-content /></div>
</article>`;

const STYLES = `.wiki-article strong { color: var(--wiki-link); }`;

let theme = classic(
	{ accent: "#0f766e" },
	{ "article.species.liquid": SPECIES, "theme.css": STYLES },
);
```

- **Variables:** `wiki`, `page`, `list`, `siblings`, `contents`, `languages`, `available`, `language`, `language_name` and `screen`.
- **Elements:** `<wiki-content />`, `<wiki-infobox />`, `<wiki-see />`, `<wiki-nav-boxes />`, `<wiki-spoilers />`, `<wiki-reading />` and, in the layout, `<wiki-screen />`.
- **Text of the interface:** `{{ "page.contents" | t }}`, in the reader's language.
- Reading a variable that does not exist is an error, so a typo is noticed.

## Pattern: Add a tag of your own

A tag is a component and a schema for its attributes.

```tsx
import type { Handle, RemixNode } from "@remix-run/component";
import type { WikiTag } from "@sdxc/wiki";

import * as s from "@remix-run/data-schema";

function Recording(handle: Handle<{ src?: string; children?: RemixNode }>) {
	return () => <audio controls src={handle.props.src} />;
}

export const TAGS: Record<string, WikiTag> = {
	recording: {
		content: "none",
		attributes: s.object({ src: s.string() }, { unknownKeys: "error" }),
		component: Recording,
	},
};
```

Pass it as the `tags` option, and a page writes `<recording src="/sounds/osprey.mp3" />`. A tag with the name of one of the package's replaces it.

## Pattern: Describe a category

A category exists as soon as a page names it. To give it a text and a title in each language, write a page at `-/category/<name>`, with the name the other pages use.

```text
wiki/content/
  -/category/Raptors.md
  es/-/category/Raptors.md
```

The Spanish one starts with its title:

```md
---
title: Rapaces
---

Las aves que cazan con las garras.
```

The text goes above the category's pages, and its title is used wherever the wiki names the category.

## Pattern: Link pages that belong together

List a category inside a page, as a table of what its infoboxes say. Each column is the `id` of a row, and a row without one takes it from its label. A page with none of those rows is left out.

```md
<sortable>

<page-list category="Raptors" columns={["wingspan-cm", "eats"]} />

</sortable>
```

To end every page of a category with the same box, configure it once. `groups` are categories too, and each makes a row of the pages it shares.

```typescript
import { Wiki } from "@sdxc/wiki";
import { en } from "@sdxc/wiki/localization";

import { render } from "./document.js";
import { source } from "./source.js";

export let wiki = new Wiki({
	name: "Birds of the coast",
	base: "/wiki",
	language: en,
	source,
	navBoxes: { Raptors: { groups: ["Coast", "Mountains"] } },
	render,
});
```

## Pattern: Search from your own page

The wiki has its own search. To show results somewhere else in your app, ask the source.

```typescript
import { createRouter } from "@remix-run/fetch-router";
import { isFailure } from "@sdxc/result";
import { createAddresses } from "@sdxc/wiki";

import { source } from "./source.js";

let addresses = createAddresses({ base: "/wiki", fallback: "en" });

let router = createRouter();
router.get("/search", async ({ url }) => {
	let found = await source.pages.search(url.searchParams.get("q") ?? "", { language: "en" });
	if (isFailure(found)) return new Response("Search is not available", { status: 500 });

	return Response.json(
		found.data.items.map((page) => ({
			title: page.title,
			href: addresses.page(page.slug, "en"),
			excerpt: page.excerpt,
		})),
	);
});
```

`found.data.cursor` continues a long list: pass it back as `cursor`.

## Pattern: Check the wiki before you deploy

`@sdxc/wiki/commands` is a command for a command line built with [`@sdxc/cli`](https://www.npmjs.com/package/@sdxc/cli). Declare it and map its handler over your wiki.

```typescript
import { commands, createCLI } from "@sdxc/cli";
import { checkCommand, checkHandler } from "@sdxc/wiki/commands";

import { wiki } from "./wiki.js";

let contract = commands({ wiki: commands({ check: checkCommand }) });

let cli = createCLI({ name: "birds", commands: contract });
cli.map(contract.wiki.check, checkHandler(wiki, { ids: ["osprey", "heron"] }));

process.exitCode = await cli.run(process.argv.slice(2));
```

`birds wiki check` prints every problem and exits 1 when there are errors. `--json` prints them as data.

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/wiki": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
