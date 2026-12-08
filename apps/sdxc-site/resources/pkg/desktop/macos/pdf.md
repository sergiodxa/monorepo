---
title: Read, render and combine PDFs
description: Open a PDF with PDFKit to read its pages, outline and text, search it, draw a page as a PNG, show it in an iframe, and extract or merge pages into new files.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Files and storage
    order: 2
order: 33
lastUpdated: 2026-12-07
outcomes:
    - "How to open a PDF, password-protected ones included, and read its metadata, outline and text"
    - "How to search a PDF, draw thumbnails and show the document in a page"
    - "How to extract pages into a new file and merge several PDFs into one"
---

The `pdf` module reads PDFs through PDFKit, the framework Preview uses. `pdf.open()` answers a
document that reads the outline, text and search matches, draws pages as PNGs, extracts pages and
answers a data URL for an iframe, and `pdf.merge()` joins documents. Pages count from 1. This guide
adds PDF attachments to a notes app: a thumbnail, a search, and a combined export.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Open a document

`pdf.open(path)` reads the file and answers a `PDFDocument` with its `pages` (each with `number`,
`label`, `width` and `height` in points), `title`, `author`, `subject`, `creator`, `producer`,
`keywords`, `created` and `modified` dates, and whether it is `encrypted`. Missing metadata is
`null`:

```typescript {% title="app/http/controllers/attachment-info.ts" %}
import * as pdf from "@sdxc/desktop/macos/pdf";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.attachmentInfo, async (ctx) => {
	let doc = await pdf.open(`~/Documents/Attachments/${ctx.params.name}`);
	if (isFailure(doc)) {
		let status = doc.error.code === "not-found" ? 404 : 422;
		return new Response(doc.error.message, { status });
	}
	return Response.json({
		title: doc.data.title ?? ctx.params.name,
		author: doc.data.author,
		pages: doc.data.pages.length,
		modified: doc.data.modified?.toISOString() ?? null,
	});
});
```

A protected PDF fails with `locked`. Ask for the password and open it again with
`{ password }`; the document keeps the password for every later call, out of reach of code that
holds the document. The document holds no native state, so it needs no closing: each method reads
the file again.

## Read the outline and text

`outline()` answers the table of contents as nested entries, each with a `title`, a `page` (or
`null` for one that points nowhere) and its `children`. `text()` answers each page's text, or only
the `pages` you list:

```typescript {% title="app/services/attachments.ts" %}
import type { PDFDocument } from "@sdxc/desktop/macos/pdf";

import { isFailure } from "@sdxc/result";

export async function summary(doc: PDFDocument, signal: AbortSignal) {
	let [outline, firstPage] = await Promise.all([
		doc.outline(),
		doc.text({ pages: [1], signal }),
	]);
	return {
		chapters: isFailure(outline) ? [] : outline.data.map((entry) => entry.title),
		opening: isFailure(firstPage)
			? ""
			: (firstPage.data[0]?.text ?? "").slice(0, 280),
	};
}
```

A scanned page without a text layer answers `""`; read it with `vision.detectText()` on a
rendered page instead. `text()` takes a `signal` that stops the work between pages, so pass the
request's for a long document.

## Search

`search(query)` answers where the query appears, in page order, each match with its `page`, the
matched `text` in the document's own case, and a `context` of up to 40 characters on each side.
It stops at `limit` matches (100 by default) and matches case-insensitively unless you pass
`caseSensitive: true`:

```typescript {% title="app/http/controllers/attachment-search.ts" %}
import * as pdf from "@sdxc/desktop/macos/pdf";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.attachmentSearch, async (ctx) => {
	let query = new URL(ctx.request.url).searchParams.get("q") ?? "";
	if (query === "") return Response.json([]);
	let doc = await pdf.open(`~/Documents/Attachments/${ctx.params.name}`);
	if (isFailure(doc)) return new Response(doc.error.message, { status: 404 });
	let matches = await doc.data.search(query, {
		limit: 20,
		signal: ctx.request.signal,
	});
	if (isFailure(matches))
		return new Response(matches.error.message, { status: 500 });
	return Response.json(matches.data);
});
```

## Draw a page

`render(page)` draws a page on white and answers PNG bytes. `width` sets the size in points, the
height following the page's shape, and `scale` the pixels per point, from 1 to 4 (2 by default,
sharp on a Retina display):

```typescript {% title="app/http/controllers/attachment-thumbnail.ts" %}
import * as pdf from "@sdxc/desktop/macos/pdf";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.attachmentThumbnail, async (ctx) => {
	let doc = await pdf.open(`~/Documents/Attachments/${ctx.params.name}`);
	if (isFailure(doc)) return new Response(null, { status: 404 });
	let png = await doc.data.render(1, { width: 240 });
	if (isFailure(png)) return new Response(null, { status: 500 });
	return new Response(png.data, {
		headers: { "Content-Type": "image/png", "Cache-Control": "max-age=3600" },
	});
});
```

## Show the document in a page

`dataURL()` answers the file as a `data:application/pdf;base64,…` URL, which WebKit shows with its
own PDF viewer in an `<iframe>` or `<embed>`. An encrypted file keeps its encryption, so WebKit
asks for the password:

```tsx {% title="app/http/controllers/attachment.tsx" %}
import * as pdf from "@sdxc/desktop/macos/pdf";
import { isFailure } from "@sdxc/result";
import { renderToString } from "remix/component/server";
import { createHtmlResponse } from "remix/response/html";
import { createAction } from "remix/router";

import { Document } from "~/resources/views/document";
import routes from "~/routes/web";

export default createAction(routes.attachment, async (ctx) => {
	let doc = await pdf.open(`~/Documents/Attachments/${ctx.params.name}`);
	if (isFailure(doc)) return new Response(null, { status: 404 });
	let url = await doc.data.dataURL();
	if (isFailure(url)) return new Response(null, { status: 500 });
	let html = await renderToString(
		<Document title={doc.data.title ?? ctx.params.name}>
			<iframe src={url.data} title={doc.data.title ?? ctx.params.name} />
		</Document>,
	);
	return createHtmlResponse(html);
});
```

