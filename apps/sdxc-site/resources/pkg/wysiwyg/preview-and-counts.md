---
title: Preview, Markdown and counts beside the editor
description: Draw a live preview, the Markdown a save will store, and a character count from the editor's document tree, in the browser and without a Markdown parser.
section:
    title: Rich-text editor
    order: 1
order: 11
lastUpdated: 2026-12-09
outcomes:
    - "How to redraw a preview from the editor's `change` event"
    - "How to show the Markdown a save will store without loading the parser"
    - "How to count characters or words from the text a reader sees, and what each costs"
---

The [`@sdxc/wysiwyg`](/pkg/wysiwyg) editor hands you its document tree on every edit, and
[`@sdxc/markdown`](/pkg/markdown) has an entry point per step, so each of these is one import
of the step you need. None of them loads the parser, which would add about 20 KB gzipped. This
guide builds on [Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

| Beside the editor     | Import                        | Adds, gzipped |
| --------------------- | ----------------------------- | ------------- |
| A rendered preview    | `toRemix` from `/remix`       | about 3 KB    |
| The Markdown to store | `stringify` from `/stringify` | about 5 KB    |
| A character count     | `toPlainText` from `/plain`   | under 1 KB    |

## Follow the document

The editor fires `change` with the new `document` after every edit, undo included. Keep the
latest one and redraw, and `handle.signal` stops listening when the island goes away:

```tsx {% title="resources/components/post-body.tsx" %}
import type { Markdown } from "@sdxc/markdown";
import type { Handle } from "remix/component";

import { Editor } from "@sdxc/wysiwyg";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";
import { clientEntry } from "remix/component";

export const PostBody = clientEntry(
	import.meta.url,
	function PostBody(handle: Handle<{ name: string; document: string }>) {
		let document = JSON.parse(handle.props.document) as Markdown.Document;
		let editor = new Editor(document);

		editor.addEventListener(
			"change",
			(event) => {
				document = event.document;
				void handle.update();
			},
			{ signal: handle.signal },
		);

		return () => (
			<WysiwygEditor
				editor={editor}
				name={handle.props.name}
				aria-label="Post body"
			/>
		);
	},
);
```

Each section below adds to what this island renders.

## Draw a preview

`toRemix` from `@sdxc/markdown/remix` renders the tree as the published page does:

```tsx {% title="resources/components/post-body.tsx" %}
import { toRemix } from "@sdxc/markdown/remix";

return () => (
	<div>
		<WysiwygEditor
			editor={editor}
			name={handle.props.name}
			aria-label="Post body"
		/>
		<section aria-label="Preview">{toRemix(document)}</section>
	</div>
);
```

Pass the same `components` the page passes, so tags draw as they will. When the page runs
visitors before rendering, run them on the preview too, as
[A markdown content pipeline](/pkg/markdown/guides/pipeline#preview-a-tree-in-the-browser) shows.

## Show the Markdown a save will store

`stringify` from `@sdxc/markdown/stringify` writes the tree the way the server will. A
`<details>` keeps it out of the way until a writer asks:

```tsx {% title="resources/components/post-body.tsx" %}
import { stringify } from "@sdxc/markdown/stringify";

let markdown = stringify(document);

<details>
	<summary>Markdown</summary>
	<pre>{markdown.status === "success" ? markdown.data : ""}</pre>
</details>;
```

## Count characters or words

`toPlainText` from `@sdxc/markdown/plain` reads the text a reader sees, so `**bold**` counts four
characters and a link counts its text, never its address:

```tsx {% title="resources/components/note-body.tsx" %}
import { toPlainText } from "@sdxc/markdown/plain";

const LIMIT = 280;

return () => {
	let text = toPlainText(document);
	let words = text.split(/\s+/).filter(Boolean).length;
	return (
		<div>
			<WysiwygEditor
				editor={editor}
				name={handle.props.name}
				aria-label="Note"
				aria-describedby="note-count"
				aria-invalid={text.length > LIMIT ? true : undefined}
			/>
			<p id="note-count">
				{text.length} / {LIMIT} characters, {words} words
			</p>
		</div>
	);
};
```

`Hello **world**, see [docs](https://example.com).` counts 22 characters and 4 words. Blocks
are joined by a blank line, which counts as two characters. The count guides the writer, and
the server checks the limit again on save, as
[Validate a posted document](/pkg/wysiwyg/guides/validate-posted-documents) does.

## Where to go next

- [Validate a posted document](/pkg/wysiwyg/guides/validate-posted-documents) — enforce the
  same limit on the server.
- [A markdown content pipeline](/pkg/markdown/guides/pipeline) — the visitors and renderer the
  published page uses.
- [Build a formatting toolbar](/pkg/wysiwyg/guides/toolbar) — buttons that follow the caret
  with the `select` event.
