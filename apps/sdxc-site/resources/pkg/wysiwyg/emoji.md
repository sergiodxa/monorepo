---
title: Suggest emoji after a colon
description: Open emoji suggestions after a colon and two letters, expand a typed :shortcode:, insert the glyph or a custom image, load the emoji list only when it is needed, and add a picker button.
section:
    title: Rich-text editor
    order: 1
order: 7
lastUpdated: 2026-12-11
outcomes:
    - "How to build a `:` suggestion list from `Suggestions`"
    - "How to insert a Unicode glyph, a custom emoji image or a typed `:shortcode:`'s emoji"
    - "How to keep the emoji list out of the page's first download"
---

Writers type `:tada` and expect 🎉. [`@sdxc/wysiwyg`](/pkg/wysiwyg) has no emoji list of its own:
`Suggestions` is the engine behind its slash menu and mentions, and you give it the trigger, the
lookup and what a pick writes. [`@sdxc/emoji`](/pkg/emoji) supplies a Unicode catalog and the
search that ranks it, or you bring your own list. This guide builds on
[Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown @sdxc/emoji
```

## Open suggestions after two letters

`Suggestions` opens at its trigger when it starts a line or follows a space, so the colon in
`10:30` or `https://` stays text. Its `items` runs each time the query changes; returning
nothing until the query has two letters keeps the list closed while the writer is still typing
`:)` or a time.

```tsx {% title="resources/components/comment-body.tsx" %}
import type { EmojiEntry } from "@sdxc/emoji";

import { isCustomEmoji, preferredName, searchEmojis } from "@sdxc/emoji";
import {
	defaultExtensions,
	deleteBetween,
	Editor,
	insertText,
	Suggestions,
} from "@sdxc/wysiwyg";

let emoji = new Suggestions<EmojiEntry>({
	trigger: ":",
	async items(query) {
		if (query.length < 2) return [];
		let { emojis } = await import("@sdxc/emoji/catalog");
		return searchEmojis(emojis, query);
	},
	select(entry, { state, range }) {
		let next = deleteBetween(state, range.from, range.to);
		let text = isCustomEmoji(entry) ? `:${preferredName(entry)}:` : entry.emoji;
		return insertText(next, `${text} `);
	},
});
let editor = new Editor(document, {
	extensions: [...defaultExtensions(), emoji],
});
```

`select` receives the state with `:query` still in place and the range it covers. Delete the
range, then write what the pick stands for: here the glyph and a space, so `:taco` becomes `🌮 `,
and a custom emoji its `:name:`. `searchEmojis` ranks the entries for the query, ignores colons
in it and returns at most 12.

Draw the list with `WysiwygSuggestions`, as the slash menu and mentions do:

```tsx {% title="resources/components/comment-body.tsx" %}
import { WysiwygSuggestions } from "@sdxc/wysiwyg/ui";

<WysiwygSuggestions suggestions={emoji} editor={editor} aria-label="Emoji">
	{(entry: EmojiEntry) => (
		<span>
			{isCustomEmoji(entry) ? (
				<img src={entry.src} alt="" width={20} height={20} />
			) : (
				<span aria-hidden="true">{entry.emoji}</span>
			)}{" "}
			:{preferredName(entry)}:
		</span>
	)}
</WysiwygSuggestions>;
```

## Load the list only when it is needed

The Unicode catalog is the largest part of an emoji feature. Importing it inside `items`, as
above, lets the bundler split it into a chunk of its own that the browser downloads at the first
two-letter query and reuses after that, so a page that never sees a colon never loads it. The root
`@sdxc/emoji` entry holds the search and helpers without the catalog.

Your own list works the same way, from a module or a request:

```ts {% title="resources/components/comment-body.tsx" %}
async items(query, { signal }) {
	if (query.length < 2) return [];
	let response = await fetch(`/emoji?q=${encodeURIComponent(query)}`, { signal });
	return (await response.json()) as EmojiEntry[];
},
```

Each entry is a Unicode one, `{ emoji, shortcodes, category }`, or a custom one with an `https:`
image, `{ src, shortcodes, category: "custom", label }`.

## Insert a custom emoji as an image

A workspace's own emoji has no glyph, so the `select` above writes its `:name:`, which the page
expands when it renders. To show the picture while writing, insert it as an inline node with
`insertInline`: the editor treats it as one character, so the caret steps over it and Backspace
removes it whole. A Markdown image whose alternative text is the shortcode renders anywhere, as
`![:blobcat:](https://cdn.example.com/blobcat.png)`:

```ts {% title="resources/components/comment-body.tsx" %}
import type { Markdown } from "@sdxc/markdown";

import { insertInline } from "@sdxc/wysiwyg";

const NOWHERE: Markdown.Position = {
	start: { line: 1, column: 1, offset: 0 },
	end: { line: 1, column: 1, offset: 0 },
};

function customEmoji(src: string, name: string): Markdown.Image {
	let alt: Markdown.Text = { type: "text", value: `:${name}:`, position: NOWHERE };
	return { type: "image", src, children: [alt], position: NOWHERE };
}

select(entry, { state, range }) {
	let next = deleteBetween(state, range.from, range.to);
	if (!isCustomEmoji(entry)) return insertText(next, `${entry.emoji} `);
	let image = customEmoji(entry.src, preferredName(entry));
	return insertText(insertInline(next, image), " ");
},
```

For sprite emoji drawn from one sheet, insert a tag such as `<emoji name="blobcat" />` instead,
registered with `{ markdown: { tags: { emoji: { content: "none" } } } }` and drawn by the same
component in `WysiwygEditor`'s `components` and on the page.

## Expand a shortcode as it is typed

Writers who know the name type `:party:` without waiting for the list. `shortcodeRule` turns a
completed shortcode into what your lookup returns, a glyph as text or an inline node, and leaves
an unknown name, a time such as `10:30:` and anything in code as typed:

```ts {% title="resources/components/comment-body.tsx" %}
import { shortcodeRule } from "@sdxc/wysiwyg";

const GLYPHS: Record<string, string> = { party: "🎉", tada: "🎉", eyes: "👀" };

let editor = new Editor(document, {
	extensions: [
		...defaultExtensions(),
		emoji,
		{ rules: [shortcodeRule((name) => GLYPHS[name])] },
	],
});
```

The swap is its own undo step, so Cmd or Ctrl+Z right after it brings `:party:` back. Look the
name up in the catalog you already loaded for the list, or return `customEmoji(src, name)` for
a workspace emoji.

## Add a picker button

A button that inserts an emoji writes at the editor's last caret, even after the click took
focus away. `editor.run` applies the edit there and puts focus back in the editor. A native
popover holds the choices:

```tsx {% title="resources/components/comment-body.tsx" %}
import { insertText } from "@sdxc/wysiwyg";
import { on } from "remix/component";

const FAVORITES = ["👍", "🎉", "❤️", "😄", "👀", "🚀"];

<>
	<button type="button" popovertarget="comment-emoji" aria-label="Insert emoji">
		😀
	</button>
	<div id="comment-emoji" popover>
		{FAVORITES.map((glyph) => (
			<button
				type="button"
				mix={on("click", (event) => {
					event.currentTarget
						.closest<HTMLElement>("[popover]")
						?.hidePopover();
					editor.run((state) => insertText(state, glyph), "insertText");
				})}
			>
				{glyph}
			</button>
		))}
	</div>
</>;
```

`EmojiPicker` from `@sdxc/emoji/ui` is a searchable grid of the whole catalog. Put it in the
popover in place of the buttons and insert on its pick event, `ui:emoji-pick`, whose `detail`
carries the `emoji` or the custom `src`.

## Where to go next

- [Mention people with @](/pkg/wysiwyg/guides/mentions) — the same list for people, loaded
  from your server.
- [Submit a form with Enter](/pkg/wysiwyg/guides/submit-with-enter) — Enter sends, and still
  picks from an open list.
- [`@sdxc/emoji`](/pkg/emoji) — expand `:tada:` and custom `:name:` shortcodes where the
  text renders.
