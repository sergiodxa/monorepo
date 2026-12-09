---
title: Link issues, mentions and wiki pages in markdown
description: Find issue numbers, mentions, ticket keys and wiki links while a document parses, check which exist in one lookup, and link only those.
section:
    title: Markdown
    order: 8
order: 3
lastUpdated: 2026-12-09
outcomes:
    - "How to find GitHub, GitLab and Linear references while a document parses"
    - "How to check which references exist before linking them"
    - "How to link `[[Page]]` wiki links and mentions of your own users"
---

People who write release notes, comments and wiki pages refer to things by shorthand: `#123`
for an issue, `ENG-381` for a ticket, `@ana` for a person, `[[Setup]]` for another page.
[`@sdxc/markdown`](/pkg/markdown) finds those while it parses, lists them in the result, and
links them in a walk. Between the two you look them up, so a reference to something that does
not exist stays the text it was written as instead of becoming a broken link.

```bash
npm add @sdxc/markdown @sdxc/result
```

## Name the references a document may hold

Each kind of reference is a syntax from `@sdxc/markdown/plugin/cross-references`. Keep the list
in one module, since the parse and the walk both take it:

```typescript {% title="app/services/content/references.ts" %}
import { github, linear } from "@sdxc/markdown/plugin/cross-references";

export const REFERENCES = [
	github({ repository: "acme/app" }),
	linear({ teams: ["ENG"], workspace: "acme" }),
] as const;
```

`github()` recognizes `#123`, `owner/repo#123`, `@user` and commit SHAs; `#123` and a bare SHA
belong to `repository`. `linear()` recognizes ticket keys for the `teams` you list, so `ENG-381`
is a reference and `ISO-8601` stays text. `gitlab({ project })` covers GitLab's `!42` merge
requests, `&3` epics, `~label` and the rest, and every syntax takes `kinds` to recognize fewer.

The `as const` keeps each syntax's type, which the walk uses to type what it hands you.

## Parse and link in one pass

Pass the list to `Markdown.parse` as `crossReferences`, then walk the document with the
`crossReferences()` visitor:

```typescript {% title="app/services/content/release-notes.ts" %}
import { Markdown } from "@sdxc/markdown";
import { crossReferences } from "@sdxc/markdown/plugin/cross-references";
import { unwrap } from "@sdxc/result";

import { REFERENCES } from "~/app/services/content/references";

export function releaseNotes(source: string) {
	let { document } = unwrap(
		Markdown.parse(source, { crossReferences: REFERENCES }),
	);
	return unwrap(Markdown.walk(document, crossReferences(REFERENCES)));
}
```

`Fixes #12, thanks @ana` renders with `#12` linked to `github.com/acme/app/issues/12` and `@ana`
to that user's profile. A reference inside code, a link or an image's text stays text, as does one
escaped with a backslash, so `` `#12` `` and `\#12` read as written.

`Markdown.stringify` writes each reference in the parsed document back as the author wrote it,
so a round trip leaves the source unchanged; after the walk, a linked one is a markdown link.

## Check the references exist before linking them

The parse result lists every reference in `crossReferences`, in source order and typed from the
syntaxes. Look them up in one request, then pass `href` to the visitor. It replaces each
syntax's own URL, and returning `undefined` keeps a reference as text:

```typescript {% title="app/services/content/release-notes.ts" %}
import { Markdown } from "@sdxc/markdown";
import { crossReferences } from "@sdxc/markdown/plugin/cross-references";
import { unwrap } from "@sdxc/result";

import { REFERENCES } from "~/app/services/content/references";
import { findIssues } from "~/app/services/issues";

export async function releaseNotes(source: string) {
	let { document, crossReferences: found } = unwrap(
		Markdown.parse(source, { crossReferences: REFERENCES }),
	);

	let numbers = found.flatMap((ref) =>
		ref.source === "github" && ref.kind === "issue" ? [ref.number] : [],
	);
	let issues = await findIssues(numbers);

	return unwrap(
		Markdown.walk(
			document,
			crossReferences(REFERENCES, {
				href(ref) {
					if (ref.source === "linear")
						return `https://linear.app/acme/issue/${ref.team}-${ref.number}`;
					if (ref.kind === "issue") return issues.get(ref.number)?.url;
					if (ref.kind === "user") return `/people/${ref.name}`;
					return undefined;
				},
			}),
		),
	);
}
```

Inside `href`, `ref.kind === "issue"` narrows to the fields an issue carries, so `ref.number` is
a number; `ref.written` is the text as the author wrote it, for a lookup keyed on that. Commits
stay text here because `href` returns nothing for them.

## Link wiki pages

`wiki()` recognizes `[[Page]]` and `[[Page|label]]`. A linked page shows its label, or its name
when there is none. A wiki has no URL until you know the page exists, so look the names up and
link the ones you find:

```typescript {% title="app/services/wiki/render.ts" %}
import { Markdown } from "@sdxc/markdown";
import { crossReferences, wiki } from "@sdxc/markdown/plugin/cross-references";
import { headings } from "@sdxc/markdown/plugin/headings";
import { unwrap } from "@sdxc/result";

