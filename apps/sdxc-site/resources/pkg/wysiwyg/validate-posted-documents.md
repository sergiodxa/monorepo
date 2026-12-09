---
title: Validate a posted document
description: Check the document tree the editor posts, clean out what your pages should never render, and send a refusal back to the form with the writer's edit intact.
section:
    title: Rich-text editor
    order: 1
order: 2
lastUpdated: 2026-12-09
outcomes:
    - "How to refuse a posted tree that is not a well-formed document"
    - "How to drop raw HTML, refuse unsafe links and cap headings and length"
    - "How to send a refusal back to the form without losing the writer's edit"
---

The [`@sdxc/wysiwyg`](/pkg/wysiwyg) field posts its document tree as JSON, and anything can post
to your action: a tree built by hand can hold raw HTML, a `javascript:` link or a megabyte of
text. Treat the field like any other untrusted input. Check its shape, clean it, then write it
as Markdown. This guide builds on [Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/markdown @sdxc/result @sdxc/http
```

## Check the shape

`documentSchema` from `@sdxc/markdown/schema` checks every node of the tree with
`remix/data-schema`, and fills in the positions and attributes the editor leaves out:

```ts {% title="app/services/posts/body.ts" %}
import type { Markdown } from "@sdxc/markdown";

import { documentSchema } from "@sdxc/markdown/schema";
import * as s from "remix/data-schema";

export function readDocument(value: unknown): Markdown.Document | undefined {
	let json = typeof value === "string" ? parseJSON(value) : undefined;
	let checked = s.parseSafe(documentSchema, json);
	return checked.success ? checked.value : undefined;
}

function parseJSON(text: string): unknown {
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return undefined;
	}
}
```

A missing field, text that is not JSON and a node of an unknown type all read as `undefined`.
The editor never posts one, so only a request your form did not make lands there.

## Clean the tree

A well-formed tree can still hold things your pages should not render. `walk` from
`@sdxc/markdown/walk` rewrites the tree in one pass, and a handler that returns `null` removes
its node:

```ts {% title="app/services/posts/body.ts" %}
import type { Result } from "@sdxc/result";

import { toPlainText } from "@sdxc/markdown/plain";
import { walk } from "@sdxc/markdown/walk";
import { failure, isFailure, success } from "@sdxc/result";

const TAGS = new Set(["callout"]);
const SAFE_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);
const MAX_CHARACTERS = 20_000;

export const CLEAN_BODY = {
	html: () => null,
	inlineHtml: () => null,
	element: () => null,
	tag: (node) => (TAGS.has(node.name) ? undefined : null),
	heading: (node) => (node.level > 3 ? { ...node, level: 3 } : undefined),
} satisfies Markdown.Visitor;

export function cleanBody(
	document: Markdown.Document,
): Result<Markdown.Document, Error> {
	let unsafe = false;
	let cleaned = walk(document, {
		...CLEAN_BODY,
		link(node) {
			if (!isSafeURL(node.href)) unsafe = true;
		},
		image(node) {
			if (!isSafeURL(node.src)) unsafe = true;
		},
	});
	if (isFailure(cleaned)) return failure(new Error("The body could not be read."));
	if (unsafe)
		return failure(new Error("Links and images need a web or email address."));
	if (toPlainText(cleaned.data).length > MAX_CHARACTERS)
		return failure(new Error("Keep the body under 20,000 characters."));
	return success(cleaned.data);
}

function isSafeURL(url: string): boolean {
	let parsed = URL.parse(url, "https://example.com");
	return parsed !== null && SAFE_PROTOCOLS.has(parsed.protocol);
}
```

Each rule covers one way a hand-built tree differs from what the editor writes:

- **Raw HTML** (`html`, `inlineHtml`) is written back verbatim by `stringify`, so dropping it
  keeps `<script>` out of the stored Markdown whichever renderer reads it later.
- **Tags and elements** are kept only when your app registers them; any other `tag` or
  allowlisted HTML `element` goes.
- **Headings** deeper than level 3 become level 3, the deepest the page styles.
- **Links and images** go through the URL parser, which reads `JavaScript:` and a tab inside the
  scheme the way a browser does. Relative URLs, `#anchors`, `http`, `https` and `mailto` pass,
  and `javascript:` and `data:` are refused.
