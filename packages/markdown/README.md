# @sdxc/markdown

GitHub Flavored Markdown: parse to a typed AST, transform it, write it back.

The dialect is [CommonMark](https://spec.commonmark.org/) plus
[GitHub Flavored Markdown](https://github.github.com/gfm/)'s tables, task lists, strikethrough
and autolinks, GitHub's alerts and footnotes, and a few extensions: annotations, registered
tags, allowlisted HTML, variables and comments. Every node is a plain JSON object with a `type`
and a `position`, so a parsed document can be cached, sent in a payload and diffed in a test.

## Installation

```sh
npm add @sdxc/markdown
```

Results come from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result). Frontmatter is
read as YAML and validated with any [Standard Schema](https://standardschema.dev) validator, such
as `remix/data-schema` from [`remix`](https://www.npmjs.com/package/remix), which
`@sdxc/markdown/remix` also renders into.

## Usage

### Parse a document

```typescript
import { Markdown } from "@sdxc/markdown";
import { isFailure } from "@sdxc/result";

let result = Markdown.parse("# Hello\n\nSome **markdown**.");
if (isFailure(result)) throw result.error; // a MarkdownParseError with a position

let { document } = result.data;
document.children[0]; // { type: "heading", level: 1, children: [...], position: {...} }
```

### Validate the frontmatter

```typescript
import { Markdown } from "@sdxc/markdown";
import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import * as coerce from "remix/data-schema/coerce";

let Frontmatter = s.object({ title: s.string(), publishedAt: coerce.date() });

let result = Markdown.parse(source, { frontmatter: Frontmatter });
if (isFailure(result)) throw result.error; // names the line of the bad or missing field

result.data.frontmatter.publishedAt; // Date

let meta = Markdown.frontmatter(source, { frontmatter: Frontmatter }); // the block alone, body unparsed
```

### Transform it with visitors

A visitor is an object with one optional handler per node type. `Markdown.walk` applies it and
returns a new tree; `Markdown.compose` merges several so they run in one pass.

```typescript
import { Markdown } from "@sdxc/markdown";
import { headings } from "@sdxc/markdown/plugin/headings";
import { typography } from "@sdxc/markdown/plugin/typography";

let walked = Markdown.walk(
	document,
	Markdown.compose(headings(), typography(), {
		image(node) {
			return { ...node, src: new URL(node.src, "https://cdn.example.com/").href };
		},
	}),
);
```

### Render it

```tsx
import type { Markdown } from "@sdxc/markdown";
import type { Handle } from "remix/component";

import { toHTML } from "@sdxc/markdown/html";
import { toPlainText } from "@sdxc/markdown/plain";
import { toRemix } from "@sdxc/markdown/remix";

let html = toHTML(document); // static markup, for a feed or an email
let excerpt = toPlainText(document); // prose only, for a description or a search index

export default function Article(handle: Handle<{ document: Markdown.Document }>) {
	return () => <article>{toRemix(handle.props.document)}</article>;
}
```

### Write it back

```typescript
import { Markdown } from "@sdxc/markdown";
import { unwrap } from "@sdxc/result";

let { frontmatter, document } = unwrap(Markdown.parse(source, { frontmatter: Frontmatter }));

let written = Markdown.stringify(document, {
	frontmatter: { ...frontmatter, updatedAt: new Date() },
});
```

The output is normalized markdown: parsing it and writing it again yields the same string.

### Import one step on its own

`parse`, `stringify` and `walk` each have their own entry point, so code that needs one step
ships without the others. A CMS that holds an editor's document tree can show the Markdown it
will save, or lint and transform the tree before rendering a preview, without loading the parser:

```typescript
import { headings } from "@sdxc/markdown/plugin/headings";
import { typography } from "@sdxc/markdown/plugin/typography";
import { stringify } from "@sdxc/markdown/stringify";
import { compose, walk } from "@sdxc/markdown/walk";
import { unwrap } from "@sdxc/result";

let source = unwrap(stringify(document));
let preview = unwrap(walk(document, compose(headings(), typography())));
```

`Markdown.parse`, `Markdown.stringify` and the rest call these same functions.

## API

### `@sdxc/markdown`

#### `Markdown.parse(source: string, options?: Markdown.Options): Result<{ frontmatter, document, crossReferences }, MarkdownParseError>`

Reads the frontmatter block and the body. `frontmatter` is the schema's output, the YAML value as
`unknown` without a schema, or `{}` when the file has no block (a schema then runs against `{}`).
A delimited block that is not a mapping counts as body. `crossReferences` lists the references
`options.crossReferences` found, in source order (empty without the option).

#### `Markdown.frontmatter(source: string, options?: Markdown.Options): Result<{ frontmatter }, MarkdownParseError>`

Reads only the frontmatter block, with the same options and rules as `parse`, so an index over
many documents skips their bodies.

#### `Markdown.stringify(document: Markdown.Document, options?: Markdown.StringifyOptions): Result<string, MarkdownStringifyError>`

Writes a document as markdown, with `options.frontmatter` as a YAML block ahead of it. It fails
only for a frontmatter value YAML cannot write.

#### `Markdown.walk(node: N, visitor: Markdown.Visitor): Result<N, MarkdownWalkError>`

Rewrites a tree top-down, returning a node of the same type that shares every untouched subtree.
It returns a promise of the result when any handler is asynchronous.

#### `Markdown.compose(...visitors: Markdown.Visitor[]): Markdown.Visitor`

Merges visitors into one. Handlers for the same node type run in order, each on the node the
previous one returned.

A parent's handlers all run before the walk reaches its children, so text one visitor produces
inside a node, such as a value `variables()` fills, reaches the others only in a later walk.

#### `MarkdownParseError`, `MarkdownStringifyError`, `MarkdownWalkError`

The failures. `MarkdownParseError` carries the `position` and any schema `issues`;
`MarkdownWalkError` carries the `position` and the thrown value as `cause`.

#### `namespace Markdown`

The AST and option types. `Markdown.Node` is `Document | Block | Inline`:

| Blocks                                                                                                                                                                   | Inline                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `heading` `paragraph` `code` `list` `listItem` `blockquote` `alert` `table` `tableRow` `tableCell` `thematicBreak` `html` `footnoteDefinition` `comment` `element` `tag` | `text` `emphasis` `strong` `strikethrough` `inlineCode` `link` `image` `softBreak` `hardBreak` `inlineHtml` `footnoteReference` `variable` `crossReference` `comment` `element` `tag` |

Each `type` names one interface (`Markdown.Heading`, `Markdown.Link`, …). `tag`, `element` and
`comment` are block or inline depending on where they are written. Every node has a `position`
(`start` and `end` points with 1-based `line` and `column` and 0-based `offset`), and every block
but `comment` has `attributes`. Link reference definitions resolve into `link` nodes.

The namespace also holds `Options` (`frontmatter`, `tags`, `html`, `crossReferences`),
`StringifyOptions`, `TagDefinition`, `CrossReferenceSyntax`, `CrossReferenceOf`, `Visitor`,
`Attributes`, `AttributeValue`, `Position` and `Point`.

### `@sdxc/markdown/parse`

#### `parse(source, options?)`, `frontmatter(source, options?)`

`Markdown.parse` and `Markdown.frontmatter` as functions, with the same options and results.

### `@sdxc/markdown/stringify`

#### `stringify(document, options?)`

`Markdown.stringify` as a function. It bundles without the parser; YAML's writer comes along for
`options.frontmatter`.

### `@sdxc/markdown/walk`

#### `walk(node, visitor)`, `compose(...visitors)`

`Markdown.walk` and `Markdown.compose` as functions, bundled without the parser or the writer.

### `@sdxc/markdown/html`

#### `toHTML(node: Markdown.Node, options?: HTMLOptions): string`

Renders any node as static HTML with no wrapper. `options.tags` maps a tag name to an
`HTMLTagRenderer` (`({ name, attributes, children }) => string`, children already rendered); a tag
without one renders its children. `options.syntax: "xhtml"` self-closes void elements and writes
boolean attributes as `name="name"`, for EPUB and other XML consumers.

Raw HTML renders as escaped text. A link's `href` or an image's `src` renders only when it is
relative or uses `http`, `https`, `mailto` or `tel`; the tree keeps every URL as written, so a
renderer of your own filters them itself. An annotation's `id` and `class` land on the element and
other attributes as `data-*`. Elements are semantic, with `md-` classes where HTML has no element:

| Class                                                                     | On                                                                |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `md-alert md-alert-<kind>`                                                | an alert's `<aside>`, with `data-kind`                            |
| `md-code`                                                                 | a code block's `<pre>`, with `language-*`                         |
| `md-table`, `md-align-left/center/right`                                  | a table and its aligned cells                                     |
| `md-task`, `md-task-box`                                                  | a task list item and its checkbox                                 |
| `md-footnotes`, `md-footnote-list`, `md-footnote-ref`, `md-footnote-back` | the footnote section and its links                                |
| `md-variable`                                                             | a variable nobody filled in                                       |
| `md-code-line`                                                            | a painted line, with `data-line`, `data-highlighted`, `data-diff` |

A code node carrying `tokens` (as a syntax highlighter sets them) renders one
`<span class="token …">` per run. A code block's `title` and `path` render as a
`<header class="md-code-header">` inside its `<pre>`. A link's or image's `attributes`, as a plugin
sets them, render as attributes beside `href` and `src`, with event handlers and unsafe URLs dropped.

### `@sdxc/markdown/plain`

#### `toPlainText(node: Markdown.Node, options?: PlainTextOptions): string`

The prose of any node, blocks separated by a blank line. `options.code` adds code block bodies
and `options.images` adds alternative text; both default to `false`.

### `@sdxc/markdown/schema`

#### `documentSchema`, `blockSchema`, `inlineSchema`

`remix/data-schema` schemas of the document tree, for a server that takes a document posted as
JSON. Every node type is checked, tags and attributes included; a missing `position` or
`attributes` is filled in, so the output goes straight to `Markdown.stringify`. Needs
`@remix-run/data-schema` installed.

```ts
import { documentSchema } from "@sdxc/markdown/schema";
import * as s from "remix/data-schema";

let document = s.parse(documentSchema, JSON.parse(String(form.get("body"))));
```

### `@sdxc/markdown/remix`

#### `toRemix(node: Markdown.Node, options?: RemixOptions): RemixNode`

Renders any node as `remix/component` output. `options.components` maps a tag name, or a node
type such as `alert` or `code`, to a `MarkdownComponent`, which receives the node's fields and
attributes as props plus `children`. A tag without a component renders its children; raw HTML
renders as escaped text, and URLs follow the same rule as `toHTML`.
`options.unstyled` draws every element without its built-in styles, so the wrapper sets them.

#### `FrameTag`

The component for the `frame` tag: a Remix `<Frame>` loading `src`, with the tag's children as
its fallback. The page must render through `render()` from `remix/middleware/render`, which
resolves frames.

### `@sdxc/markdown/plugin/headings`

#### `headings(options?: HeadingsOptions): Markdown.Visitor`

Gives every heading an `id`: the one an annotation wrote, or a GitHub-compatible slug of its text,
numbered `-1`, `-2` when repeated and never taking an id written elsewhere in the document.
`options.levels` limits which levels get one; `options.slug` replaces the slug function.
`options.anchor` adds a link to each heading's own `#id`: `true`, or `{ position, class, label,
content }` with `position` `"append"` (the default), `"prepend"` or `"wrap"`. Use a fresh
`headings()` per walk.

#### `tableOfContents(node: Markdown.Node, options?: TableOfContentsOptions): TableOfContentsEntry[]`

The headings of a walked document as a tree of `{ id, text, level, children }`, levels `[2, 3]` by
default. Headings without an `id` are left out, so run it after `headings()`.

### `@sdxc/markdown/plugin/links`

#### `links(options?: LinksOptions): Markdown.Visitor`

Rewrites the `href` and `src` of links, images and allowlisted elements. `options.base` resolves
relative URLs the way a browser does (absolute, `mailto:`, `tel:` and `#fragment` URLs stay);
`options.rewrite(url, node)` then returns a new URL or `undefined` to keep it.
`options.external` marks links leaving `base`'s host with `rel="noopener noreferrer"`: `true`, or
`{ rel, target, isExternal(url) }`.

### `@sdxc/markdown/plugin/breaks`

#### `breaks(): Markdown.Visitor`

Turns every soft line break into a hard one, as comments and chat messages expect.

### `@sdxc/markdown/plugin/figures`

#### `figures(options?: FiguresOptions): Markdown.Visitor`

Turns a paragraph holding only an image, or a link around one, into a `figure` element.
`options.caption` is `"title"` (the default), `"alt"` or `false`; `options.unwrap: false` leaves an
image with no caption in its paragraph.

### `@sdxc/markdown/plugin/cross-references`

#### `github(options?)`, `gitlab(options?)`, `linear(options)`, `wiki(options?)`, `custom(options)`

Syntaxes for `Markdown.parse`'s `crossReferences` option. The parser turns each match in prose
into a `crossReference` node (code, links, image text and escaped characters stay text) and
lists them in the result, so you can look references up before the walk.

| Syntax   | Recognizes                                                                                                           |
| -------- | -------------------------------------------------------------------------------------------------------------------- |
| `github` | `#123`, `owner/repo#123`, `@user`, commits (`owner/repo@sha` or a bare SHA)                                          |
| `gitlab` | `#1` issues, `!2` merge requests, `&3` epics, `$4` snippets, `%v1.0`, `~label`, `@user`, commits, with project paths |
| `linear` | `ENG-381` for the `teams` given                                                                                      |
| `wiki`   | `[[Page]]` and `[[Page\|label]]`, a linked page showing its label                                                    |
| `custom` | your own `kind` and `pattern`, read as `{ value }` or through `read(match)`                                          |

`github({ repository })`, `gitlab({ project, group, host })` and `linear({ teams, workspace })`
link to their service by default; every preset takes `kinds` to recognize fewer. Wiki pages
link only where `wiki({ href })` or the walk gives a URL.

#### `crossReferences(syntax, options?): Markdown.Visitor`

Turns the nodes into links. Pass the syntaxes the parse used; `options.href(reference)`
replaces their URLs and is typed from them, so a `switch` on `reference.kind` sees each
kind's fields. A linked reference shows what its syntax's `text(reference)` returns (a wiki
link's label) or the text it was written as; one with no URL stays as written.

```ts
const SYNTAX = [gitlab({ project: "acme/app" }), linear({ teams: ["ENG"] })] as const;

let { document, crossReferences: found } = unwrap(
	Markdown.parse(source, { crossReferences: SYNTAX }),
);
let urls = await lookUp(found); // optional: check they exist, in one request
let linked = Markdown.walk(
	document,
	crossReferences(SYNTAX, { href: (ref) => urls.get(ref.written) }),
);
```

#### `referenceMatcher(syntax): (text, previous?) => ReferenceInText<Syntax>[]`

Finds references in a string of prose with the parser's own rules, each with its fields and
its `start` and `end` offsets, so an editor or a preview marks exactly what a render will link.
`previous` is the character written before the string.

### `@sdxc/markdown/plugin/typography`

#### `typography(options?: TypographyOptions): Markdown.Visitor`

Curly quotes and apostrophes, `--` to –, `---` to — and `...` to …, in text nodes only. Quotes
are decided across a whole paragraph, so `"**bold**"` curls around the emphasis.
`options.quotes` (`true`, `false` or `{ double, single }` pairs for a locale), `options.dashes`
and `options.ellipses` all default to on.

### `@sdxc/markdown/plugin/variables`

#### `variables(values: Record<string, Markdown.AttributeValue>, options?: VariablesOptions): Markdown.Visitor`

Fills every `variable` node: a text hole becomes `text`, an attribute takes the value itself. Pass
the document's `tags` and `html` options so tag schemas and element URLs are checked once filled.
`options.missing` is `"fail"` (the default) or `"keep"`. A text hole whose value is an array,
object or `null` fails.

### `@sdxc/markdown/plugin/embeds`

#### `embeds(providers: EmbedProvider[]): Markdown.Visitor`

Turns a paragraph holding only a bare URL into a block `tag` named after the first provider that
matches it. Its attributes are the paragraph's annotation, what the provider matched, and `url`.

#### `youtube(options?)`, `vimeo(options?)`, `gist(options?)`, `x(options?)`

Built-in providers; `options.name` renames the tag.

| Provider  | Recognises                                                        | Attributes     |
| --------- | ----------------------------------------------------------------- | -------------- |
| `youtube` | `watch?v=`, `/shorts/`, `/embed/`, `/live/`, `youtu.be`, nocookie | `id`, `start?` |
| `vimeo`   | `vimeo.com/ID`, `vimeo.com/ID/HASH`, `player.vimeo.com/video/ID`  | `id`, `hash?`  |
| `gist`    | `gist.github.com/USER/ID`                                         | `user`, `id`   |
| `x`       | `x.com/USER/status/ID`, `twitter.com/USER/status/ID`              | `user`, `id`   |

### `@sdxc/markdown/plugin/frames`

#### `FRAME_TAG`

The `frame` tag definition for `options.tags`. It takes `src`, which must be a path on the page's
own origin, an optional `name` a client entry finds it by, and an optional `loading` of `eager`
or `lazy`; its children are block markdown. `loading="lazy"` writes the fallback and leaves the
region for the browser to fetch.

### `@sdxc/markdown/plugin/lint`

#### `lint(document: Markdown.Document, options?: LintOptions): LintProblem[]`

Every `{ rule, message, position }` problem in source order; an empty array means the document
passed. `options.rules` turns rules off by name, `options.ids` adds ids that exist outside the
document, and `options.custom` adds `(node, report) => void` rules. `options.path` and
`options.files` (paths mapped to `anchorIds(document)` of each file) check `other.md#id` links.
A `{/* lint-disable rule */}`, `{/* lint-enable rule */}` or `{/* lint-disable-next-line rule */}`
comment silences rules in the source.

| Rule                  | Reports                                                   |
| --------------------- | --------------------------------------------------------- |
| `code-language`       | a code block with no language                             |
| `heading-increment`   | a heading more than one level deeper than the one before  |
| `single-h1`           | every level-1 heading after the first                     |
| `image-alt`           | an image or `img` element with empty alternative text     |
| `empty-link`          | a link or `a` element with an empty `href` or no text     |
| `broken-anchor`       | a `#fragment` link matching no id `headings()` would give |
| `duplicate-id`        | an explicit `id` an earlier block already claimed         |
| `undefined-reference` | a `[label]` reference with no definition                  |

### Types

`HTMLOptions`, `HTMLSyntax` and `HTMLTagRenderer` from `./html`; `PlainTextOptions` from `./plain`;
`RemixOptions` and `MarkdownComponent` from `./remix`; `HeadingsOptions`, `HeadingAnchorOptions`,
`TableOfContentsOptions` and `TableOfContentsEntry` from `./plugin/headings`; `LinksOptions`,
`ExternalLinkOptions` and `LinkedNode` from `./plugin/links`; `FiguresOptions` from
`./plugin/figures`; `GitHubOptions`, `GitHubReference`, `GitLabOptions`, `GitLabReference`,
`LinearOptions`, `LinearReference`, `WikiOptions`, `WikiReference`, `CustomOptions` and
`CrossReferencesOptions` from `./plugin/cross-references`; `TypographyOptions` and
`QuotePair` from `./plugin/typography`; `VariablesOptions` from `./plugin/variables`;
`EmbedProvider` (`{ name, match(url): Markdown.Attributes | null }`) and `EmbedProviderOptions` from
`./plugin/embeds`; `LintRule`, `LintProblem`, `LintReport`, `LintCustomRule` and `LintOptions` from
`./plugin/lint`.

## Pattern: A Documentation Page

Parse once, run every plugin in one walk, then read a table of contents, HTML and search text
from the same tree.

```typescript
import { highlight } from "@sdxc/highlight/markdown";
import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { toPlainText } from "@sdxc/markdown/plain";
import { figures } from "@sdxc/markdown/plugin/figures";
import { headings, tableOfContents } from "@sdxc/markdown/plugin/headings";
import { links } from "@sdxc/markdown/plugin/links";
import { typography } from "@sdxc/markdown/plugin/typography";
import { isFailure } from "@sdxc/result";

let parsed = Markdown.parse(source);
if (isFailure(parsed)) throw parsed.error;

let walked = Markdown.walk(
	parsed.data.document,
	Markdown.compose(
		highlight,
		headings({ levels: [2, 3], anchor: true }),
		links({
			base: "https://example.com/docs/guides/",
			rewrite: (url) => (url.endsWith(".md") ? url.slice(0, -3) : undefined),
			external: { target: "_blank" },
		}),
		figures(),
		typography(),
	),
);
if (isFailure(walked)) throw walked.error;

let toc = tableOfContents(walked.data); // [{ id, text, level, children }]
let html = toHTML(walked.data);
let searchText = toPlainText(walked.data, { code: true, images: true });
```

The syntax highlighter is the `highlight` visitor from
[`@sdxc/highlight`](https://www.npmjs.com/package/@sdxc/highlight). A fence annotated with
`{% title="Setup" path="app/setup.ts" highlight="2-3" numbers %}` renders a header with its title
and path, numbers its lines and highlights lines 2 and 3; `diff` marks `+` and `-` lines. Each
heading gets a `#` link to itself, links to other sites open in a new tab, and an image on its own
line becomes a figure captioned with its title.

## Pattern: Issue References And Wiki Links

Find references while parsing, look up the ones the document names in one query, then link only
those that exist. A reference left without a URL stays as written, so a missing page reads as
`[[Draft]]` rather than a broken link.

```typescript
import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { crossReferences, github, wiki } from "@sdxc/markdown/plugin/cross-references";
import { headings } from "@sdxc/markdown/plugin/headings";
import { unwrap } from "@sdxc/result";

const SYNTAX = [github({ repository: "acme/app" }), wiki()] as const;

let { document, crossReferences: found } = unwrap(
	Markdown.parse(source, { crossReferences: SYNTAX }),
);

let targets = found.flatMap((ref) => (ref.kind === "page" ? [ref.target] : []));
let pages = await db.pages.findSlugs(targets); // Map<title, slug>, one query

let linked = unwrap(
	Markdown.walk(
		document,
		crossReferences(SYNTAX, {
			href(ref) {
				if (ref.source === "wiki")
					return pages.has(ref.target) ? `/wiki/${pages.get(ref.target)}` : undefined;
				if (ref.kind === "issue") return `/issues/${ref.number}`;
				return undefined;
			},
		}),
	),
);
let html = toHTML(unwrap(Markdown.walk(linked, headings())));
```

`href` replaces every syntax's own URL, so `@ana` and commits stay text here unless it returns a
URL for them too. Run `headings()` in a walk after the references are linked when a heading may
hold a labelled wiki link: a walk reaches a heading before its children, so in the same walk the
heading's id would come from `[[Page|label]]` as written.

## Pattern: Comments And Chat Messages

People writing comments press Enter for a new line and mention each other by name. `breaks()`
keeps their line breaks, and a `custom()` syntax finds mentions of the people on your site.

```typescript
import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { breaks } from "@sdxc/markdown/plugin/breaks";
import { crossReferences, custom } from "@sdxc/markdown/plugin/cross-references";
import { links } from "@sdxc/markdown/plugin/links";
import { unwrap } from "@sdxc/result";

const SYNTAX = [
	custom({
		kind: "mention",
		source: "people",
		pattern: /(?<![\w@])@(?<value>[a-z\d_]{2,30})\b/,
		href: ({ value }) => `/people/${value}`,
	}),
] as const;

let { document, crossReferences: mentions } = unwrap(
	Markdown.parse(comment, { crossReferences: SYNTAX }),
);
let html = toHTML(
	unwrap(
		Markdown.walk(
			document,
			Markdown.compose(breaks(), links({ external: true }), crossReferences(SYNTAX)),
		),
	),
);
let notify = mentions.map((mention) => mention.value); // who to tell about the comment
```

## Pattern: Writing A Visitor

What a handler returns decides the node's fate:

| Returns           | Effect                                 |
| ----------------- | -------------------------------------- |
| a node            | replaces it                            |
| an array of nodes | splices them in its place              |
| `null`            | removes it                             |
| nothing           | keeps it, and its children are visited |
| a promise         | makes the whole walk asynchronous      |

A replacement must fit its slot (blocks for a block, inlines for an inline), and handlers never
run on a replacement itself, so a `code` handler returning a `code` node does not loop. A handler
that throws becomes a `MarkdownWalkError` at the node's position.

```typescript
import { Markdown } from "@sdxc/markdown";
import { toPlainText } from "@sdxc/markdown/plain";

export const dropDrafts = {
	tag(node) {
		if (node.name === "draft") return null;
	},
	async image(node) {
		return { ...node, src: await signImageURL(node.src) };
	},
} satisfies Markdown.Visitor;

let headingTexts: string[] = [];
Markdown.walk(document, {
	heading(node) {
		headingTexts.push(toPlainText(node)); // returns nothing: a read-only traversal
	},
});

let result = await Markdown.walk(document, dropDrafts);
```

Declare exported visitors with `satisfies Markdown.Visitor`, never a type annotation: the walk
reads each handler's return type to decide whether it is asynchronous. A visitor can store its
own data on a node by augmenting the namespace; `Markdown.stringify` leaves such fields out.

```typescript
declare module "@sdxc/markdown" {
	namespace Markdown {
		interface Code {
			lineCount?: number;
		}
	}
}
```

## Pattern: Annotations, Tags And Comments

An annotation adds attributes to an existing block: on the same line for a heading or a fence,
on its own line above anything else. `#id` and `.class` are shorthands. A registered tag is a
node markdown has no syntax for, written like an element, with its attributes checked by a
schema at parse time. `{/* … */}` is a comment every renderer omits and `stringify` keeps.

```text
## Getting started {% #getting-started .lead %}

{% .wide %}

| Plan    | Seats |
| ------- | ----- |
| Starter | 5     |

<callout type="warning">
Deleting a workspace also deletes its **history**.
</callout>

Press <kbd>Cmd</kbd> then <kbd>K</kbd>. {/* TODO: confirm the shortcut */}

> [!NOTE]
> Alerts parse to an `alert` node with a `kind`.
```

```tsx
import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { unwrap } from "@sdxc/result";
import * as s from "remix/data-schema";

let options = {
	tags: {
		callout: { attributes: s.object({ type: s.enum_(["info", "warning"]) }) },
		kbd: { content: "inline" },
		video: { content: "none", attributes: s.object({ src: s.string() }) },
	},
} satisfies Markdown.Options;

let { document } = unwrap(Markdown.parse(source, options));

toRemix(document, { components: { callout: Callout, kbd: Kbd, video: Video, alert: Alert } });
```

`content` is `"blocks"` (the default; children are block markdown), `"inline"`, `"none"` (a
self-closing tag) or `"mixed"`: blocks when the opening tag is alone on its line, inline content
anywhere else, with the node's `display` (`"block"` or `"inline"`) passed to its component. Unregistered names stay raw HTML. Attribute values are a quoted string, a bare
key for `true`, or braces holding a number, boolean, `null`, `$variable` (with a dotted path such
as `$plan.price`), array or object: `options={{ stacked: true, width: $width }}`.

## Pattern: Variables Filled Per Render

`{% $name %}` in text and `{$name}` in an attribute parse to `variable` nodes, so one cached
document serves every reader and `stringify` writes the template back.

```typescript
import { Markdown } from "@sdxc/markdown";
import { headings } from "@sdxc/markdown/plugin/headings";
import { variables } from "@sdxc/markdown/plugin/variables";
import { isFailure } from "@sdxc/result";

// source: "## Welcome to {% $product %}\n\nYour plan costs {% $plan.price %} a month."
let filled = Markdown.walk(cachedDocument, variables({ product: "Acme", plan }));
if (isFailure(filled)) throw filled.error; // "No value for $plan.price" at its position

let result = Markdown.walk(filled.data, headings());
```

Fill variables in their own walk before a visitor that reads the text they produce, such as
`headings()`. Pass the `tags` and `html` options the document was parsed with as the second argument, and
`missing: "keep"` for a preview that shows unfilled holes.

## Pattern: Allowlisted HTML

Raw HTML stays escaped text unless `options.html` names the element and the attributes it may
carry. An allowlisted element parses to an `element` node with markdown children, and every
renderer draws it as itself.

```typescript
import { Markdown } from "@sdxc/markdown";

let options = {
	html: { details: ["open"], summary: [], sup: [], a: ["href", "title"], br: [] },
} satisfies Markdown.Options;

let result = Markdown.parse(
	"<details open>\n<summary>What is **retry**?</summary>\n\nA failed check runs again.\n</details>\n\nE = mc<sup>2</sup>",
	options,
);
```

An attribute outside the list is a parse error, `on*` handlers are always refused, and URL
attributes take only relative, `http`, `https`, `mailto` and `tel` URLs. Elements markdown already
spells (`p`, `h1`, `ul`, `table`, `pre`) and script or raw-text elements cannot be allowlisted.

## Pattern: Embeds And Server-Rendered Frames

A URL pasted on its own line becomes an embed tag, and a `frame` tag holds a region a server route
renders per request inside otherwise static prose.

```text
https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=90

<frame src="/frames/counter">
Loading the counter…
</frame>
```

```tsx
import { Markdown } from "@sdxc/markdown";
import { embeds, gist, youtube } from "@sdxc/markdown/plugin/embeds";
import { FRAME_TAG } from "@sdxc/markdown/plugin/frames";
import { FrameTag, toRemix } from "@sdxc/markdown/remix";
import { unwrap } from "@sdxc/result";

let { document } = unwrap(Markdown.parse(source, { tags: { frame: FRAME_TAG } }));
let embedded = unwrap(Markdown.walk(document, embeds([youtube(), gist()])));

toRemix(embedded, { components: { youtube: YouTube, gist: Gist, frame: FrameTag } });
```

Register a component for every provider: an embed tag has no children, so without one it renders
nothing. Matching reads the URL alone and never fetches it.

## Pattern: Lint Content In CI

```typescript
import { Markdown } from "@sdxc/markdown";
import { lint } from "@sdxc/markdown/plugin/lint";
import { unwrap } from "@sdxc/result";

let file = "docs/getting-started.md";
let { document } = unwrap(Markdown.parse(source));

let problems = lint(document, {
	rules: { "single-h1": false },
	ids: ["comments"],
	custom: {
		"no-todo"(node, report) {
			if (node.type === "text" && node.value.includes("TODO")) report("TODO left in the copy");
		},
	},
});

let lines = problems.map((p) => `${file}:${p.position.start.line} ${p.message} (${p.rule})`);
if (lines.length > 0) process.exitCode = 1;
```

A writer silences a rule where it is wrong with a comment beside the content, which CI then
respects: `{/* lint-disable-next-line broken-anchor -- generated at build */}`, or
`lint-disable` and `lint-enable` around a stretch.

## Compared With Other Parsers

What each library does out of the box. "Plugin" names the package that adds a feature.

| Feature                     | @sdxc/markdown                            | unified (remark + rehype)             | Markdoc                         | markdown-it                       | marked                  |
| --------------------------- | ----------------------------------------- | ------------------------------------- | ------------------------------- | --------------------------------- | ----------------------- |
| CommonMark                  | 648 / 652 examples                        | Full                                  | Partial (no raw HTML)           | Full                              | Partial                 |
| GFM tables, strikethrough   | Yes                                       | `remark-gfm`                          | Yes                             | Yes                               | Yes                     |
| GFM task lists, autolinks   | Yes                                       | `remark-gfm`                          | No                              | Plugin, `linkify` option          | Yes                     |
| Footnotes                   | Yes                                       | `remark-gfm`                          | No                              | `markdown-it-footnote`            | `marked-footnote`       |
| GitHub alerts               | Yes                                       | `remark-github-blockquote-alert`      | No                              | `markdown-it-github-alerts`       | `marked-alert`          |
| Tree                        | Typed JSON AST                            | Typed mdast / hast                    | AST                             | Flat token stream                 | Token tree              |
| Source positions            | Line, column, offset                      | Line, column, offset                  | Line only                       | Line ranges of blocks             | No                      |
| Frontmatter                 | Parsed YAML, schema-validated             | `remark-frontmatter` + `vfile-matter` | Raw string                      | Plugin                            | Plugin                  |
| Tags and annotations        | `{% tag %}`, `{% #id .class %}`           | `remark-directive` (`:::name{#id}`)   | `{% tag %}`, `{% #id .class %}` | `markdown-it-attrs`, `-container` | Extension API           |
| Variables                   | `{% $name %}`, plugin                     | No                                    | `{% $name %}`                   | No                                | No                      |
| Raw HTML                    | Allowlist, positioned errors              | `rehype-raw` + `rehype-sanitize`      | Escaped                         | On or off                         | Passed through          |
| Heading ids, contents       | `plugin/headings`                         | `rehype-slug`, `remark-toc`           | Annotation only                 | `markdown-it-anchor`              | `marked-gfm-heading-id` |
| Smart punctuation           | `plugin/typography`                       | `remark-smartypants`                  | No                              | `typographer` option              | `marked-smartypants`    |
| GitHub, GitLab, Linear refs | `plugin/cross-references`, found at parse | `remark-github`                       | No                              | Custom rule                       | Custom extension        |
| Wiki links                  | `plugin/cross-references`                 | `remark-wiki-link`                    | No                              | `markdown-it-wikilinks`           | Custom extension        |
| Write back to Markdown      | Yes, normalized round-trip                | `remark-stringify`                    | `Markdoc.format`                | No                                | No                      |
| Content lint                | `plugin/lint`                             | `remark-lint`                         | `Markdoc.validate` (schema)     | No                                | No                      |
| Renders to                  | HTML, plain text, Remix                   | HTML, React and more                  | HTML, React                     | HTML                              | HTML                    |
| Errors                      | `Result` with a position                  | Messages on the vfile                 | Validation errors               | None                              | Throws                  |
| Direct dependencies         | 4                                         | 13 packages, ~125 installed           | 0                               | 6                                 | 0                       |

## Performance

Rendering Markdown and reading frontmatter against marked, markdown-it, micromark with
`micromark-extension-gfm`, unified (`remark-parse`, `remark-gfm`, `remark-rehype`,
`rehype-stringify`), gray-matter, front-matter and MDX:

- **To HTML**: a generated post, guide and reference page (1.5 KB, 12 KB and 130 KB) from source
  to HTML: headings, paragraphs with strong, emphasis, nested emphasis, code spans, links, images
  and strikethrough, loose and nested lists, ordered lists, a fenced code block, a GFM table, block
  quotes and thematic breaks.
- **To a tree**: the 12 KB guide into each library's own tree: this package's AST, marked's tokens,
  markdown-it's token stream and remark's mdast. micromark builds no tree.
- **Frontmatter**: a post's YAML frontmatter (strings, a nested map, a list, a boolean and a number)
  read into an object, the body left unparsed.
- **Components**: a post whose every section holds an inline `<badge>` and a block `<callout>`
  wrapping Markdown, rendered to HTML: registered tags drawn by `toHTML` tag renderers here, and
  `@mdx-js/mdx`'s `evaluate` with `remark-gfm` rendered by React's `renderToString` for MDX.

Every library's HTML equals this package's on every row, checked before timing, once both are
brought to one form: whitespace between tags, `<hr>` against `<hr />`, `&#x3C;` against `&lt;`,
`"` against `&quot;` and `<ol start="1">` against `<ol>` mean the same document, and the `md-`
classes this package adds for stylesheets (and the `language-` class it repeats on `<pre>`) are
removed. The documents keep to what every library renders alike: lists are loose, since this
package wraps every list item's text in `<p>`, and there are no footnotes, alerts or task lists,
whose markup each library writes its own way. The trees differ in shape, so the HTML rows prove the
parse. Every library reads the same frontmatter. Markdoc is left out, since it renders soft breaks,
tables and its wrapper differently. Each row repeats its work as many times as its name says, so a
call lasts a few milliseconds.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.5.0 and Node 26.15.1 on 2026-12-23, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.5.0                                 | @sdxc/markdown | marked 18.4.2 | markdown-it 15.1.0 | micromark 4.0.3 + gfm | unified 11.0.5 (remark + rehype) | gray-matter 4.0.3 | front-matter 4.0.2 | @mdx-js/mdx 3.1.1 + React |
| ----------------------------------------- | -------------: | ------------: | -----------------: | --------------------: | -------------------------------: | ----------------: | -----------------: | ------------------------: |
| post to HTML (1.5 KB) ×100                |      4.3 (5.1) |     6.9 (7.9) |          4.4 (5.1) |           57.8 (67.1) |                      76.7 (85.4) |                   |                    |                           |
| guide to HTML (12 KB) ×10                 |      2.8 (3.6) |     4.9 (5.1) |          3.1 (3.3) |           39.6 (44.3) |                      56.3 (59.3) |                   |                    |                           |
| reference page to HTML (130 KB)           |      3.4 (4.6) |     5.7 (7.6) |          4.0 (5.1) |           45.0 (53.0) |                      58.7 (70.1) |                   |                    |                           |
| guide to a tree (12 KB) ×10               |      2.4 (3.2) |     4.9 (6.3) |          2.6 (3.0) |                       |                      48.6 (64.1) |                   |                    |                           |
| frontmatter of a post ×1,000              |      1.4 (1.7) |               |                    |                       |                                  |         3.4 (3.9) |          3.8 (4.8) |                           |
| post with components to HTML (1.5 KB) ×50 |      2.4 (2.9) |               |                    |                       |                                  |                   |                    |               62.9 (73.2) |

| Node 26.15.1                              | @sdxc/markdown | marked 18.4.2 | markdown-it 15.1.0 | micromark 4.0.3 + gfm | unified 11.0.5 (remark + rehype) | gray-matter 4.0.3 | front-matter 4.0.2 | @mdx-js/mdx 3.1.1 + React |
| ----------------------------------------- | -------------: | ------------: | -----------------: | --------------------: | -------------------------------: | ----------------: | -----------------: | ------------------------: |
| post to HTML (1.5 KB) ×100                |      3.8 (4.0) |     7.7 (7.9) |          4.3 (4.4) |           50.0 (51.3) |                      80.7 (82.0) |                   |                    |                           |
| guide to HTML (12 KB) ×10                 |      2.8 (3.1) |     5.3 (5.7) |          3.1 (3.6) |           43.5 (49.7) |                      66.9 (76.6) |                   |                    |                           |
| reference page to HTML (130 KB)           |      3.5 (4.0) |     7.1 (9.6) |          3.8 (4.6) |           44.0 (51.2) |                      69.3 (85.5) |                   |                    |                           |
| guide to a tree (12 KB) ×10               |      2.1 (2.6) |     4.8 (5.1) |          2.4 (2.6) |                       |                      54.0 (59.9) |                   |                    |                           |
| frontmatter of a post ×1,000              |      1.8 (1.9) |               |                    |                       |                                  |         4.7 (5.3) |          4.7 (4.8) |                           |
| post with components to HTML (1.5 KB) ×50 |      2.3 (2.5) |               |                    |                       |                                  |                   |                    |               77.0 (92.7) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published,
written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one
release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no
compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/markdown": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
