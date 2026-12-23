# @sdxc/highlight

Syntax highlighting as tokens, with a markdown walk visitor and a stylesheet.

A highlighter's output is a sequence of runs, each labelled with what it is. This package
returns those runs, so a caller renders them as components, as markup or as inline styles. A
grammar is a plain value a module exports: no global registry, no import order to get right.

## Installation

```sh
npm add @sdxc/highlight
```

The root entry has no dependencies. The `./markdown` entry walks documents from
[`@sdxc/markdown`](https://www.npmjs.com/package/@sdxc/markdown), whose walk answers a `Result`
from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result).

## Usage

### Load the stylesheet

Tokens carry classes, not colours: `@sdxc/highlight/styles.css` paints them. Load it once per
page, from the document layout, after any theme stylesheet whose `--highlight-*` properties
should win:

```tsx
import "@sdxc/highlight/styles.css";
```

Or from your own CSS:

```css
@import "@sdxc/highlight/styles.css";
```

The defaults switch between a light and a dark palette by `color-scheme`, so declare the schemes
your page supports on `<html>`; a page that declares none reads the light palette.

```html
<html style="color-scheme: light dark"></html>
```

### Tokenize source

```typescript
import { tokenize } from "@sdxc/highlight";

let tokens = tokenize("let x = 1;", "ts");
// [
//   { type: "keyword", value: "let" },
//   { type: "plain", value: " x " },
//   { type: "operator", value: "=" },
//   { type: "plain", value: " " },
//   { type: "number", value: "1" },
//   { type: "punctuation", value: ";" },
// ]
```

The language is taken as an author writes it on a fence: `ts`, `sh`, `yml` or `TSX` resolve to
their grammar, and a language with no grammar comes back as one `plain` token.

### Render tokens as components

```tsx
import type { Handle } from "remix/component";

import { tokenize } from "@sdxc/highlight";

import "@sdxc/highlight/styles.css";

function CodeBlock(handle: Handle<{ code: string; language: string }>) {
	return () => {
		let { code, language } = handle.props;
		return (
			<pre>
				<code className={`language-${language}`}>
					{tokenize(code, language).map((token, index) =>
						token.type === "plain" ? (
							token.value
						) : (
							<span key={index} className={`token ${token.type}`}>
								{token.value}
							</span>
						),
					)}
				</code>
			</pre>
		);
	};
}
```

The stylesheet colours `.token.<type>` and the text of any `language-*` block.

### Render a string

```typescript
import { highlight } from "@sdxc/highlight";

let markup = highlight('let name = "x";', "ts");
// '<span class="token keyword">let</span> name <span class="token operator">=</span> …'
```

Every value is escaped, so the result is safe inside a `<pre><code>`.

### Paint a parsed document

```typescript
import { highlight } from "@sdxc/highlight/markdown";
import { Markdown } from "@sdxc/markdown";
import { isFailure } from "@sdxc/result";

let painted = Markdown.walk(document, highlight);
if (isFailure(painted)) throw painted.error;

for (let node of painted.data.children) {
	if (node.type === "code") node.tokens; // Token[]
}
```

The walk is synchronous, so painting inside a render path needs no `await`.

### Highlight, number and diff lines

A fence's annotation marks lines, and both `@sdxc/markdown` renderers draw them:

````typescript
let source = [
	'```ts {% highlight="3" numbers diff %}',
	"+let added = true;",
	"-let removed = true;",
	"let kept = true;",
	"```",
].join("\n");
````

`highlight` takes lines and ranges counted from 1, `numbers` numbers every line (`numbers={10}`
starts at 10), and `diff` marks lines starting with `+` or `-`, painting the rest in the fence's
language. The node gains `lines`, one `CodeLine` (`{ tokens, number?, highlighted?, diff? }`) per
line; `content` stays as written. `toHTML` draws each line as a `.md-code-line` row with
`data-line`, `data-highlighted` and `data-diff`, which `styles.css` paints, and `toRemix` styles
its rows itself.

## API

### `tokenize(code: string, language: string, options?: ScanOptions): Token[]`

