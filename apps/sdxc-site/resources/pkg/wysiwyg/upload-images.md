---
title: Upload images
description: Let writers paste a screenshot, drop a file or pick one from a button, upload it to your server, and store it as a markdown image.
section:
    title: Rich-text editor
    order: 1
order: 12
lastUpdated: 2026-12-09
outcomes:
    - "How pasted, dropped and picked images upload while the editor shows them at once"
    - "How to take an upload on the server, check its type and size, and store it in R2"
    - "What the saved markdown holds, and how to ask for alt text"
---

A writer expects a pasted screenshot to just appear. [`@sdxc/wysiwyg`](/pkg/wysiwyg)'s
`uploads()` extension shows a pasted, dropped or picked image straight away, hands the file to
your `upload` function, and swaps in the URL it resolves to. The document stays a markdown tree
the whole time, so what the form posts is `![alt](url)`. This guide builds on
[Edit markdown as rich text](/pkg/wysiwyg/guides/edit-markdown).

```bash
npm add @sdxc/wysiwyg @sdxc/markdown @sdxc/uuid
```

## Add the uploads extension

`upload` receives each image file and resolves to `{ src, alt? }`. The editor shows the image from
a `blob:` URL while it runs, then replaces it with `src`, as an edit undo skips, so one undo still
removes the whole image. A rejected upload removes the image and calls `failed`:

```tsx {% title="resources/components/post-body.tsx" %}
import type { Markdown } from "@sdxc/markdown";
import type { Handle } from "remix/component";

import { defaultExtensions, Editor, uploads } from "@sdxc/wysiwyg";
import { WysiwygEditor } from "@sdxc/wysiwyg/ui";
import { clientEntry } from "remix/component";

type PostBodyProps = { name: string; document: string };

async function send(file: File): Promise<string> {
	let response = await fetch("/uploads", {
		method: "POST",
		headers: { "Content-Type": file.type },
		body: file,
	});
	if (!response.ok) throw new Error(await response.text());
	let { url } = (await response.json()) as { url: string };
	return url;
}

export const PostBody = clientEntry(
	import.meta.url,
	function PostBody(handle: Handle<PostBodyProps>) {
		let editor = new Editor(
			JSON.parse(handle.props.document) as Markdown.Document,
			{
				extensions: [
					...defaultExtensions(),
					uploads({
						upload: async (file) => ({ src: await send(file) }),
						failed: (file) => alert(`${file.name} did not upload`),
					}),
				],
			},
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

That covers pasting and dropping: a screenshot pasted at the caret, or a file dragged from the
desktop and dropped between two words, lands there. `accept(file)` picks other files than
`image/*`, and anything it leaves pastes or drops as it did before.

## Add an "Insert image" button

`editor.insertFiles(files)` runs the same upload at the caret, so a button only has to open a file
picker. Reset the input after each pick, so picking the same file again still fires `change`:

```tsx {% title="resources/components/post-body.tsx" %}
import { on, ref } from "remix/component";

let picker: HTMLInputElement | undefined;

<button type="button" mix={on("click", () => picker?.click())}>
	Insert image
</button>;
<input
	type="file"
	accept="image/*"
	multiple
	hidden
	mix={[
		ref((element) => (picker = element)),
		on("change", (event) => {
			let input = event.currentTarget;
			editor.insertFiles([...(input.files ?? [])]);
			input.value = "";
		}),
	]}
/>;
```

## Ask for alt text

`upload` can wait on the writer as well as the server, since the image is already showing. Open a
`<dialog>` while the file uploads, and resolve with both:

```tsx {% title="resources/components/post-body.tsx" %}
let dialog: HTMLDialogElement | undefined;

function askAlt(): Promise<string> {
	let open = dialog;
	if (!open) return Promise.resolve("");
	open.querySelector("form")?.reset();
	open.showModal();
	return new Promise((resolve) => {
		open.addEventListener(
			"close",
			() => resolve(open.querySelector("input")?.value.trim() ?? ""),
			{ once: true },
		);
	});
}

uploads({
	async upload(file) {
		let [src, alt] = await Promise.all([send(file), askAlt()]);
		return { src, alt };
	},
});

<dialog mix={ref((element) => (dialog = element))}>
	<form method="dialog">
		<label>
			Describe the image
			<input name="alt" />
		</label>
		<button>Done</button>
	</form>
</dialog>;
```

`<form method="dialog">` closes the dialog on submit with no script of its own. An empty answer
stores `![](url)`, which tells screen readers the image is decoration.

## Take the upload on the server

Declare the route, then store the body in R2 under a fresh key and answer with its public URL.
Check the type against a short list and the size before reading the body, and again after, since
`Content-Length` is only what the client claims:

```ts {% title="routes/web.ts" %}
import { post, route } from "remix/routes";

export default route({
	uploads: post("/uploads"),
});
```

```ts {% title="app/http/controllers/uploads.ts" %}
import { generateUUID } from "@sdxc/uuid/v7";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const IMAGE_TYPES = new Map([
	["image/png", "png"],
	["image/jpeg", "jpg"],
	["image/gif", "gif"],
	["image/webp", "webp"],
]);

const MAX_BYTES = 5 * 1024 * 1024;

export default createAction(routes.uploads, {
	handler: async (ctx) => {
		let type = ctx.request.headers.get("Content-Type") ?? "";
		let extension = IMAGE_TYPES.get(type);
		if (!extension) {
			return new Response("Upload a PNG, JPEG, GIF or WebP image", {
				status: 415,
			});
		}
		let claimed = Number(ctx.request.headers.get("Content-Length") ?? 0);
		if (claimed > MAX_BYTES) {
			return new Response("Images must be under 5 MB", { status: 413 });
		}
		let bytes = await ctx.request.arrayBuffer();
		if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) {
			return new Response("Images must be under 5 MB", { status: 413 });
		}
		let key = `images/${generateUUID()}.${extension}`;
		await env.UPLOADS.put(key, bytes, { httpMetadata: { contentType: type } });
		return Response.json({ url: `${env.UPLOADS_URL}/${key}` });
	},
});
```

`UPLOADS` is an R2 bucket binding and `UPLOADS_URL` the public address the bucket is served from.
Storage is yours to choose: the editor only needs the URL back.

> [!WARNING]
> Put the route behind the same sign-in check as the form that uses it, or anyone can fill your
> bucket. Keep SVG off the list: an SVG can carry script, and it runs when someone opens the
> image's URL on its own.

## Check the images in what is saved

The posted tree holds each image as an `image` node, and stringifying it writes
`![Sales by month](https://images.example.com/images/0193….png)`. A form submitted while an
upload is still running posts the placeholder's `blob:` URL, which means nothing once the page
closes, so refuse any image that is not on your own host before storing:

```ts {% title="app/http/controllers/posts/update.ts" %}
import { Markdown } from "@sdxc/markdown";
import { env } from "cloudflare:workers";

let foreign: string[] = [];
Markdown.walk(document, {
	image(node) {
		if (!node.src.startsWith(`${env.UPLOADS_URL}/`)) foreign.push(node.src);
		return node;
	},
});
if (foreign.length > 0) {
	return new Response("Wait for the images to finish uploading", { status: 400 });
}
```

Drop the host check, and keep only the `blob:` one, if writers may link images hosted elsewhere.

## Test an upload

An `Editor` runs without an element, so a test hands it a file through `insertFiles` and reads
the markdown before and after the upload settles:

```ts {% title="resources/components/post-body.test.ts" %}
import { Markdown } from "@sdxc/markdown";
import { defaultExtensions, Editor, uploads } from "@sdxc/wysiwyg";
import { expect, test } from "vitest";

test("swaps the placeholder for the uploaded URL", async () => {
	let parsed = Markdown.parse("Chart:");
	if (parsed.status !== "success") throw parsed.error;
	let editor = new Editor(parsed.data.document, {
		extensions: [
			...defaultExtensions(),
			uploads({
				upload: async () => ({
					src: "https://images.example.com/a.png",
					alt: "Chart",
				}),
			}),
		],
	});
	let file = new File([new Uint8Array([137, 80, 78, 71])], "a.png", {
		type: "image/png",
	});
	editor.run((state) => ({
		...state,
		selection: {
			anchor: { path: [0], offset: 6 },
			focus: { path: [0], offset: 6 },
		},
	}));
	expect(editor.insertFiles([file])).toBe(true);
	await new Promise((resolve) => setTimeout(resolve, 0));
	expect(Markdown.stringify(editor.state.document)).toEqual({
		status: "success",
		data: "Chart:![Chart](https://images.example.com/a.png)\n",
	});
});
```

## Where to go next

- [Build a formatting toolbar](/pkg/wysiwyg/guides/toolbar) — put the "Insert image" button
  beside the formatting buttons.
- [Edit one document together](/pkg/wysiwyg/guides/collaboration) — the URL swap reaches every collaborator
  like any other edit.
- [A markdown content pipeline](/pkg/markdown/guides/pipeline) — render the stored images, with
  sizes and lazy loading.
