---
title: Add a slash menu, mentions and blocks
description: Insert blocks from a menu typed at the start of a line, link people with mentions, and add callouts, toggles, columns and embeds that still save as markdown.
section:
    title: Rich-text editor
    order: 1
order: 5
lastUpdated: 2026-12-09
outcomes:
    - "How to open a slash menu and a mention list with `WysiwygSuggestions`"
    - "How to highlight `#123` and `@user` references the page will link"
    - "How to add callouts, toggles, columns and embeds from `@sdxc/wysiwyg/blocks`"
---

Writers expect to type `/` for a block and `@` for a person. [`@sdxc/wysiwyg`](/pkg/wysiwyg)
ships both as extensions, and `@sdxc/wysiwyg/blocks` adds callouts, toggles, columns and embeds,
each saved as markdown any renderer reads. This guide builds on
[Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Open a slash menu

`slashCommands()` is an extension that opens at a `/` typed at the start of a line, filters as
the writer types and runs the picked command. Pass it to the editor with the defaults, and draw
it with `WysiwygSuggestions`, a native popover below the caret that draws each item you return:

```tsx {% title="resources/components/post-body.tsx" %}
import type { SlashCommand } from "@sdxc/wysiwyg";

import { defaultExtensions, Editor, slashCommands } from "@sdxc/wysiwyg";
import { WysiwygEditor, WysiwygSuggestions } from "@sdxc/wysiwyg/ui";

let slash = slashCommands();
let editor = new Editor(document, { extensions: [...defaultExtensions(), slash] });

<>
	<WysiwygEditor editor={editor} name="body" aria-label="Post body" />
	<WysiwygSuggestions suggestions={slash} editor={editor} aria-label="Insert block">
		{(command: SlashCommand, { active }) => (
			<span aria-current={active ? "true" : undefined}>{command.label}</span>
		)}
	</WysiwygSuggestions>
</>;
```

The arrow keys move the highlight from the editor, Enter or Tab picks and Escape closes. The
default commands turn the line into a heading, a list, a quote, a code block or a divider; pass
your own list to `slashCommands` to change them.

## Link people with mentions

`mentions` opens at `@` anywhere in a line and asks your lookup for matches. Picking one writes
a link, so the saved markdown renders everywhere:

```tsx {% title="resources/components/post-body.tsx" %}
import type { Mention } from "@sdxc/wysiwyg";

import { mentions } from "@sdxc/wysiwyg";

let people = mentions<Mention>({
	async items(query, { signal }) {
		let response = await fetch(`/people?q=${encodeURIComponent(query)}`, {
			signal,
		});
		return response.json();
	},
});
let editor = new Editor(document, {
	extensions: [...defaultExtensions(), slash, people],
});
```

Draw it with a second `WysiwygSuggestions` given `suggestions={people}`. The signal aborts when
the next keystroke replaces the query, so a slow answer never shows over a newer one.

## Highlight issue references

In a GitHub-style comment, `#123`, `acme/api#4` and `@octo` stay the text the writer typed, and
the page that renders the comment links them with
[cross-references](/pkg/markdown/guides/cross-references). `crossReferences` highlights each one
as it is typed, with the same rules the page parses with, and `resolve` marks the ones that do
not exist:

```tsx {% title="resources/components/comment-body.tsx" %}
import { github } from "@sdxc/markdown/plugin/cross-references";
import { crossReferences, mentions, referenceSuggestions } from "@sdxc/wysiwyg";

const SYNTAX = [github({ repository: "acme/app" })] as const;

let references = crossReferences(SYNTAX, {
	async resolve(found, { signal }) {
		let response = await fetch("/references", {
			method: "POST",
			body: JSON.stringify(found.map((reference) => reference.written)),
			signal,
		});
		return response.json();
	},
});
let issues = referenceSuggestions<{ written: string; title: string }>({
	items: (query, { signal }) => searchIssues(query, signal),
});
let people = mentions<{ label: string }>({
	items: (query, { signal }) => searchUsers(query, signal),
});
let editor = new Editor(document, {
	extensions: [...defaultExtensions(), references, issues, people],
});
```

Style `::highlight(reference)` and `::highlight(reference-unknown)` in your stylesheet.
`resolve` answers one `{ title }` or `null` per reference, in order, and is asked once per
reference. A `#` menu item inserts its `written` text, and a mention without `href` inserts a
plain `@octo`, so the page links both.
[Link issues and people in comments](/pkg/wysiwyg/guides/cross-reference-comments) builds the
whole comment box, from the lookup on the server to the linked page.

## Add blocks

Each block in `@sdxc/wysiwyg/blocks` is an extension and a list of slash commands, so an app
bundles only the ones it uses. Give the editor the extensions and the menu the commands:

```tsx {% title="resources/components/post-body.tsx" %}
import {
	calloutCommands,
	callouts,
	columnCommands,
	columns,
	embedCommands,
	embeds,
	toggleCommands,
	toggles,
} from "@sdxc/wysiwyg/blocks";
import { defaultSlashCommands } from "@sdxc/wysiwyg";

let slash = slashCommands([
	...defaultSlashCommands(),
	...calloutCommands(),
	...toggleCommands(),
	...columnCommands(),
	...embedCommands(),
]);
let extensions = [
	...defaultExtensions(),
	callouts(),
	toggles(),
	columns(),
	embeds(),
	slash,
];
```

- A callout is a GitHub alert (`> [!TIP]`), edited in place with a picker for its kind.
- A toggle is a `<toggle summary="…">` tag, drawn as an open `<details>` with the summary as a
  field.
- Columns are a `<columns>` tag holding `<column>` tags, laid side by side.
- An embed is the tag `@sdxc/markdown`'s embeds plugin writes, such as `<youtube>`, played in a
  sandboxed frame; a video link pasted on an empty line becomes one.

## Parse and render with the same tags

Toggles, columns and embeds are tags, so the page parses the stored markdown with them
registered. `markdownOptions` adds every tag the extensions define to your own options:

```tsx {% title="resources/components/post-body.tsx" %}
import { Markdown } from "@sdxc/markdown";
import { markdownOptions } from "@sdxc/wysiwyg";

let options = markdownOptions(extensions, { tags: { callout: {} } });
let parsed = Markdown.parse(source, options);
```

Use the same options where the published post renders, and give `toRemix` a component for
`toggle`, `columns`, `column` and each embed tag.

> [!WARNING]
> A document parsed without the blocks' tags reads `<toggle>` and `<columns>` as raw HTML,
> which the editor shows as text. Parse with `markdownOptions` everywhere the document is read.

## Test a block command

A slash command is a function over the state, so a test runs it and reads the markdown:

```ts {% title="resources/components/post-body.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import { createState } from "@sdxc/wysiwyg";
import { calloutCommands } from "@sdxc/wysiwyg/blocks";
import { expect, test } from "vitest";

test("wraps the paragraph in a caution callout", () => {
	let parsed = Markdown.parse("Careful");
	if (parsed.status !== "success") throw parsed.error;
	let caution = calloutCommands().find((command) => command.label === "Caution");
	let state = caution?.run(createState(parsed.data.document));
	expect(state && Markdown.stringify(state.document)).toEqual({
		status: "success",
		data: "> [!CAUTION]\n> Careful\n",
	});
});
```

## Where to go next

- [Draw your own blocks](/pkg/wysiwyg/guides/custom-blocks) — a component for a tag, with its
  blocks editable inside it.
- [Edit code blocks with file names and line marks](/pkg/wysiwyg/guides/code-blocks) — a code
  block's language, file name and marked lines, set from its header.
- [Link issues, mentions and wiki pages in markdown](/pkg/markdown/guides/cross-references) — the syntaxes and the
  visitor that link references on the rendered page.
- [Embed YouTube videos in markdown](/pkg/markdown/guides/youtube-embeds) — render the embed tags
  on the published page.