Tokenizes source as a language, resolving aliases first. The tokens arrive in source order and
cover the input exactly once; a language with no grammar yields one `plain` token, and empty
source an empty list.

### `tokenizeLines(code: string, language: string, options?: ScanOptions): Line[]`

Tokenizes source into one entry per line, each holding the line's tokens (without its newline)
and the mode stack the line ends in. Pass a line's `state` back to scan the lines after it on
their own, such as a diff hunk or the context expanded around one:

```typescript
import { tokenizeLines } from "@sdxc/highlight";

let lines = tokenizeLines(file, "ts");
// Later, only lines 42–60, from the state line 41 ended in:
let chunk = tokenizeLines(lines42to60, "ts", { state: lines[40]?.state });
```

A chunk is scanned as its own text, so a pattern that looks behind its first line sees nothing
there: a key on the line after a `{` can paint as plain text.

### `highlight(code: string, language: string, options?: ScanOptions): string`

Highlights source into `<span class="token …">` markup, escaping every value it writes. `plain`
runs are written as escaped text without a span.

### `normalizeLanguage(language: string): string`

Lowercases a fence's language and follows an alias when one applies; an unknown name comes back
lowercased, still usable as a class name.

```typescript
normalizeLanguage("SH"); // "bash"
normalizeLanguage("txt"); // "plain"
normalizeLanguage("hcl"); // "hcl"
```

Aliases: `js`, `ts`, `py`, `rb`, `sh`, `shell`, `yml`, `gql`, `md`, `mdx`, `rest` (`http`),
`jsonc` (`json`), `xml`, `svg`, `rss`, `atom`, `mathml`, `erb` (`html`), and `text`, `txt`,
`plaintext`, `env`, `dotenv` (`plain`).

### `languages: Record<string, Grammar>`

Every bundled grammar by name: `bash`, `css`, `diff`, `graphql`, `html`, `http`, `javascript`,
`json`, `jsx`, `liquid`, `markdown`, `plain`, `python`, `ruby`, `sql`, `tsx`, `typescript`, `yaml`.

### `scan(code: string, grammar: Grammar, options?: ScanOptions): Token[]`

Scans source with a grammar directly, skipping the registry and aliases. Characters no rule
claims accumulate into `plain` runs, and adjacent runs of the same type arrive merged.

Each position tries only the rules whose pattern can start with the character there, in the
mode's order, and a run of characters no rule can start is taken in one step, so a scan costs
what the source is long rather than its length times the grammar's size.

### `scanLines(code: string, grammar: Grammar, options?: ScanOptions): Line[]`

`tokenizeLines` for a grammar you hold.

### `compose(...parts: Array<Record<string, Rule[]>>): Grammar`

Merges grammars mode by mode, earlier parts' rules tried first. A part without `main` merges the
same way, so a set of modes joins a grammar.

### `highlight` from `@sdxc/highlight/markdown`

A `Markdown.Visitor` with one `code` handler: it resolves the block's language (`plain` when it
names none), tokenizes the body and returns a copy of the node with the normalized `language` and
its `tokens`. `content`, `attributes` and `position` are kept, and it spreads into a visitor
alongside other handlers.

### `@sdxc/highlight/styles.css`

One rule per token type, each reading a `--highlight-<type>` custom property, plus
`--highlight-text` for the block. It sets colour only and ships light and dark defaults as
`light-dark()` pairs, resolved in the `color-scheme` of each block's element.

### Types

#### `Token`

```typescript
interface Token {
	type: Token.Type;
	value: string;
}
```

#### `Token.Type`

The closed set of twenty run kinds: `attr-name`, `attr-value`, `boolean`, `builtin`,
`class-name`, `comment`, `constant`, `deleted`, `function`, `inserted`, `keyword`, `number`,
`operator`, `plain`, `property`, `punctuation`, `regex`, `string`, `tag`, `variable`.

`builtin` covers names the language provides, `class-name` types and classes, `property` keys
of any kind, `tag` markup tag names and CSS selectors, `variable` sigil-marked names, and
`inserted`/`deleted` the sides of a diff.

#### `ScanOptions`

