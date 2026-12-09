---
title: Draw your own blocks
description: Draw a tag with your own Remix component while its blocks stay editable, refuse edits that break a document's shape, and highlight text that is never saved.
section:
    title: Rich-text editor
    order: 1
order: 13
lastUpdated: 2026-12-09
outcomes:
    - "How to draw a tag with `remixView` and keep its blocks editable with `WysiwygContent`"
    - "How a `filter` refuses an edit that would break the document's shape"
    - "How to highlight search matches with decorations that are never saved"
---

A CMS has blocks of its own: a product card, a pull quote with an author, a section a template
requires. [`@sdxc/wysiwyg`](/pkg/wysiwyg) draws each as a component you write, edited where it
stands, while the document stays markdown. This guide adds a `<product>` tag, keeps a post's
title in place, and highlights search matches.

```bash
npm add @sdxc/wysiwyg @sdxc/markdown
```

## Register the tag and its view

An extension registers the tag the editor reads and the view that draws it. `remixView` draws a
node with a Remix component, and `WysiwygContent` marks where the tag's blocks go: they stay in
the editor's own selection and undo, so typing inside the card is typing in the document.

```tsx {% title="resources/components/product-block.tsx" %}
import type { Markdown } from "@sdxc/markdown";
import type { Extension } from "@sdxc/wysiwyg";
import type { WysiwygViewProps } from "@sdxc/wysiwyg/ui";
import type { Handle } from "remix/component";

import { remixView, WysiwygContent } from "@sdxc/wysiwyg/ui";
import { on } from "remix/component";

function ProductBlock(handle: Handle<WysiwygViewProps<Markdown.Tag>>) {
	return () => {
		let { node, replace } = handle.props;
		return (
			<article data-product>
				<input
					aria-label="SKU"
					value={String(node.attributes.sku ?? "")}
					mix={on("change", (event) =>
						replace({
							...node,
							attributes: {
								...node.attributes,
								sku: event.currentTarget.value,
							},
						}),
					)}
				/>
				<WysiwygContent />
			</article>
		);
	};
}

export function products(): Extension {
	return {
		markdown: { tags: { product: { content: "blocks" } } },
		views: { product: remixView(ProductBlock) },
	};
}
```

Add `products()` to the editor's extensions, and parse the document with
`markdownOptions(extensions)` so `<product sku="…">` reads as a tag. `replace` writes the edited
node as one undo step. A component without `WysiwygContent` draws the node whole, as a chart or
a video does.

> [!NOTE]
> Every tag holding blocks is already editable through a default frame: a header with a field
> per attribute above its blocks. Write a view when the block should look like the page.

## Refuse edits that break the shape

A `filter` sees every edit made in the editor before it is shown, and returns `null` to keep the
state before it. This one keeps the post's first block a heading:

```ts {% title="resources/components/post-body.ts" %}
import type { Extension } from "@sdxc/wysiwyg";

export function keepTitle(): Extension {
	return {
		filter: (next) =>
			next.document.children[0]?.type === "heading" ? next : null,
	};
}
```

Filters run on edits typed, pasted or run as commands in this editor. Patches applied from
elsewhere, such as another person's edits, arrive as they are.

## Highlight search matches

A decoration is drawn over the document and never saved. A text range takes a named highlight,
styled with `::highlight(name)`, and a block takes attributes. `editor.decorate` adds a source of
decorations until its signal aborts, and `redecorate()` redraws when the query changes:

```ts {% title="resources/components/post-search.ts" %}
import type { Decoration, Editor } from "@sdxc/wysiwyg";

import { runsOf, textblockAt } from "@sdxc/wysiwyg";

export function search(editor: Editor, signal: AbortSignal) {
	let query = "";
	editor.decorate(
		(state) => {
			if (query === "") return [];
			let found: Decoration[] = [];
			state.document.children.forEach((_, index) => {
				let block = textblockAt(state.document, [index]);
				if (!block) return;
				let text = runsOf(block)
					.map((run) => (run.kind === "text" ? run.text : " "))
					.join("");
				let at = text.toLowerCase().indexOf(query.toLowerCase());
				if (at < 0) return;
				let path = [index];
				found.push({
					from: { path, offset: at },
					to: { path, offset: at + query.length },
					highlight: "search",
				});
			});
			return found;
		},
		{ signal },
	);
	return (next: string) => {
		query = next;
		editor.redecorate();
	};
}
```

```css {% title="resources/css/editor.css" %}
::highlight(search) {
	background: mark;
}
```

An extension can return decorations from `decorations(state)` too, for one that ships with the
editor.

## Test the filter

A filter runs when the instance runs a command, so a test needs no browser:

```ts {% title="resources/components/post-body.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import { defaultExtensions, Editor, setBlockType } from "@sdxc/wysiwyg";
import { expect, test } from "vitest";

import { keepTitle } from "./post-body.ts";

test("keeps the title a heading", () => {
	let parsed = Markdown.parse("# Title\n\nBody");
	if (parsed.status !== "success") throw parsed.error;
	let editor = new Editor(parsed.data.document, {
		extensions: [...defaultExtensions(), keepTitle()],
	});
	editor.run((state) => setBlockType(state, { type: "paragraph" }));
	expect(editor.state.document.children[0]?.type).toBe("heading");
});
```

## Where to go next

- [Write your own commands](/pkg/wysiwyg/guides/commands) — insert a product block from a
  button or the slash menu.
- [Edit one document together](/pkg/wysiwyg/guides/collaboration) — several people in one
  document through a server you run.
