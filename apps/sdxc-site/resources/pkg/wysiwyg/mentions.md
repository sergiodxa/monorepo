---
title: Mention people with @
description: Suggest people from your server as the writer types after @, insert a link, a plain @handle or a pill, style the list, and link the mentions where the text renders.
section:
    title: Rich-text editor
    order: 1
order: 6
lastUpdated: 2026-12-11
outcomes:
    - "How to look people up on the server as the writer types after `@`"
    - "How to insert a link, a plain `@handle` or a pill from the same list"
    - "How to style the suggestion list and render mentions on the page"
---

A comment box, a form field or a chat composer that names people needs `@` to find them.
[`@sdxc/wysiwyg`](/pkg/wysiwyg) ships `mentions()`, an extension that opens at `@`, asks your
lookup for matches and writes the one picked, and `WysiwygSuggestions`, the list it draws. This
guide builds on [Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown @sdxc/result
```

## Look people up as the writer types

`mentions()` opens at an `@` at the start of a line or after a space, and calls `items` with the
text typed after it each time that text changes, starting with an empty query. Fetch the matches
from your server and pass the `signal` on: it aborts when the next keystroke replaces the query,
so a slow answer never shows over a newer one.

```tsx {% title="resources/components/comment-body.tsx" %}
import type { Markdown } from "@sdxc/markdown";
import type { Mention } from "@sdxc/wysiwyg";
import type { Handle } from "remix/component";

import { defaultExtensions, Editor, mentions } from "@sdxc/wysiwyg";
import { WysiwygEditor, WysiwygSuggestions } from "@sdxc/wysiwyg/ui";
import { clientEntry } from "remix/component";

interface Person extends Mention {
	name: string;
}

type CommentBodyProps = { name: string; document: string };

export const CommentBody = clientEntry(
	import.meta.url,
	function CommentBody(handle: Handle<CommentBodyProps>) {
		let people = mentions<Person>({
			async items(query, { signal }) {
				let url = `/people?q=${encodeURIComponent(query)}`;
				let response = await fetch(url, { signal });
				return (await response.json()) as Person[];
			},
		});
		let editor = new Editor(
			JSON.parse(handle.props.document) as Markdown.Document,
			{ extensions: [...defaultExtensions(), people] },
		);

		return () => (
			<>
				<WysiwygEditor
					editor={editor}
					name={handle.props.name}
					aria-label="Comment"
				/>
				<WysiwygSuggestions
					suggestions={people}
					editor={editor}
					aria-label="People"
				>
					{(person: Person) => (
						<span>
							<strong>{person.name}</strong> @{person.label}
						</span>
					)}
				</WysiwygSuggestions>
			</>
		);
	},
);
```

The list is a native popover below the caret. It shows while the lookup has matches, keeps the
previous matches on screen while the next ones load, and hides when there are none. The arrow
keys move the highlight from the editor, Enter or Tab picks, a click picks, and Escape closes it
until the caret leaves that `@`.

The server answers with the people whose handle or name starts with the query, a few at a time:

```ts {% title="app/http/controllers/people/search.ts" %}
let query = new URL(request.url).searchParams.get("q") ?? "";
let found = await people.search(query, { limit: 8 });

return Response.json(
	found.map((person) => ({
		label: person.handle,
		name: person.name,
		href: `/people/${person.handle}`,
	})),
);
```

## Insert a link or a plain @handle

What a pick writes depends on the item. With an `href`, the mention becomes a link, followed by
a space so the writer keeps typing outside it:

```md
Thanks [@ana](/people/ana) for the review
```

Without an `href`, it is the plain text `@ana` and a space, as GitHub writes it. Leave `href` out
when the page that renders the text links mentions itself, or when a handle can change and the
link should follow it.

A link renders anywhere Markdown renders, with no setup. A plain handle stays short in the
stored text and in a notification email, and the page links it.

## Insert a pill

A pill is a tag of your own, such as `<mention handle="ana" />`, that the editor treats as one
character: the caret steps over it, Backspace removes it whole, and copying text around it
pastes the tag back. Register the tag, map each item to it with `node`, and draw it with the
component the page uses:

```tsx {% title="resources/components/comment-body.tsx" %}
import type { Markdown } from "@sdxc/markdown";

import { MentionPill } from "~/resources/components/mention-pill";

const NOWHERE: Markdown.Position = {
	start: { line: 1, column: 1, offset: 0 },
	end: { line: 1, column: 1, offset: 0 },
};

let people = mentions<Person>({
	items: searchPeople,
	node: (person) => ({
		type: "tag",
		name: "mention",
		attributes: { handle: person.label },
		children: [],
		position: NOWHERE,
	}),
});
let editor = new Editor(document, {
	extensions: [
		...defaultExtensions(),
		people,
		{ markdown: { tags: { mention: { content: "none" } } } },
	],
});

<WysiwygEditor
	editor={editor}
	components={{ mention: MentionPill }}
	name={handle.props.name}
	aria-label="Comment"
/>;
```

`MentionPill` receives the tag's attributes as props, `handle` here, in the editor and on the
page alike. Parse the stored comment with the same `tags` option, and render it with
`toRemix(document, { components: { mention: MentionPill } })`.

## Style the list

`WysiwygSuggestions` takes `mix` like any element. The highlighted option carries
`aria-selected="true"` and reads its colors from `--wysiwyg-option-active-bg` and
`--wysiwyg-option-active-fg`:

```tsx {% title="resources/components/comment-body.tsx" %}
import { css } from "remix/component";

<WysiwygSuggestions
	suggestions={people}
	editor={editor}
	aria-label="People"
	mix={css({
		minInlineSize: "14rem",
		boxShadow: "0 12px 32px -12px rgb(0 0 0 / 0.35)",
		"--wysiwyg-option-active-bg": "var(--ui-brand-bg-tint)",
		"--wysiwyg-option-active-fg": "var(--ui-brand-fg)",
	})}
>
	{(person: Person, { active }) => (
		<span data-active={active ? "" : undefined}>{person.name}</span>
	)}
</WysiwygSuggestions>;
```

The render function's second argument says whether the item is the highlighted one, for a
detail that only the highlighted row shows.

## Link plain mentions on the page

A plain `@ana` is text in the stored Markdown. Link it where the page renders, with a mention
syntax from [cross-references](/pkg/markdown/guides/cross-references): the parse finds every
mention, and the walk links them.

```ts {% title="app/services/comments/render.ts" %}
import { Markdown } from "@sdxc/markdown";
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
	let { document, crossReferences: found } = unwrap(
		Markdown.parse(source, { crossReferences: MENTIONS }),
	);
	let linked = unwrap(Markdown.walk(document, crossReferences(MENTIONS)));
	return { document: linked, notify: found.map((mention) => mention.value) };
}
```

`notify` lists the handles the comment mentions, read from the same parse, for the people to
tell. To highlight plain mentions while they are typed, with the same rules the page links them
by, add `crossReferences` to the editor as
[Add a slash menu, mentions and blocks](/pkg/wysiwyg/guides/slash-menu-and-blocks) shows.

## Where to go next

- [Submit a form with Enter](/pkg/wysiwyg/guides/submit-with-enter) — send a comment on Enter,
  while Enter still picks from an open list.
- [Suggest emoji after a colon](/pkg/wysiwyg/guides/emoji) — the same list, built from your own
  `Suggestions`.
- [Link issues, mentions and wiki pages in markdown](/pkg/markdown/guides/cross-references) —
  check which mentions exist before linking them.
