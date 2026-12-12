---
title: Lock the editor and discard changes
description: Show a document read-only, disable the editor while a request runs or a thread is closed, and replace the whole document to discard changes or load another draft.
section:
    title: Rich-text editor
    order: 1
order: 18
lastUpdated: 2026-12-11
outcomes:
    - "How to show a document read-only, still selectable and copyable"
    - "How to disable the editor so it refuses edits and posts nothing"
    - "How to discard changes or load another draft with reset()"
---

An editor sometimes has to stop taking edits. A reviewer reads a document they cannot change, a
reply box waits while its message sends, or a thread was closed. [`@sdxc/wysiwyg`](/pkg/wysiwyg)
has two locks for this, `readOnly` and `disabled`, which work like the attributes of the same
name on a form field. This guide builds on [Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Show a document read-only

Pass `readOnly` to `WysiwygEditor`, and the editor refuses typing, shortcuts, paste, drop, undo,
block dragging and every `editor.run(…)`. The writer can still select and copy the text, and
the element stays in the tab order with `aria-readonly="true"`, so a screen reader announces it
as text they can read but not change:

```tsx {% title="resources/components/document-body.tsx" %}
<WysiwygEditor editor={editor} name="body" aria-label="Body" readOnly={!canEdit} />
```

Read-only also covers what islands draw. Checkboxes, inputs and buttons inside a custom block are
disabled while the lock holds and come back as they were when it lifts.

The prop updates live, so an Edit button only has to render again with the new value:

```tsx {% title="resources/components/document-body.tsx" %}
let editing = false;

function toggle() {
	editing = !editing;
	void handle.update();
}

return () => (
	<>
		<button type="button" mix={on("click", toggle)}>
			{editing ? "Done" : "Edit"}
		</button>
		<WysiwygEditor
			editor={editor}
			name="body"
			aria-label="Body"
			readOnly={!editing}
		/>
	</>
);
```

Outside Remix, set `editor.readOnly = true` on the `Editor` itself; `editor.editable` is true
while neither lock is set.

## Disable the editor

`disabled` refuses the same edits and also does what a disabled form field does. It takes the
editor out of the tab order with `aria-disabled="true"`, and it disables the hidden field, so the
form posts nothing for it. Use it while the editor's value does not apply, such as a reply box on
a closed thread:

```tsx {% title="resources/components/reply-box.tsx" %}
<form method="post">
	<WysiwygEditor
		editor={editor}
		name="body"
		aria-label="Reply"
		disabled={thread.closed}
	/>
	<button type="submit" disabled={thread.closed}>
		Send
	</button>
</form>
```

Disable your own toolbar buttons with the same value; `editor.run(…)` refuses their commands
either way.

Both locks are about the writer. Changes that do not come from the writer still apply: patches
from collaborators through `editor.apply(…)`, and `clear()` and `reset(…)` from your own code.
A shared document keeps updating while one viewer reads it.

## Discard changes or load another draft

`editor.reset(document)` replaces the whole document as one undo step, puts the caret at its
start and keeps focus. A Discard button parses the saved Markdown again and resets to it:

```ts {% title="resources/components/document-body.tsx" %}
import { Markdown } from "@sdxc/markdown";

function discard() {
	let parsed = Markdown.parse(savedMarkdown);
	if (parsed.status === "success") editor.reset(parsed.data.document);
}
```

Cmd or Ctrl+Z brings the discarded text back. `editor.clear()` is `reset` to an empty
paragraph, which [Submit a form with Enter](/pkg/wysiwyg/guides/submit-with-enter) uses after a
message is sent. `WysiwygEditor` already calls `reset` with the document it started with when
its form is reset, so `<button type="reset">` discards changes with no code.

## Where to go next

- [Submit a form with Enter](/pkg/wysiwyg/guides/submit-with-enter) — check `isEmpty` and clear
  the editor after a submit.
- [Edit one document together](/pkg/wysiwyg/guides/collaboration) — the patches that keep
  arriving while an editor is locked.
- [Build a formatting toolbar](/pkg/wysiwyg/guides/toolbar) — the buttons to disable along with the editor.
