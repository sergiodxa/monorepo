---
title: Link issues and people in comments
description: Build an issue tracker's comment box that highlights `#12`, `@ana` and commit SHAs as they are typed, suggests issues and people, and links them on the page.
section:
    title: Rich-text editor
    order: 1
order: 10
lastUpdated: 2026-12-09
outcomes:
    - "How to highlight known and unknown references while a comment is typed"
    - "How to suggest issues after `#` and people after `@`"
    - "How to link the references in the stored comment when the page renders"
---

In an issue tracker, people write `Fixes #12, thanks @ana` and expect links. The comment box
keeps those as the text they typed, so the stored Markdown reads the same in an email or an API
response, and the page links them when it renders. One list of syntaxes drives both: the editor
highlights what the page will link, as it is typed.

```bash
npm add @sdxc/wysiwyg @sdxc/markdown @sdxc/result
```

## Name the references once

The editor and the page take the same syntaxes, so keep them in one module both import:

```ts {% title="app/services/comments/references.ts" %}
import { github } from "@sdxc/markdown/plugin/cross-references";

export const REFERENCES = [github({ repository: "acme/app" })] as const;
```

`github()` recognizes `#12` and `owner/repo#12` issues, `@ana` users and commit SHAs; `#12` and
a bare SHA belong to `acme/app`.

## Build the comment box

`crossReferences` highlights every reference with the parser's own rules, and its `resolve`
asks your server which ones exist. `referenceSuggestions` opens a menu after `#`, and `mentions`
one after `@`:

```tsx {% title="resources/components/comment-box.tsx" %}
import type { Markdown } from "@sdxc/markdown";
import type { Handle } from "remix/component";

import {
	crossReferences,
	defaultExtensions,
	Editor,
	mentions,
	referenceSuggestions,
} from "@sdxc/wysiwyg";
import { WysiwygEditor, WysiwygSuggestions } from "@sdxc/wysiwyg/ui";
import { clientEntry, css } from "remix/component";

import { REFERENCES } from "~/app/services/comments/references";

type Issue = { written: string; title: string };
type Person = { label: string; name: string };

export const CommentBox = clientEntry(
	import.meta.url,
	function CommentBox(handle: Handle<{ name: string; document: string }>) {
		let references = crossReferences(REFERENCES, {
			async resolve(found, { signal }) {
				let response = await fetch("/references", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(found.map((reference) => reference.written)),
					signal,
				});
				return (await response.json()) as (true | null)[];
			},
		});
		let issues = referenceSuggestions<Issue>({
			async items(query, { signal }) {
				let response = await fetch(
					`/issues/search?${new URLSearchParams({ q: query })}`,
					{ signal },
				);
				return (await response.json()) as Issue[];
			},
		});
		let people = mentions<Person>({
			async items(query, { signal }) {
				let response = await fetch(
					`/people/search?${new URLSearchParams({ q: query })}`,
					{ signal },
				);
				return (await response.json()) as Person[];
			},
		});
		let editor = new Editor(
			JSON.parse(handle.props.document) as Markdown.Document,
			{ extensions: [...defaultExtensions(), references, issues, people] },
		);

		return () => (
			<div
				mix={css({
					"& *::highlight(reference)": { color: "LinkText" },
					"& *::highlight(reference-unknown)": {
						textDecoration: "wavy underline",
					},
				})}
			>
				<WysiwygEditor
					editor={editor}
					name={handle.props.name}
					aria-label="Comment"
				/>
				<WysiwygSuggestions
					suggestions={issues}
					editor={editor}
					aria-label="Issues"
				>
					{(issue) => `${issue.written} ${issue.title}`}
				</WysiwygSuggestions>
				<WysiwygSuggestions
					suggestions={people}
					editor={editor}
					aria-label="People"
				>
					{(person) => `@${person.label} ${person.name}`}
				</WysiwygSuggestions>
			</div>
		);
	},
);
```

- **Highlights** draw as `::highlight(reference)`, and as `::highlight(reference-unknown)` once
  `resolve` answers `null` for one. Each reference is asked about once, 300 ms after the writer
  stops typing, and a lookup aborts when its references leave the document.
- **`#`** lists what `/issues/search` returns, each with the `written` text a pick inserts, such
  as `#12`, followed by a space.