import { findPageSlugs } from "~/app/models/pages";

const SYNTAX = [wiki()] as const;

export async function renderPage(source: string) {
	let { document, crossReferences: found } = unwrap(
		Markdown.parse(source, { crossReferences: SYNTAX }),
	);
	let slugs = await findPageSlugs(found.map((page) => page.target));

	let linked = unwrap(
		Markdown.walk(
			document,
			crossReferences(SYNTAX, {
				href: ({ target }) =>
					slugs.has(target) ? `/wiki/${slugs.get(target)}` : undefined,
			}),
		),
	);
	return unwrap(Markdown.walk(linked, headings()));
}
```

A page nobody has written yet reads as `[[Draft]]`, which tells the reader the page is missing
and gives the author the name to create. The same list of targets is what a "pages that link
here" index stores.

`headings()` runs in a second walk. A walk reaches a heading before the links inside it, so in
the same walk `## [[API|Reference]]` would take its id from the text as written; after the
links, its id is `reference`.

## Mention your own users

`custom()` builds a syntax from a pattern, for references no preset covers: mentions of your
site's users, `INC-17` incidents, `RFC 9110`. Its match reads as `{ value }`, from a group named
`value` or the first group:

```typescript {% title="app/services/comments/render.ts" %}
import { Markdown } from "@sdxc/markdown";
import { breaks } from "@sdxc/markdown/plugin/breaks";
import { crossReferences, custom } from "@sdxc/markdown/plugin/cross-references";
import { unwrap } from "@sdxc/result";

const MENTIONS = [
	custom({
		kind: "mention",
		source: "people",
		pattern: /(?<![\w@])@(?<value>[a-z\d_]{2,30})\b/,
		href: ({ value }) => `/people/${value}`,
	}),
] as const;

export function renderComment(source: string) {
	let { document, crossReferences: mentions } = unwrap(
		Markdown.parse(source, { crossReferences: MENTIONS }),
	);
	let walked = unwrap(
		Markdown.walk(
			document,
			Markdown.compose(breaks(), crossReferences(MENTIONS)),
		),
	);
	return { document: walked, notify: mentions.map((mention) => mention.value) };
}
```

The lookbehind keeps the pattern out of email addresses, and `notify` is the list of people to
tell about the comment, read from the same parse. `breaks()` keeps the line breaks a person
typed, as a comment box expects.

## Test it

Assert on what a reader sees: a known reference becomes a link, an unknown one stays as written.

```typescript {% title="app/services/wiki/render.test.ts" %}
import { toHTML } from "@sdxc/markdown/html";
import { expect, test, vi } from "vitest";

vi.mock("~/app/models/pages", () => ({
	findPageSlugs: async () => new Map([["Setup", "setup"]]),
}));

let { renderPage } = await import("~/app/services/wiki/render");

test("links pages that exist and keeps the rest as written", async () => {
	let html = toHTML(await renderPage("See [[Setup|the setup]] and [[Draft]]."));

	expect(html).toBe(
		'<p>See <a href="/wiki/setup">the setup</a> and [[Draft]].</p>',
	);
});
```

## Where to go next

- [Link issues and people in comments](/pkg/wysiwyg/guides/cross-reference-comments) — the same
  references highlighted and suggested while a comment is typed.
- [Anchor, polish and lint markdown](/pkg/markdown/guides/plugins) — the plugins
  to compose with these links in the same walk.
- [A markdown content pipeline](/pkg/markdown/guides/pipeline) — the schema, loader
  and route a rendered page slots into.
- [`@sdxc/markdown`](/pkg/markdown) — every syntax, the kinds each one recognizes, and the
  fields of each kind.
