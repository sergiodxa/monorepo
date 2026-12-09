---
title: Submit a form with Enter
description: Send a comment or a message on Enter with a line break on Shift+Enter, refuse an empty document, keep Enter for an open suggestion list, and clear the editor after the submit.
section:
    title: Rich-text editor
    order: 1
order: 8
lastUpdated: 2026-12-09
outcomes:
    - "How to submit the editor's form on Enter through a keys extension"
    - "How Enter still picks from an open suggestion list"
    - "How to refuse an empty document and reset the editor after a submit"
---

In a chat composer, a comment box or a one-line field, Enter sends and Shift+Enter breaks the
line. [`@sdxc/wysiwyg`](/pkg/wysiwyg) reads every shortcut from its extensions, so sending on
Enter is a `keys` extension that asks the native form to submit. The form posts the document
tree as it does from a button. This guide builds on
[Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Submit on Enter

A key command receives the editor, and the editor's `root` is the element it edits, inside the
form. Ask that form to submit unless the document holds no text:

```ts {% title="resources/components/submit-with-enter.ts" %}
import type { Markdown } from "@sdxc/markdown";
import type { Extension } from "@sdxc/wysiwyg";

import { blocksText } from "@sdxc/wysiwyg";

export function isEmpty(document: Markdown.Document): boolean {
	return blocksText(document.children).trim() === "";
}

export function submitWithEnter(): Extension {
	return {
		keys: {
			Enter(editor) {
				if (editor.selectedBlocks) return false;
				if (!isEmpty(editor.state.document)) {
					editor.root?.closest("form")?.requestSubmit();
				}
			},
		},
	};
}
```

A command that returns nothing has handled the key, so Enter on an empty document does
nothing. Returning `false` hands the key on: with whole blocks selected, Enter goes back to the
editor, which returns to editing the text. Enter that ends an input method's composition, such
as choosing Japanese characters, never reaches the command, so it never sends half-typed text.

`requestSubmit()` submits the way the form's submit button does: it checks the form's other
fields against their constraints, such as `required`, and dispatches `submit`, so every
listener and a router that handles forms see it. `form.submit()` skips both.

Shift+Enter matches no command, so the browser handles it and the editor inserts a line break
inside the paragraph, stored as a hard break. To start a new paragraph or list item instead,
map it:

```ts {% title="resources/components/submit-with-enter.ts" %}
import { insertParagraph } from "@sdxc/wysiwyg";

"Shift-Enter": (editor) => editor.run(insertParagraph, "insertParagraph"),
```

## Let Enter pick from a suggestion list

Extensions listed later run first, and an open suggestion list takes Enter to pick its
highlighted item. List the menus after `submitWithEnter()`, so Enter reaches the form only while
every list is closed:

```tsx {% title="resources/components/comment-body.tsx" %}
let people = mentions<Person>({ items: searchPeople });
let editor = new Editor(document, {
	extensions: [...defaultExtensions(), submitWithEnter(), people],
});
```

Typing `@an` and pressing Enter writes `@ana`; the next Enter sends the comment. A closed list
lets the key through, which is how it reaches `submitWithEnter()`.

## Refuse an empty submit and reset after

The submit button sends an empty document as readily as Enter would, and the editor should be
empty again once the comment went. Both belong on the form's `submit` event, from the island
that owns the editor:

```tsx {% title="resources/components/comment-body.tsx" %}
import { ref } from "remix/component";

function follow(node: HTMLElement, signal: AbortSignal) {
	let form = node.closest("form");
	if (!form) return;
	form.addEventListener(
		"submit",
		(event) => {
			if (isEmpty(editor.state.document)) {
				event.preventDefault();
				editor.root?.focus();
				return;
			}
			setTimeout(() => form.reset());
		},
		{ signal },
	);
}

return () => (
	<div mix={ref(follow)}>
		<WysiwygEditor editor={editor} name="body" aria-label="Comment" />
	</div>
);
```

A form reset puts every editor in it back to the document it mounted with, which for a new
comment is an empty one. The reset waits a task, so the submission reads the comment first:
the browser builds the form data while it dispatches `submit`, and a script that sends the form
itself reads it in its own `submit` listener. A submit that loads a new page replaces the
editor anyway.

## Where to go next

- [Use Escape as an action](/pkg/wysiwyg/guides/escape) — cancel an edit or stop a streaming
  reply from the keyboard.
- [Mention people with @](/pkg/wysiwyg/guides/mentions) — the suggestion list Enter picks from.
- [Write your own commands](/pkg/wysiwyg/guides/commands) — the functions a key command runs.
