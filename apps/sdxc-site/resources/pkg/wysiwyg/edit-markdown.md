---
title: Edit markdown as rich text
description: Replace a markdown textarea with a rich-text editor whose state is the document tree the app already parses, stores and renders.
section:
    title: Rich-text editor
    order: 1
order: 1
lastUpdated: 2026-12-09
outcomes:
    - "How to put a rich-text editor in a form and store what it posts as markdown"
    - "What writers can type as markdown, and how registered tags look while editing"
    - "How to test the edits an app makes without a browser"
---

A `<textarea>` of markdown asks every writer to learn markdown. [`@sdxc/wysiwyg`](/pkg/wysiwyg)
replaces it with a rich-text editor whose only state is the document tree
[`@sdxc/markdown`](/pkg/markdown) parses, so the app stores, renders and validates exactly what it
did before. The editor speaks document trees only; your server converts to and from markdown.
This guide puts one in a form: the server parses the markdown, the editor posts the document tree
as JSON, and the server writes it back as markdown.

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Put the editor in a form

Create an `Editor` from the document once, in the component's setup, and keep it: every command,
event and undo goes through that instance. `WysiwygEditor` draws it, and given a `name` it keeps
a hidden field holding the document tree as JSON. The editor runs in the browser, so the field is
a `clientEntry` island that takes the tree the server parsed, passed as JSON text since an
island's props cross to the browser as JSON:

```tsx {% title="resources/components/post-body.tsx" %}
import type { Markdown } from "@sdxc/markdown";
import type { Handle } from "remix/component";

import { Editor } from "@sdxc/wysiwyg";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";
import { clientEntry } from "remix/component";

type PostBodyProps = { name: string; document: string };

export const PostBody = clientEntry(
	import.meta.url,
	function PostBody(handle: Handle<PostBodyProps>) {
		let editor = new Editor(
			JSON.parse(handle.props.document) as Markdown.Document,
		);

		return () => (
			<WysiwygEditor
				editor={editor}
				name={handle.props.name}
				aria-label="Post body"
				aria-placeholder="Start writing…"
			/>
		);
	},
);
```

Parse the stored markdown where the page renders, and pass the tree:

```tsx {% title="app/http/controllers/posts/edit.tsx" %}
let parsed = Markdown.parse(post.body);
if (parsed.status !== "success")
	return new Response("Unreadable post", { status: 500 });

<PostBody name="body" document={JSON.stringify(parsed.data.document)} />;
```

On submit, check the posted tree with `@sdxc/markdown/schema`, which refuses a malformed one, and
store it as markdown:

```ts {% title="app/http/controllers/posts/update.ts" %}
import { Markdown } from "@sdxc/markdown";
import { documentSchema } from "@sdxc/markdown/schema";
import * as s from "remix/data-schema";

let document = s.parse(documentSchema, JSON.parse(String(form.get("body"))));
let written = Markdown.stringify(document);
if (written.status !== "success")
	return new Response("Unwritable body", { status: 400 });
await posts.update(post.id, { body: written.data });
```

A tree that passes the schema can still hold raw HTML or a `javascript:` link, so clean it
before you store it, as [Validate a posted document](/pkg/wysiwyg/guides/validate-posted-documents)
shows.

The markdown parser and stringifier stay on the server, so the editor ships about 24 KB gzipped
of its own code instead of about 48 KB. A form reset puts back the document the editor mounted with.

### Paste and copy markdown

Add `markdownClipboard()` when writers paste markdown from elsewhere or copy it out: pasted plain
text reads as markdown, and copied blocks carry markdown as their plain text. It changes the
clipboard only, so the field still posts the tree, and it brings the parser and stringifier into
the bundle:

```tsx {% title="resources/components/post-body.tsx" %}
import type { Markdown } from "@sdxc/markdown";

import { defaultExtensions, Editor } from "@sdxc/wysiwyg";
import { markdownClipboard } from "@sdxc/wysiwyg/markdown-clipboard";

let editor = new Editor(JSON.parse(handle.props.document) as Markdown.Document, {
	extensions: [...defaultExtensions(), markdownClipboard()],
});
```

## Let writers type markdown

The default extensions turn markdown typed at the start of a line into the block it writes, and
a closed delimiter into its formatting, each as one undo step that brings the characters back:

- `# ` to `###### ` for headings, `- `, `1. ` and `[ ] ` for lists, `> ` for a quote, a fence
  for a code block and `---` for a divider.
- `**bold**`, `_emphasis_`, `~~strikethrough~~` and `` `code` `` once the closing delimiter is
  typed.
- Cmd/Ctrl+B, I and E, Cmd/Ctrl+Shift+X for strikethrough, and Cmd/Ctrl+Z and Shift+Cmd/Ctrl+Z
  for undo and redo.

Pasted plain text lands as paragraphs, and as the formatting it spells with
`markdownClipboard()`. A URL pasted over selected text links it.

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
Parse with the same options on the server, and give them to the editor as `markdown`, so
pasted markdown reads the tag too:

```tsx {% title="resources/components/post-body.tsx" %}
const OPTIONS: Markdown.Options = { tags: { callout: {} } };

let editor = new Editor(handle.props.document, { markdown: OPTIONS });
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

- [Validate a posted document](/pkg/wysiwyg/guides/validate-posted-documents) — refuse unsafe
  links, drop raw HTML and cap the length before you store a body.
- [Move from a markdown textarea](/pkg/wysiwyg/guides/move-from-a-textarea) — open the bodies you
  already store, and check they save back to the same page.
- [Build a formatting toolbar](/pkg/wysiwyg/guides/toolbar) — buttons and a floating toolbar
  that know what the caret is in.
- [Add a slash menu, mentions and blocks](/pkg/wysiwyg/guides/slash-menu-and-blocks) —
  callouts, toggles, columns and embeds, inserted from a menu.
- [A markdown content pipeline](/pkg/markdown/guides/pipeline) — parse, walk and render the
  documents the editor writes.
