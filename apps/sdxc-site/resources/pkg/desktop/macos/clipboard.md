---
title: Read and write the clipboard
description: Copy and paste plain text, HTML, PNG images and file paths on the macOS clipboard from the server, putting every format of one copy on it at once.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Files and storage
    order: 2
order: 34
lastUpdated: 2026-12-07
outcomes:
    - "How to copy text, rich HTML, images and files, every format of one copy together"
    - "How to read what the clipboard holds, and check its formats without reading it"
    - "How to notice a new copy by any app through the change count"
---

The `clipboard` module reads and writes the general pasteboard, the one Command-C and Command-V
use, from the server: plain text, HTML, PNG images and file paths. `write()` puts every format of
one copy on it together, `formats()` says what is there without reading it, and images cross as
base64 PNG. This guide adds Copy and Paste to the notes of a notes app.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Copy text

`clipboard.writeText(text)` replaces the clipboard with plain text. Call it from the route a Copy
button posts to, so the button works as a plain form:

```typescript {% title="app/http/controllers/copy.ts" %}
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import { isSuccess } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.copy, async (ctx) => {
	let note = await ctx.notes.find(ctx.params.id);
	if (note === null) return new Response(null, { status: 404 });
	let copied = await clipboard.writeText(note.body);
	if (isSuccess(copied)) ctx.session.flash("copied", note.id);
	return createRedirectResponse(routes.home.index.href(), 303);
});
```

## Copy in several formats

`clipboard.write(contents)` puts every format you give on the clipboard as one copy, and the app
you paste into picks the richest one it understands. Give `text` beside `html` or `image`, since
apps without rich paste take the text. `files` are paths, and `~` works:

```typescript {% title="app/services/share.ts" %}
import * as clipboard from "@sdxc/desktop/macos/clipboard";

import type { Note } from "~/app/models/notes";

export async function copyRich(note: Note) {
	return clipboard.write({
		text: note.body,
		html: `<h1>${escapeHTML(note.title)}</h1><p>${escapeHTML(note.body)}</p>`,
	});
}

export async function copyAttachment(path: string) {
	return clipboard.write({ files: [path], text: path });
}

function escapeHTML(text: string): string {
	return text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);
}
```

A failed write leaves the clipboard as it was. `clipboard.clear()` empties it, such as after
copying a password the user should not leave behind.

## Copy an image

`image` takes a base64 PNG, so encode PNG bytes, such as a rendered page, with `btoa` first:

```typescript {% title="app/services/share.ts" %}
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import * as pdf from "@sdxc/desktop/macos/pdf";
import { isFailure } from "@sdxc/result";

export async function copyFirstPage(path: string) {
	let doc = await pdf.open(path);
	if (isFailure(doc)) return doc;
	let png = await doc.data.render(1, { width: 600 });
	if (isFailure(png)) return png;
	let binary = "";
	for (let byte of png.data) binary += String.fromCharCode(byte);
	return clipboard.write({ image: btoa(binary), text: doc.data.title ?? path });
}
```

## Paste

Each format has its reader. `readText()` and `readHTML()` answer a string or `null`,
`readImage()` answers base64 PNG converted from whatever image format was copied, or `null`, and
`readFiles()` answers the absolute paths of files copied in Finder, empty when there are none:

```typescript {% title="app/http/controllers/paste.ts" %}
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import { isFailure } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.paste, async (ctx) => {
	let text = await clipboard.readText();
	if (isFailure(text)) return new Response(text.error.message, { status: 500 });
	if (text.data !== null && text.data.trim() !== "") await ctx.notes.add(text.data);
	return createRedirectResponse(routes.home.index.href(), 303);
});
```

## Check what is on the clipboard

`formats()` answers what the clipboard holds, in the order `text`, `html`, `image`, `files`, read
from its types alone, so checking for an image costs nothing even when a large one was copied. Use
it to turn the Paste button on or off:

```typescript {% title="app/services/paste.ts" %}
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import { isFailure } from "@sdxc/result";

export async function canPasteNote(): Promise<boolean> {
	let formats = await clipboard.formats();
	if (isFailure(formats)) return false;
	return formats.data.includes("text") || formats.data.includes("files");
}
```

`changeCount()` answers a number that grows every time any app writes to the clipboard. Compare it
with the one you saw last to tell a new copy from an old one.

## Failures

| Code        | What it means for you                                                              |
| ----------- | ---------------------------------------------------------------------------------- |
| `invalid`   | `write()` got an empty copy, or an `image` that is not a base64 PNG. Fix the call. |
| `not-found` | A path in `files` is missing. The clipboard keeps what it held.                    |
| `failed`    | macOS refused the write. The clipboard keeps what it held.                         |
| `bridge`    | The call never reached macOS, such as code running outside the app.                |

An empty clipboard is never a failure: the readers answer `null` or an empty list.

## Pattern: Paste whatever was copied as a note

Read the richest format first: copied files become attachments, an image becomes a picture
note, and anything else becomes text.

```typescript {% title="app/services/paste.ts" %}
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";

import type { NoteStore } from "~/app/models/notes";

export async function pasteNote(notes: NoteStore): Promise<string | null> {
	let formats = await clipboard.formats();
	if (isFailure(formats)) return null;
	if (formats.data.includes("files")) {
		let paths = await clipboard.readFiles();
		if (isFailure(paths)) return null;
		for (let path of paths.data) {
			let name = path.split("/").pop() ?? "file";
			await files.cp(path, `~/Documents/Notes/attachments/${name}`);
			await notes.add(`Attachment: ${name}`);
		}
		return `${paths.data.length} attachments`;
	}
	if (formats.data.includes("image")) {
		let image = await clipboard.readImage();
		if (isFailure(image) || image.data === null) return null;
		let name = `${Date.now()}.png`;
		let bytes = Uint8Array.from(atob(image.data), (character) =>
			character.charCodeAt(0),
		);
		await files.write(`~/Documents/Notes/attachments/${name}`, bytes);
		await notes.add(`Picture: ${name}`);
		return "a picture";
	}
	let text = await clipboard.readText();
	if (isFailure(text) || text.data === null) return null;
	await notes.add(text.data);
	return "a note";
}
```

## Pattern: Collect everything copied while a session runs

Poll `changeCount()` and read the text only when it moved, so a clipboard history costs one cheap
call per tick.

```typescript {% title="app/services/clipboard-history.ts" %}
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import { isFailure, isSuccess } from "@sdxc/result";

export async function collectCopies(
	onCopy: (text: string) => Promise<void>,
	signal: AbortSignal,
): Promise<void> {
	let start = await clipboard.changeCount();
	if (isFailure(start)) return;
	let seen = start.data;
	while (!signal.aborted) {
		await new Promise((resolve) => setTimeout(resolve, 750));
		let count = await clipboard.changeCount();
		if (isFailure(count) || count.data === seen) continue;
		seen = count.data;
		let text = await clipboard.readText();
		if (isSuccess(text) && text.data !== null) await onCopy(text.data);
	}
}
```

## Where to go next

Copy files you found with [Files](/pkg/desktop/guides/macos/files), render an image to copy with
[PDF](/pkg/desktop/guides/macos/pdf), or bind Copy to a shortcut in
[Menus and shortcuts](/pkg/desktop/guides/menus-and-shortcuts).
