---
title: Use Escape as an action
description: Cancel an edit, close an editor in a dialog or stop a streaming reply on Escape, in the right order with the editor's block selection and open suggestion lists.
section:
    title: Rich-text editor
    order: 1
order: 9
lastUpdated: 2026-12-09
outcomes:
    - "Which handlers Escape reaches, and in what order"
    - "How to cancel an edit or stop a stream on Escape"
    - "How to let a dialog close on Escape from inside the editor"
---

Escape means "never mind": cancel this edit, close this editor, stop that reply.
[`@sdxc/wysiwyg`](/pkg/wysiwyg) already uses the key, so an app's own Escape has to fit in with
it. This guide shows where Escape goes and how to add yours. It builds on
[Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Where Escape goes

Every shortcut comes from the editor's extensions, and for one key the extension listed last
runs first. A command that returns `false` hands the key to the next one; anything else keeps
it, and the browser never sees it. With the defaults, a command of yours and a suggestion list,
Escape goes to:

1. An open suggestion list, which closes. A closed list hands Escape on.
2. Your command.
3. The editor's own, from `blockKeys()` in the defaults: Escape selects the blocks the text
   selection touches, and with blocks selected it returns to the text.

So list your extension after `defaultExtensions()` and before the suggestion lists:

```tsx {% title="resources/components/comment-body.tsx" %}
let editor = new Editor(document, {
	extensions: [...defaultExtensions(), escapeToCancel(), people],
});
```

The editor keeps Escape for itself whenever a command takes it, so a `<dialog>` around the
editor stays open: the browser closes a dialog only on an Escape no one has handled.

## Cancel an edit

An inline edit form, such as a comment opened for editing, goes back to the saved text when the
writer presses Escape. A form reset puts the editor back to the document it mounted with:

```ts {% title="resources/components/escape-to-cancel.ts" %}
import type { Extension } from "@sdxc/wysiwyg";

export function escapeToCancel(): Extension {
	return {
		keys: {
			Escape(editor) {
				if (editor.selectedBlocks) return false;
				editor.root?.closest("form")?.reset();
				editor.root?.blur();
			},
		},
	};
}
```

With blocks selected, the command hands Escape on, so the editor returns to the text first.
Since the command takes Escape otherwise, the editor no longer selects blocks with it;
`WysiwygBlockHandle` still does, on a click.

To hide the form as well, give it a `reset` listener that does, and the same code closes it
from Escape or a Cancel button of `type="reset"`.

## Close an editor in a dialog

An editor in a `<dialog>` can leave Escape to the browser, which closes the dialog and fires
its `cancel` and `close` events. Setting a key to `null` removes every command earlier
extensions gave it:

```tsx {% title="resources/components/edit-dialog.tsx" %}
let editor = new Editor(document, {
	extensions: [...defaultExtensions(), { keys: { Escape: null } }, people],
});
```

The suggestion list comes after the `null`, so it keeps its Escape: the first press closes an
open list, and the next one closes the dialog.

## Stop a streaming reply

In a chat composer, Escape stops the reply that is streaming in. The command clicks the form's
stop button while there is one, and hands Escape on otherwise, so the editor's block selection
works between replies:

```ts {% title="resources/components/escape-to-stop.ts" %}
import type { Extension } from "@sdxc/wysiwyg";

export function escapeToStop(): Extension {
	return {
		keys: {
			Escape(editor) {
				let form = editor.root?.closest("form");
				let stop =
					form?.querySelector<HTMLButtonElement>("button[data-stop]");
				if (!stop) return false;
				stop.click();
			},
		},
	};
}
```

Clicking the button runs whatever stops the stream, so the button and the key share one path.

## Where to go next

- [Submit a form with Enter](/pkg/wysiwyg/guides/submit-with-enter) — the other key a composer
  takes over, in the same order.
- [Mention people with @](/pkg/wysiwyg/guides/mentions) — a suggestion list that takes Escape
  first.
- [Write your own commands](/pkg/wysiwyg/guides/commands) — the functions a key command runs.
