---
title: Edit markdown as rich text
description: Replace a markdown textarea with a rich-text editor whose state is the document tree the app already parses, stores and renders.
section:
    title: Rich-text editor
    order: 1
order: 1
lastUpdated: 2026-12-09
outcomes:
    - "How to put a rich-text editor in a form that still posts markdown"
    - "What writers can type as markdown, and how registered tags look while editing"
    - "How to test the edits an app makes without a browser"
---

A `<textarea>` of markdown asks every writer to learn markdown. [`@sdxc/wysiwyg`](/pkg/wysiwyg)
replaces it with a rich-text editor whose only state is the document tree
[`@sdxc/markdown`](/pkg/markdown) parses, so the app stores, renders and validates exactly what it
did before. This guide puts one in a form that posts the same field the textarea did.

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Put the editor in a form

Create an `Editor` from the parsed document once, in the component's setup, and keep it: every
command, event and undo goes through that instance. `WysiwygEditor` draws it, and given a `name`
it keeps a hidden field holding the document as markdown. The editor runs in the browser, so the
field is a `clientEntry` island:

```tsx {% title="resources/components/post-body.tsx" %}
import type { Handle } from "remix/component";

import { Markdown } from "@sdxc/markdown";
import { Editor } from "@sdxc/wysiwyg";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";
import { clientEntry } from "remix/component";

type PostBodyProps = { name: string; markdown: string };

export const PostBody = clientEntry(
	import.meta.url,
	function PostBody(handle: Handle<PostBodyProps>) {
		let parsed = Markdown.parse(handle.props.markdown);
		let editor =
			parsed.status === "success"
				? new Editor(parsed.data.document)
				: undefined;

		return () => {
			if (!editor) return <p>This post could not be read.</p>;
			return (
				<WysiwygEditor
					editor={editor}
					name={handle.props.name}
					aria-label="Post body"
					aria-placeholder="Start writing…"
				/>
			);
		};
	},
);
```

Render it inside the form that posted the textarea, with the same `name`. The controller reads
`body` exactly as before, and a form reset puts back the document the editor mounted with.

## Let writers type markdown

The default extensions turn markdown typed at the start of a line into the block it writes, and
a closed delimiter into its formatting, each as one undo step that brings the characters back:

- `# ` to `###### ` for headings, `- `, `1. ` and `[ ] ` for lists, `> ` for a quote, a fence
  for a code block and `---` for a divider.
- `**bold**`, `_emphasis_`, `~~strikethrough~~` and `` `code` `` once the closing delimiter is
  typed.
- Cmd/Ctrl+B, I and E, Cmd/Ctrl+Shift+X for strikethrough, and Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z
  for undo and redo.

Pasting markdown source keeps its formatting, and a URL pasted over selected text links it.

## Style the editor

The frame reads custom properties, so an editor that reads like the page it becomes is a few
overrides:

```tsx {% title="resources/components/post-body.tsx" %}
import { css } from "remix/component";

<WysiwygEditor
	editor={editor}
	name="body"
	aria-label="Post body"
	mix={css({
		"--wysiwyg-border": "none",
		"--wysiwyg-padding": "0",
		"--wysiwyg-min-height": "20rem",
		"--wysiwyg-line-height": "1.7",
	})}
/>;
```

`--wysiwyg-radius`, `--wysiwyg-focus-border`, `--wysiwyg-focus-ring`,
`--wysiwyg-placeholder-color` and `--wysiwyg-h1-size` to `--wysiwyg-h3-size` cover the rest.

## Keep registered tags editable

A tag registered in the parse options, such as `<callout>`, is edited where it stands: the
caret moves into its blocks, and a header above them shows its name with a field per attribute.
Give the editor the same options as `markdown`, so pasted markdown reads the tag too:

```tsx {% title="resources/components/post-body.tsx" %}
const OPTIONS: Markdown.Options = { tags: { callout: {} } };

let parsed = Markdown.parse(handle.props.markdown, OPTIONS);
let editor =
	parsed.status === "success"
		? new Editor(parsed.data.document, { markdown: OPTIONS })
		: undefined;
```

A tag that holds no blocks, or text instead of blocks, draws whole, through `components` when
`WysiwygEditor` is given them, as `toRemix` takes them.

## Test the edits

Every edit is a pure function from one state to the next, so a test reads markdown in and
markdown out, with no browser:

```ts {% title="resources/components/post-body.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import { Editor, insertText, toggleMark } from "@sdxc/wysiwyg";
import { expect, test } from "vitest";

test("bolds the text typed next", () => {
	let parsed = Markdown.parse("Hello");
	if (parsed.status !== "success") throw parsed.error;
	let editor = new Editor(parsed.data.document);
	editor.run((state) => insertText(toggleMark(state, "strong"), "Hi "));
	expect(Markdown.stringify(editor.state.document)).toEqual({
		status: "success",
		data: "**Hi** Hello\n",
	});
});
```

An `Editor` works without an element, so the same test drives keys, typing rules and undo.

## Where to go next

- [Build a formatting toolbar](/pkg/wysiwyg/guides/toolbar) — buttons and a floating toolbar
  that know what the caret is in.
- [Add a slash menu, mentions and blocks](/pkg/wysiwyg/guides/slash-menu-and-blocks) —
  callouts, toggles, columns and embeds, inserted from a menu.
- [A markdown content pipeline](/pkg/markdown/guides/pipeline) — parse, walk and render the
  documents the editor writes.
