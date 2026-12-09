---
title: Edit markdown as rich text
description: Replace a markdown textarea with a rich-text editor whose state is the same document tree the app already parses, stores and renders.
section:
    title: Markdown
    order: 8
order: 10
lastUpdated: 2026-12-08
outcomes:
    - "How to put a rich-text editor in a form that still posts markdown"
    - "How to drive bold, lists and links from your own toolbar"
    - "How registered tags stay editable inside the editor"
---

A `<textarea>` of markdown asks every writer to learn markdown. [`@sdxc/wysiwyg`](/pkg/wysiwyg)
replaces it with a rich-text editor whose only state is the document tree
[`@sdxc/markdown`](/pkg/markdown) parses, so the app stores, renders and validates exactly what
it did before, with no second document format to convert.

```bash
npm add @sdxc/wysiwyg @sdxc/markdown @remix-run/component
```

## Put the editor in a form

Parse the stored markdown and hand the document to `WysiwygEditor`. Given a `name`, it keeps a
hidden field holding the document as markdown, so the form posts the same field the textarea did:

```tsx {% title="post-form.tsx" %}
import type { Handle } from "@remix-run/component";

import { Markdown } from "@sdxc/markdown";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";

const OPTIONS: Markdown.Options = { tags: { callout: {} } };

export function PostForm(handle: Handle<{ body: string }>) {
	return () => {
		let parsed = Markdown.parse(handle.props.body, OPTIONS);
		if (parsed.status !== "success") return <p>This post could not be read.</p>;
		return (
			<form method="post">
				<WysiwygEditor
					document={parsed.data.document}
					markdown={OPTIONS}
					name="body"
					aria-label="Post body"
				/>
				<button>Save</button>
			</form>
		);
	};
}
```

Pass the same parse options the app uses as `markdown`: pasted text is read as markdown with them,
so a writer can paste markdown source and get its formatting.

## Add a toolbar

The keyboard already covers typing, Enter, Backspace, undo and Ctrl/Cmd+B, I and E. A toolbar
calls the same functions through `editorFor`, which finds the editor in or around an element:

```tsx {% title="toolbar.tsx" %}
import { on } from "@remix-run/component";
import { setLink, toggleList, toggleMark } from "@sdxc/wysiwyg";
import { editorFor } from "@sdxc/wysiwyg/ui";

<button
	type="button"
	mix={on("click", (event) => {
		editorFor(event.currentTarget.form)?.run((state) =>
			toggleMark(state, "strong"),
		);
	})}
>
	Bold
</button>;
```

`toggleList(state, "task")`, `setBlockType(state, { type: "heading", level: 2 })` and
`setLink(state, href)` work the same way. To draw pressed buttons, listen for `wysiwyg:select`,
whose `state` answers `hasMark(state, "strong")` and `blockTypeAt(state)`.

## Keep registered tags editable

A tag registered in the parse options, such as `<callout>`, draws as an island with a field for
each attribute and an editor of its own for its content; edits inside it land in the same
document. Pass `components` to draw islands the way the published page does, as `toRemix` takes
them.

## Test edits without a browser

Every edit is a pure function from one state to the next, so an app's own commands test as data:

```ts {% title="commands.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import { createState, insertText, toggleMark } from "@sdxc/wysiwyg";

let parsed = Markdown.parse("Hello");
if (parsed.status !== "success") throw parsed.error;

let state = createState(parsed.data.document);
state = insertText(toggleMark(state, "strong"), "Hi ");
expect(Markdown.stringify(state.document).data).toBe("**Hi** Hello\n");
```

## Where to go next

- [A markdown content pipeline](/pkg/markdown/guides/pipeline) — parse, walk and render the
  documents the editor writes.
- [Add an emoji picker to a composer](/docs/building-remix-apps/emoji-picker) — suggestions and a
  picker for the fields people write in.
- [`@sdxc/wysiwyg`](/pkg/wysiwyg) — every editing function, the `Editor` class and its events.