- **`@`** inserts `@ana` as plain text, since a person here has no `href`, so the page links it
  the way it links a handle typed out in full.

## Answer the lookup

`resolve` posts the references as written, and expects one answer per reference, in order.
`referenceMatcher` reads each one with the same rules:

```ts {% title="app/http/controllers/references.ts" %}
import { referenceMatcher } from "@sdxc/markdown/plugin/cross-references";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { findIssueNumbers } from "~/app/models/issue";
import { findHandles } from "~/app/models/user";
import { REFERENCES } from "~/app/services/comments/references";
import routes from "~/routes/web";

const MATCH = referenceMatcher(REFERENCES);

export default createAction(routes.references, async (ctx) => {
	let written = s.parse(s.array(s.string()), await ctx.request.json());
	let found = written.map((text) => MATCH(text)[0]);
	let issues = await findIssueNumbers(
		found.flatMap((ref) => (ref?.kind === "issue" ? [ref.number] : [])),
	);
	let people = await findHandles(
		found.flatMap((ref) => (ref?.kind === "user" ? [ref.name] : [])),
	);

	return Response.json(
		found.map((ref) => {
			if (ref?.kind === "user") return people.has(ref.name) || null;
			if (ref?.owner !== "acme" || ref.repo !== "app") return null;
			if (ref.kind === "commit") return true;
			return issues.has(ref.number) || null;
		}),
	);
});
```

A commit stays known here, since the tracker keeps no history to check it against.

## Store the comment

The field posts the document tree, and the server writes it as Markdown, as
[Validate a posted document](/pkg/wysiwyg/guides/validate-posted-documents) shows. References
are plain text in the tree, so the stored comment is exactly what was typed:

```md
Fixes #12 and #99, thanks @ana and @nobody. See 1a2b3c4d.
```

## Link the references on the page

Parse the stored comment with the same syntaxes, look up what it refers to in one query each,
and link with the `crossReferences` visitor. A reference whose `href` returns `undefined` stays
the text it was written as:

```tsx {% title="app/services/comments/render.tsx" %}
import { Markdown } from "@sdxc/markdown";
import { crossReferences } from "@sdxc/markdown/plugin/cross-references";
import { toRemix } from "@sdxc/markdown/remix";
import { unwrap } from "@sdxc/result";

import { findIssueNumbers } from "~/app/models/issue";
import { findHandles } from "~/app/models/user";
import { REFERENCES } from "~/app/services/comments/references";

export async function renderComment(body: string) {
	let { document, crossReferences: found } = unwrap(
		Markdown.parse(body, { crossReferences: REFERENCES }),
	);
	let issues = await findIssueNumbers(
		found.flatMap((ref) => (ref.kind === "issue" ? [ref.number] : [])),
	);
	let people = await findHandles(
		found.flatMap((ref) => (ref.kind === "user" ? [ref.name] : [])),
	);

	let linked = Markdown.walk(
		document,
		crossReferences(REFERENCES, {
			href(ref) {
				if (ref.kind === "user")
					return people.has(ref.name) ? `/people/${ref.name}` : undefined;
				if (ref.owner !== "acme" || ref.repo !== "app") return undefined;
				if (ref.kind === "commit") return `/commits/${ref.sha}`;
				return issues.has(ref.number) ? `/issues/${ref.number}` : undefined;
			},
		}),
	);
	return toRemix(unwrap(linked));
}
```

With issue 12 and `@ana` on record, the comment above renders as:

```html
<p>
	Fixes <a href="/issues/12">#12</a> and #99, thanks
	<a href="/people/ana">@ana</a> and @nobody. See
	<a href="/commits/1a2b3c4d">1a2b3c4d</a>.
</p>
```

The unknown `#99` and `@nobody` read as written on the page, as they were underlined in the
editor.

## Where to go next

- [Link issues, mentions and wiki pages in markdown](/pkg/markdown/guides/cross-references) —
  GitLab, Linear and wiki syntaxes, and mentions of your own users.
- [Add a slash menu, mentions and blocks](/pkg/wysiwyg/guides/slash-menu-and-blocks) — more
  suggestion menus, and blocks inserted from them.
- [Validate a posted document](/pkg/wysiwyg/guides/validate-posted-documents) — the checks the
  comment passes before it is stored.
