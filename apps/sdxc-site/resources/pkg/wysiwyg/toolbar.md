---
title: Build a formatting toolbar
description: Drive bold, headings, lists and links from your own buttons, with pressed states that follow the caret and a toolbar that floats over selected text.
section:
    title: Rich-text editor
    order: 1
order: 4
lastUpdated: 2026-12-09
outcomes:
    - "How toolbar buttons run the same commands the keyboard does"
    - "How pressed states follow the caret through the `select` event"
    - "How to float a toolbar over selected text with `WysiwygSelectionPopover`"
---

The keyboard covers typing, undo and the common marks. A toolbar adds the rest, and because the
app keeps the [`@sdxc/wysiwyg`](/pkg/wysiwyg) `Editor` instance, every button is one `editor.run`
call. This guide builds on [Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Run commands from buttons

Every edit is a function from one state to the next, and `editor.run` applies one as a single
undo step. Cancel `mousedown` on each button, so a click leaves the focus and the selection in
the editor:

```tsx {% title="resources/components/post-body.tsx" %}
import type { Markdown } from "@sdxc/markdown";
import type { Handle } from "remix/component";

import { Editor, toggleList, toggleMark } from "@sdxc/wysiwyg";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";
import { clientEntry, on } from "remix/component";

type PostBodyProps = { document: Markdown.Document };

export const PostBody = clientEntry(
	import.meta.url,
	function PostBody(handle: Handle<PostBodyProps>) {
		let editor = new Editor(handle.props.document);
		let keepFocus = on("mousedown", (event) => event.preventDefault());

		return () => (
			<div>
				<div role="toolbar" aria-label="Formatting">
					<button
						type="button"
						mix={[
							keepFocus,
							on("click", () =>
								editor.run((state) => toggleMark(state, "strong")),
							),
						]}
					>
						Bold
					</button>
					<button
						type="button"
						mix={[
							keepFocus,
							on("click", () =>
								editor.run((state) => toggleList(state, "bullet")),
							),
						]}
					>
						List
					</button>
					<button
						type="button"
						mix={[keepFocus, on("click", () => editor.undo())]}
					>
						Undo
					</button>
				</div>
				<WysiwygEditor editor={editor} name="body" aria-label="Body" />
			</div>
		);
	},
);
```

`setBlockType(state, { type: "heading", level: 2 })`, `toggleBlockquote(state)`,
`toggleList(state, "task")` and `setLink(state, href)` work the same way.

## Show what the caret is in

The editor fires `select` whenever the selection, or the marks the next typed text takes,
change. Keep its `state` and redraw, with the component's signal so the listener goes with it:

```tsx {% title="resources/components/post-body.tsx" %}
import { blockTypeAt, hasMark, listKindAt } from "@sdxc/wysiwyg";

let state = editor.state;
editor.addEventListener(
	"select",
	(event) => {
		state = event.state;
		void handle.update();
	},
	{ signal: handle.signal },
);

<button type="button" aria-pressed={hasMark(state, "strong")}>
	Bold
</button>;
```

`blockTypeAt(state)` answers whether the caret is in a heading and at which level, and
`listKindAt(state.document, state.selection.focus.path)` which kind of list it is in.

## Float a toolbar over selected text

`WysiwygSelectionPopover` shows its children above the selected text while there is some, and
hides once the selection collapses. A press inside it keeps the editor's selection, so its
buttons format the text, and a field inside it still takes focus, as a link address does:

```tsx {% title="resources/components/post-body.tsx" %}
import { setLink } from "@sdxc/wysiwyg";
import { WysiwygSelectionPopover } from "@sdxc/wysiwyg/ui";

<WysiwygSelectionPopover editor={editor} aria-label="Format">
	<button
		type="button"
		aria-pressed={hasMark(state, "emphasis")}
		mix={on("click", () => editor.run((state) => toggleMark(state, "emphasis")))}
	>
		Italic
	</button>
	<input
		type="url"
		aria-label="Link address"
		mix={on("change", (event) => {
			let href = event.currentTarget.value.trim();
			editor.run((state) => setLink(state, href === "" ? null : href));
		})}
	/>
</WysiwygSelectionPopover>;
```

> [!NOTE]
> The popover is placed with CSS anchor positioning, above the text and below it where there is
> no room above. A browser without anchor positioning draws it unanchored, so keep a fixed
> toolbar too where those browsers matter.

## Test a toolbar command

A button runs a command on the instance, so a test runs the same command and reads the
markdown it writes, with no browser:

```ts {% title="resources/components/post-body.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import { createState, setBlockType } from "@sdxc/wysiwyg";
import { expect, test } from "vitest";

test("turns the paragraph into a heading", () => {
	let parsed = Markdown.parse("Hello");
	if (parsed.status !== "success") throw parsed.error;
	let state = setBlockType(createState(parsed.data.document), {
		type: "heading",
		level: 2,
	});
	expect(Markdown.stringify(state.document)).toEqual({
		status: "success",
		data: "## Hello\n",
	});
});
```

## Where to go next

- [Add a slash menu, mentions and blocks](/pkg/wysiwyg/guides/slash-menu-and-blocks) — insert
  blocks from a menu typed at the start of a line.
- [Write your own commands](/pkg/wysiwyg/guides/commands) — buttons and shortcuts for edits
  the package does not ship.
