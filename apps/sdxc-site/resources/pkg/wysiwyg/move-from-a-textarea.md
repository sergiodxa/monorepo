---
title: Move from a markdown textarea
description: Open the Markdown bodies an app already stores in the rich-text editor, keep a textarea for the few it cannot read, and prove every body saves back to the same page.
section:
    title: Rich-text editor
    order: 1
order: 3
lastUpdated: 2026-12-09
outcomes:
    - "How to open stored Markdown in the editor with no data migration"
    - "How to keep the textarea for a body the parser refuses"
    - "How to test that every stored body renders the same page after a save"
---

An app that already stores Markdown from a `<textarea>` keeps storing Markdown: the server parses
each body into the tree [`@sdxc/wysiwyg`](/pkg/wysiwyg) edits, and writes the posted tree back.
Nothing in the database changes until a writer saves. This guide covers what changes for content
that was written by hand, building on
[Validate a posted document](/pkg/wysiwyg/guides/validate-posted-documents).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown @sdxc/result
```

## Open stored bodies in the editor

Parse the body on the server, and hand the editor the JSON its own field posts:

```ts {% title="app/services/posts/editor-document.ts" %}
import { Markdown } from "@sdxc/markdown";
import { Editor } from "@sdxc/wysiwyg";

export function editorDocument(markdown: string): string | null {
	let parsed = Markdown.parse(markdown);
	if (parsed.status !== "success") return null;
	return new Editor(parsed.data.document).serialize();
}
```

An `Editor` works without an element, and `serialize()` writes the tree the way the field does:
normalized and without source positions. Parse with the same options the page renders with, so
a registered tag opens as the tag it is.

## Keep the textarea for a body the parser refuses

`Markdown.parse` stops on a few bodies, such as one opening with a frontmatter block that is not
valid YAML. Open those in the textarea they were written in, under a field name of its own:

```tsx {% title="resources/views/posts/edit.tsx" %}
let document = editorDocument(post.body);

return document === null ? (
	<textarea name="markdown" aria-label="Post body" defaultValue={post.body} />
) : (
	<PostBody name="body" document={document} />
);
```

The action saves the textarea's Markdown as it arrives, and the editor's tree as it did before:

```ts {% title="app/http/controllers/posts/update.tsx" %}
let markdown = ctx.formData.get("markdown");
if (typeof markdown === "string") {
	await Post.update(ctx.db, id, { body: markdown });
	return redirect(routes.posts.show.href({ id }), {
		status: redirect.Status.SeeOther,
	});
}

let posted = readDocument(ctx.formData.get("body"));
```

From there the action reads, cleans and writes the tree as before.

Once the writer fixes the body and saves, it parses, and opens in the editor from then on.

## Expect the first save to rewrite the Markdown

`Markdown.stringify` writes one form of each construct, and the editor joins lines a writer
wrapped by hand. A body written as:

```md
Some _emphasis_ and **strong** text
written across
lines.

- one
- two
```

saves, with no edit, as:

```md
Some _emphasis_ and **strong** text written across lines.

- one
- two
```

Both render the same page, and saving again writes the same text. The stored Markdown shows a
large diff once, on each body's first save, so tell anyone who reviews content history to expect
it.

## Test every stored body

"Unchanged" means the same page, since the text changes. Run every body you store through a load
and a save with no edit, and compare what it renders:

```ts {% title="app/services/posts/editor-document.test.ts" %}
import { readdirSync, readFileSync } from "node:fs";

import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { stringify } from "@sdxc/markdown/stringify";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readDocument } from "~/app/services/posts/body";
import { editorDocument } from "~/app/services/posts/editor-document";

const BODIES = readdirSync("test/fixtures/bodies").map((file) => [
	file,
	readFileSync(`test/fixtures/bodies/${file}`, "utf8"),
]);

function save(markdown: string): string {
	let json = editorDocument(markdown);
	if (json === null) throw new Error("The body did not open in the editor");
	return unwrap(stringify(readDocument(json)!));
}

function page(markdown: string): string {
	let { document } = unwrap(Markdown.parse(markdown));
	return toHTML(document).replace(/\s+/g, " ").trim();
}

describe.each(BODIES)("%s", (_, body) => {
	test("renders the same page after a save", () => {
		expect(page(save(body))).toBe(page(body));
	});

	test("writes the same Markdown on every later save", () => {
		let once = save(body);
		expect(save(once)).toBe(once);
	});
});
```

Export your stored bodies into the fixtures folder, or read them from a copy of the database.
Collapsing whitespace in `page` sets aside the line breaks between rendered tags, which the
editor's joined lines change and a browser ignores.

## Where to go next

- [Validate a posted document](/pkg/wysiwyg/guides/validate-posted-documents) — the checks the
  save runs before it writes Markdown.
- [Build a formatting toolbar](/pkg/wysiwyg/guides/toolbar) — the buttons writers used to type as
  Markdown.
- [Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown) — registered tags, styling and
  the clipboard.