## Extract and merge pages

`extract(pages, out)` writes the listed pages, in the order given, into a new PDF at `out`,
replacing any file there, and answers it opened. `pdf.merge(sources, out)` writes every page of
each source in order; a source is a path, or an opened document when it needs a password. Both
take a `signal`:

```typescript {% title="app/services/attachments.ts" %}
import * as pdf from "@sdxc/desktop/macos/pdf";
import { isFailure, success } from "@sdxc/result";

export async function splitChapters(path: string, out: string, signal: AbortSignal) {
	let doc = await pdf.open(path);
	if (isFailure(doc)) return doc;
	let outline = await doc.data.outline();
	if (isFailure(outline)) return outline;
	let starts = outline.data.flatMap((entry) =>
		entry.page === null ? [] : [entry.page],
	);
	let written: string[] = [];
	for (let [index, start] of starts.entries()) {
		let end = (starts[index + 1] ?? doc.data.pages.length + 1) - 1;
		let pages = Array.from(
			{ length: end - start + 1 },
			(_, offset) => start + offset,
		);
		let chapter = await doc.data.extract(
			pages,
			`${out}/chapter-${index + 1}.pdf`,
			{ signal },
		);
		if (isFailure(chapter)) return chapter;
		written.push(chapter.data.path);
	}
	return success(written);
}
```

## Failures

The pdf calls fail with a `PDFError`, whose `code` is one of these. A document reads its file again
on every call, so any method can answer `not-found`, `invalid` or `locked` when the file changed
since `open()`.

| Code           | What it means for you                                                                    |
| -------------- | ---------------------------------------------------------------------------------------- |
| `not-found`    | No file is at the path.                                                                  |
| `invalid`      | The file is not a PDF, or an argument is wrong. Fix the call or tell the user.           |
| `locked`       | The PDF needs a password, or the one given is wrong. Ask for it and open the file again. |
| `out-of-range` | A page number below 1 or past the last page.                                             |
| `aborted`      | The call's `signal` aborted, and the work stopped between pages.                         |
| `failed`       | Drawing or writing the PDF failed, such as a full disk.                                  |
| `unavailable`  | The call ran outside the app.                                                            |
| `bridge`       | The call never reached macOS, or its answer was unreadable.                              |

## Pattern: Unlock a protected PDF with a password form

Open the file, and when it answers `locked`, show a password field that posts back to the same
route.

```tsx {% title="app/http/controllers/statement.tsx" %}
import * as pdf from "@sdxc/desktop/macos/pdf";
import { isFailure } from "@sdxc/result";
import { renderToString } from "remix/component/server";
import { createHtmlResponse } from "remix/response/html";
import { createController } from "remix/router";

import { Document } from "~/resources/views/document";
import routes from "~/routes/web";

const STATEMENT = "~/Documents/Statements/2026-11.pdf";

async function page(password?: string) {
	let doc = await pdf.open(STATEMENT, { password });
	if (isFailure(doc) && doc.error.code === "locked") {
		let html = await renderToString(
			<Document title="Statement">
				<form method="post">
					<label>
						Password <input type="password" name="password" autofocus />
					</label>
					{password === undefined ? null : (
						<p role="alert">That password didn't work.</p>
					)}
					<button type="submit">Open</button>
				</form>
			</Document>,
		);
		return createHtmlResponse(html, { status: 401 });
	}
	if (isFailure(doc)) return new Response(doc.error.message, { status: 404 });
	let text = await doc.data.text();
	let pages = isFailure(text) ? [] : text.data;
	let html = await renderToString(
		<Document title={doc.data.title ?? "Statement"}>
			{pages.map((entry) => (
				<section aria-label={`Page ${entry.page}`}>
					<pre>{entry.text}</pre>
				</section>
			))}
		</Document>,
	);
	return createHtmlResponse(html);
}

export default createController(routes.statement, {
	actions: {
		index: () => page(),
		async action(ctx) {
			let form = await ctx.request.formData();
			return page(String(form.get("password") ?? ""));
		},
	},
});
```

## Pattern: Export notes and their attachments as one PDF

Print the current window to PDF, then merge it with every attached PDF into the file the user
chose.

```typescript {% title="app/services/export-pdf.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as files from "@sdxc/desktop/macos/files";
import * as pdf from "@sdxc/desktop/macos/pdf";
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure } from "@sdxc/result";

export async function exportWithAttachments(
	attachments: string[],
	signal: AbortSignal,
) {
	let out = await dialogs.save({
		suggestedName: "Notes.pdf",
		types: ["pdf"],
		signal,
	});
	if (isFailure(out) || out.data === null) return null;
	let win = await windows.current();
	if (isFailure(win) || win.data === null) return null;
	let printed = await win.data.printToPDF();
	if (isFailure(printed)) return null;
	let cover = `${out.data}.cover.pdf`;
	let written = await files.write(cover, printed.data);
	if (isFailure(written)) return null;
	let merged = await pdf.merge([cover, ...attachments], out.data, { signal });
	await files.file(cover).delete();
	if (isFailure(merged)) return null;
	return { path: merged.data.path, pages: merged.data.pages.length };
}
```

## Where to go next

Preview a PDF in the system panel with [Quick Look](/pkg/desktop/guides/macos/quick-look), pick and save
files with [Dialogs](/pkg/desktop/guides/macos/dialogs), or read and write them with
[Files](/pkg/desktop/guides/macos/files).