- **Length** is counted on the text a reader sees, from `@sdxc/markdown/plain`, so formatting
  and link addresses do not count against it.

Drop a node when the page can do without it, and refuse when dropping would change what the
writer meant: a link the server removed silently would read as plain text after the save.

## Answer the form

Read, clean, then write the tree with `stringify` from `@sdxc/markdown/stringify`. A refusal
renders the form again with the tree the writer posted, so their edit survives the round trip:

```tsx {% title="app/http/controllers/posts/update.tsx" %}
import { redirect } from "@sdxc/http/response";
import { stringify } from "@sdxc/markdown/stringify";
import { isFailure, unwrap } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import Post from "~/app/models/post";
import { cleanBody, readDocument } from "~/app/services/posts/body";
import { EditPostPage } from "~/resources/views/posts/edit";
import routes from "~/routes/web";

export default createAction(routes.posts.update, async (ctx) => {
	let { id } = s.parse(s.object({ id: s.string() }), ctx.params);
	let posted = readDocument(ctx.formData.get("body"));
	if (!posted) return new Response("Unreadable body", { status: 400 });

	let cleaned = cleanBody(posted);
	if (isFailure(cleaned)) {
		let page = (
			<EditPostPage
				id={id}
				document={JSON.stringify(posted)}
				error={cleaned.error.message}
			/>
		);
		return ctx.render(page, { status: 400 });
	}

	await Post.update(ctx.db, id, { body: unwrap(stringify(cleaned.data)) });
	return redirect(routes.posts.show.href({ id }), {
		status: redirect.Status.SeeOther,
	});
});
```

`stringify` fails only for a frontmatter value YAML cannot write, and a body has no frontmatter,
so `unwrap` is safe here. The page shows the message beside the editor:

```tsx {% title="resources/views/posts/edit.tsx" %}
<div>
	{handle.props.error ? (
		<p id="body-error" role="alert">
			{handle.props.error}
		</p>
	) : null}
	<PostBody name="body" document={handle.props.document} />
</div>
```

The posted tree passed `documentSchema`, so it is safe to hand back to the editor.

## Test it

Post what an attacker would, a tree built by hand, and assert on the result:

```ts {% title="app/services/posts/body.test.ts" %}
import { expect, test } from "vitest";

import { cleanBody, readDocument } from "~/app/services/posts/body";

function posted(...children: unknown[]) {
	return readDocument(JSON.stringify({ type: "document", children }))!;
}

test("refuses a javascript: link", () => {
	let link = {
		type: "link",
		href: " Java\tScript:alert(1)",
		children: [{ type: "text", value: "Click" }],
	};

	let refused = cleanBody(posted({ type: "paragraph", children: [link] }));

	expect(refused.status === "failure" && refused.error.message).toBe(
		"Links and images need a web or email address.",
	);
});

test("drops raw HTML", () => {
	let cleaned = cleanBody(posted({ type: "html", value: "<script></script>" }));

	expect(cleaned.status === "success" && cleaned.data.children).toEqual([]);
});

test("refuses a tree that is not a document", () => {
	expect(readDocument('{"type":"document","children":[{"type":"script"}]}')).toBe(
		undefined,
	);
});
```

## Where to go next

- [Move from a markdown textarea](/pkg/wysiwyg/guides/move-from-a-textarea) — open the bodies
  you already store in the editor, and check they save back unchanged.
- [Preview, Markdown and counts beside the editor](/pkg/wysiwyg/guides/preview-and-counts) — show
  the length limit while the writer types.
- [Anchor, polish and lint markdown](/pkg/markdown/guides/plugins) — more visitors to run in
  the same walk.