```typescript
interface ScanOptions {
	maxLineLength?: number; // default 2000
	state?: Line.State; // default ["main"]
}
```

`maxLineLength` is how many characters of a line the grammar reads; the rest of a longer line is
one `plain` run, so a minified file paints at once and the next line reads normally. Pass
`Infinity` to read every line in full. `state` is the mode stack to start in.

#### `Line`

```typescript
interface Line {
	tokens: Token[];
	state: Line.State; // readonly string[], innermost mode last
}
```

#### `Rule`

```typescript
interface Rule {
	type: Token.Type;
	match: RegExp;
	push?: string;
	pop?: true;
}
```

`match` carries the
[sticky flag](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/sticky)
and matches at least one character. `push` enters a mode and `pop` leaves the current one; a
rule uses one or the other.

#### `Grammar`

```typescript
interface Grammar {
	main: Rule[];
	[mode: string]: Rule[];
}
```

Scanning starts in `main`; every other entry is a mode a rule pushes.

#### `Markdown.Code["tokens"]`

The `./markdown` entry augments `@sdxc/markdown`'s code node with `tokens?: Token[]`. It is
derived data: serializing the document writes `content` and drops `tokens`.

## Pattern: Server-Rendered Code Blocks

Load the stylesheet once and emit markup for each block, with the `language-*` class the
stylesheet reads for the block's text colour.

```typescript
import { highlight, normalizeLanguage } from "@sdxc/highlight";

import "@sdxc/highlight/styles.css";

function codeBlock(code: string, language: string) {
	let name = normalizeLanguage(language);
	return `<pre><code class="language-${name}">${highlight(code, name)}</code></pre>`;
}
```

## Pattern: Paint And Rewrite In One Walk

Visitors merge, so the highlighter spreads into a visitor that also rewrites other nodes, and a
renderer reads `tokens` off each code node.

```typescript
import { highlight } from "@sdxc/highlight/markdown";
import { Markdown } from "@sdxc/markdown";
import { isFailure } from "@sdxc/result";

let result = Markdown.walk(document, {
	...highlight,
	link(node) {
		return { ...node, href: new URL(node.href, "https://example.com").href };
	},
});
if (isFailure(result)) throw result.error;

for (let node of result.data.children) {
	if (node.type === "code") renderTokens(node.tokens ?? [], node.language);
}
```

## Pattern: Inline Colours Without A Stylesheet

An email client loads no stylesheet, so colours go inline. A palette keyed by `Token.Type` paints
the types it names and leaves the rest as text; make it a full `Record` to have the compiler
demand all twenty.

```tsx
import type { Token } from "@sdxc/highlight";

import { tokenize } from "@sdxc/highlight";

let PALETTE: Partial<Record<Token.Type, string>> = {
	comment: "#6a737d",
	keyword: "#cf222e",
	string: "#032f62",
	number: "#005cc5",
	function: "#6f42c1",
};

function paint(code: string, language: string) {
	return tokenize(code, language).map((token, index) => {
		let color = PALETTE[token.type];
		if (!color) return token.value;
		return (
			<span key={index} style={{ color }}>
				{token.value}
			</span>
		);
	});
}
```

## Pattern: Theming The Stylesheet

Declare the properties for the roles you want to change after loading the stylesheet; the rest
keep their defaults. Weight, face, padding and borders go in your own rules on the same classes.

```css
@import "@sdxc/highlight/styles.css";

:root {
	--highlight-comment: #8b949e;
	--highlight-keyword: #ff7b72;
	--highlight-string: #a5d6ff;
}

.token.comment {
	font-style: italic;
}
```

## Pattern: Writing A Grammar

A grammar is a record of modes, each a list of rules tried in order at the cursor. Anything no
rule claims becomes `plain`, so a grammar works from its first rule. Put a language the registry
lacks in front of `tokenize`:

