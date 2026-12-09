---
title: Use the editor without Remix
description: Attach the same Editor instance to an element from React or plain DOM code, listen to its events, post its markdown and release it on unmount.
section:
    title: Rich-text editor
    order: 1
order: 7
lastUpdated: 2026-12-09
outcomes:
    - "How `attach` and an abort signal tie the editor to an element's lifetime"
    - "How to wire the editor into a React component"
    - "How to post the document from a form without the Remix component"
---

The [`@sdxc/wysiwyg`](/pkg/wysiwyg) `Editor` needs no framework. It holds the document, the
selection and the history; attached to an element, it makes the element editable and draws
into it. A binding for any framework creates the instance, attaches it and listens to what it
needs, and every command, extension and block works the same way.

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Attach it to an element

```ts {% title="resources/components/editor.ts" %}
import { Markdown } from "@sdxc/markdown";
import { Editor } from "@sdxc/wysiwyg";

export function mountEditor(
	element: HTMLElement,
	source: string,
	signal: AbortSignal,
) {
	let parsed = Markdown.parse(source);
	if (parsed.status !== "success") return undefined;
	let editor = new Editor(parsed.data.document);
	editor.attach(element, { signal });
	return editor;
}
```

The editor draws into one element at a time and owns everything inside it. Aborting the signal,
or calling `editor.detach()`, releases the element and removes every listener; commands, `undo`
and `state` keep working on the instance between attachments.

## Wire it into React

Keep the instance for the component's lifetime and attach it in an effect. React renders no
children into the editor's element:

```tsx {% title="resources/components/body-editor.tsx" %}
import type { Markdown } from "@sdxc/markdown";

import { Editor, hasMark, toggleMark } from "@sdxc/wysiwyg";
import { useEffect, useRef, useState } from "react";

export function BodyEditor({ document }: { document: Markdown.Document }) {
	let [editor] = useState(() => new Editor(document));
	let [state, setState] = useState(editor.state);
	let ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!ref.current) return;
		let controller = new AbortController();
		editor.attach(ref.current, { signal: controller.signal });
		editor.addEventListener("select", (event) => setState(event.state), {
			signal: controller.signal,
		});
		return () => controller.abort();
	}, [editor]);

	return (
		<>
			<button
				aria-pressed={hasMark(state, "strong")}
				onMouseDown={(event) => event.preventDefault()}
				onClick={() => editor.run((current) => toggleMark(current, "strong"))}
			>
				Bold
			</button>
			<div ref={ref} aria-label="Body" />
		</>
	);
}
```

## Post it from a form

Write the document into a hidden field on every change, so the form posts it like the textarea
it replaces. `editor.serialize()` writes the tree as JSON for the server to check with
`@sdxc/markdown/schema`, or markdown once `markdownClipboard()` is among the extensions:

```ts {% title="resources/components/editor.ts" %}
import type { Editor } from "@sdxc/wysiwyg";

export function postAs(editor: Editor, field: HTMLInputElement, signal: AbortSignal) {
	editor.addEventListener(
		"change",
		(event) => {
			field.value = editor.serialize(event.document) ?? field.value;
		},
		{ signal },
	);
}
```

> [!NOTE]
> The editor draws a registered tag that holds blocks as a plain `div[data-tag]` with its
> blocks editable inside. Pass `views` to `attach`, or add them through an extension, to draw
> each tag your own way.

## Test it without a browser

The instance runs every command without an element, so a test needs no DOM:

```ts {% title="resources/components/editor.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import { Editor, insertText } from "@sdxc/wysiwyg";
import { expect, test } from "vitest";

test("undoes typing as one step", () => {
	let parsed = Markdown.parse("Hello");
	if (parsed.status !== "success") throw parsed.error;
	let editor = new Editor(parsed.data.document);
	editor.run((state) => insertText(state, "Hi "), "insertText");
	editor.undo();
	expect(Markdown.stringify(editor.state.document)).toEqual({
		status: "success",
		data: "Hello\n",
	});
});
```

## Where to go next

- [Write your own commands](/pkg/wysiwyg/guides/commands) — new edits as pure functions.
- [Edit one document together](/pkg/wysiwyg/guides/collaboration) — follow the same instance
  from a server you run.