```typescript
import type { Grammar } from "@sdxc/highlight";

import { normalizeLanguage, scan, tokenize } from "@sdxc/highlight";

let ini: Grammar = {
	main: [
		{ type: "comment", match: /[#;][^\n]*/y },
		{ type: "tag", match: /\[[^\]\n]*\]/y },
		{ type: "property", match: /[A-Za-z_][\w.]*(?=\s*=)/y },
		{ type: "operator", match: /=/y },
		{ type: "string", match: /"(?:\\[\s\S]|[^"\\\n])*"?/y },
	],
};

function highlightAny(code: string, language: string) {
	return normalizeLanguage(language) === "ini" ? scan(code, ini) : tokenize(code, language);
}
```

Rule order is priority, so a comment rule goes above an operator rule that would claim its first
character. Keep patterns linear, with no nested quantifiers over the same characters, so
highlighting costs what the block is long. A pattern that reads a word and then looks ahead,
like `[\w-]+(?=\()`, gets a `(?<![\w-])` lookbehind so a long word with no match after it is
read once, from its start.

## Pattern: Nested Modes And Composed Grammars

A region is a mode: a rule with `push` enters it and one with `pop` returns to the mode before.
A construct that nests inside itself pushes its own mode again, so the matching brace closes it.
`compose` layers these modes over an existing grammar, its rules tried first.

```typescript
import type { Rule } from "@sdxc/highlight";

import { compose, scan } from "@sdxc/highlight";

import { ini } from "./ini.js";

let expression: Rule[] = [
	{ type: "number", match: /\d+/y },
	{ type: "variable", match: /[A-Za-z_]\w*/y },
	{ type: "operator", match: /[+\-*\/]/y },
];

let templated = compose(
	{
		main: [{ type: "punctuation", match: /\$\{/y, push: "interpolation" }],
		interpolation: [
			{ type: "punctuation", match: /\}/y, pop: true },
			{ type: "punctuation", match: /\{/y, push: "interpolation" },
			...expression,
		],
	},
	ini,
);

let tokens = scan("port = ${base + 80}\n", templated);
```

## Performance

Each row highlights the same source with every library and checks the result before timing it:
the text inside the markup, with tags removed and entities decoded, must equal the source, so
every library escaped `&`, `<` and `>` (the inputs hold all three) and dropped no text.

- **Source to markup**, against [Prism](https://prismjs.com) (`Prism.highlight`),
  [highlight.js](https://highlightjs.org) (`hljs.highlight`) and [Shiki](https://shiki.style)
  (`codeToHtml`), each with only the grammars the rows read loaded. Shiki runs on its JavaScript
  regex engine with the `github-light` theme, both loaded before timing; it writes a `<pre>` with
  inline colours, the others class names. highlight.js reads the TSX row with its TypeScript
  grammar, which has no separate TSX mode. Short inputs repeat in one call, as the row's `×N`
  says.
- **Source to tokens**: `tokenize` against `Prism.tokenize` and Shiki's `codeToTokensBase`.
  highlight.js has no token API.
- **A post's fences**: `Markdown.parse`, the `./markdown` visitor and `toHTML` from
  `@sdxc/markdown`, against unified (`remark-parse`, `remark-rehype`, `rehype-stringify`) with
  each library's rehype plugin painting the same fences. The row includes parsing and rendering
  the Markdown, where `@sdxc/markdown` is itself faster than unified.

Token boundaries differ between libraries (Prism nests tokens, Shiki splits by theme colour),
so the rows compare the same source highlighted, not identical markup. Highlighting reads at
most `maxLineLength` characters of a line (2,000 by default); no input here has a longer line.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.5.0 and Node 26.15.1 on 2026-12-23, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.5.0                                 | @sdxc/highlight | prismjs 1.30.0 | highlight.js 11.13.0 | shiki 4.6.1 (JS engine) | rehype-prism-plus 2.0.2 + unified | rehype-highlight 7.0.2 + unified | @shikijs/rehype 4.6.1 (JS engine) + unified |
| ----------------------------------------- | --------------: | -------------: | -------------------: | ----------------------: | --------------------------------: | -------------------------------: | ------------------------------------------: |
| TypeScript snippet (10 lines) ×300        |       1.3 (1.5) |      7.4 (7.8) |          10.2 (10.7) |             12.3 (13.2) |                                   |                                  |                                             |
| TypeScript file (300 lines) ×10           |       2.0 (2.3) |    11.3 (13.5) |          18.4 (20.2) |             27.2 (31.1) |                                   |                                  |                                             |
| TypeScript file (3,000 lines)             |       2.1 (2.8) |    11.9 (14.0) |          19.5 (20.7) |             28.4 (31.0) |                                   |                                  |                                             |
| TSX component (30 lines) ×50              |       1.0 (1.3) |      6.3 (6.7) |            6.5 (7.4) |              9.8 (11.6) |                                   |                                  |                                             |
| CSS stylesheet (300 lines) ×10            |      0.74 (1.1) |      3.3 (3.6) |            7.2 (7.5) |             13.6 (14.3) |                                   |                                  |                                             |
| HTML page (25 lines) ×50                  |     0.67 (0.93) |      4.0 (4.5) |            4.6 (5.1) |             12.1 (12.8) |                                   |                                  |                                             |
| JSON document (40 KB) ×10                 |       4.3 (4.7) |    21.2 (22.9) |          57.0 (63.2) |             36.8 (39.2) |                                   |                                  |                                             |
| shell script (25 lines) ×200              |     0.72 (0.96) |      8.6 (9.1) |           9.8 (10.2) |             23.6 (25.0) |                                   |                                  |                                             |
| TypeScript file (300 lines) to tokens ×10 |       1.6 (2.1) |      7.8 (8.3) |                      |             26.3 (29.6) |                                   |                                  |                                             |
| blog post (12 fences) to HTML ×10         |       3.5 (4.3) |                |                      |                         |                       83.0 (90.6) |                      43.5 (47.9) |                                 59.5 (64.2) |

| Node 26.15.1                              | @sdxc/highlight | prismjs 1.30.0 | highlight.js 11.13.0 | shiki 4.6.1 (JS engine) | rehype-prism-plus 2.0.2 + unified | rehype-highlight 7.0.2 + unified | @shikijs/rehype 4.6.1 (JS engine) + unified |
| ----------------------------------------- | --------------: | -------------: | -------------------: | ----------------------: | --------------------------------: | -------------------------------: | ------------------------------------------: |
| TypeScript snippet (10 lines) ×300        |       1.8 (1.9) |      8.1 (8.5) |          10.7 (15.5) |             12.8 (13.2) |                                   |                                  |                                             |
| TypeScript file (300 lines) ×10           |       2.8 (3.0) |    10.6 (10.9) |          16.2 (16.8) |             29.9 (31.8) |                                   |                                  |                                             |
| TypeScript file (3,000 lines)             |       3.2 (4.7) |    12.9 (14.5) |          19.1 (22.1) |             34.1 (39.3) |                                   |                                  |                                             |
| TSX component (30 lines) ×50              |       1.5 (1.6) |      6.2 (6.6) |            6.4 (7.1) |             11.0 (11.6) |                                   |                                  |                                             |
| CSS stylesheet (300 lines) ×10            |       1.3 (1.6) |      4.1 (5.2) |            6.5 (9.6) |             14.1 (14.8) |                                   |                                  |                                             |
| HTML page (25 lines) ×50                  |       1.1 (1.2) |      4.4 (6.1) |            5.0 (6.4) |             13.8 (15.0) |                                   |                                  |                                             |
| JSON document (40 KB) ×10                 |       6.0 (6.3) |    27.3 (28.8) |          61.5 (75.9) |             46.7 (57.2) |                                   |                                  |                                             |
| shell script (25 lines) ×200              |       1.0 (1.1) |      8.6 (8.9) |           9.5 (10.5) |             32.4 (34.0) |                                   |                                  |                                             |
| TypeScript file (300 lines) to tokens ×10 |       2.2 (2.5) |      6.6 (6.8) |                      |             30.8 (32.6) |                                   |                                  |                                             |
| blog post (12 fences) to HTML ×10         |       4.5 (4.7) |                |                      |                         |                     102.2 (112.1) |                      53.7 (60.0) |                                 65.4 (72.7) |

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
		"@sdxc/highlight": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
