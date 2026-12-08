---
title: Preview files with Quick Look
description: Open the Quick Look panel on one file or a list of them, so the user sees images, PDFs, text, audio and video without leaving your app.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Files and storage
    order: 2
order: 32
lastUpdated: 2026-12-07
outcomes:
    - "How to preview one file, or page through a list of them, from a route"
    - "How to open the panel on a chosen file of the list and close it from code"
    - "How to handle a missing file or a wrong index as a value"
---

The `quickLook` module opens the panel Finder shows when you press the space bar: images, PDFs,
text, audio and video, previewed over your window, with the arrow keys paging between files. It
has two calls, `preview()` and `close()`. This guide adds a Preview button to the attachments of a
note.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Preview a file

`quickLook.preview(path)` opens the panel on one file; `~` expands to the home folder. Call it from
the route a button posts to, then send the user back where they were:

```typescript {% title="app/http/controllers/preview.ts" %}
import * as quickLook from "@sdxc/desktop/macos/quick-look";
import { isFailure } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.preview, async (ctx) => {
	let form = await ctx.request.formData();
	let path = String(form.get("path") ?? "");
	let shown = await quickLook.preview(path);
	if (isFailure(shown) && shown.error.code === "not-found") {
		return new Response("That file is gone.", { status: 404 });
	}
	return createRedirectResponse(routes.home.index.href(), 303);
});
```

## Page through several files

Pass a list and the arrow keys move between its files. `index` picks the one the panel opens on,
counting from 0:

```typescript {% title="app/services/attachments.ts" %}
import * as quickLook from "@sdxc/desktop/macos/quick-look";

export async function previewAttachments(paths: string[], selected: string) {
	let index = Math.max(paths.indexOf(selected), 0);
	return quickLook.preview(paths, { index });
}
```

## Close the panel

`quickLook.close()` closes the panel when it is open and succeeds when it is not, so call it
freely, such as when the user deletes the file being shown:

```typescript {% title="app/services/attachments.ts" %}
import * as quickLook from "@sdxc/desktop/macos/quick-look";
import * as shell from "@sdxc/desktop/macos/shell";

export async function trashAttachment(path: string) {
	await quickLook.close();
	return shell.trash(path);
}
```

## Failures

| Code        | What it means for you                                                               |
| ----------- | ----------------------------------------------------------------------------------- |
| `invalid`   | The list is empty, or `index` is not a whole number inside it. Fix the call.        |
| `not-found` | A file in the list is missing. Refresh what the page shows, since the file is gone. |
| `bridge`    | The call never reached macOS, such as code running outside the app.                 |

## Pattern: Preview the selected file in a gallery

A gallery posts the file the user clicked; preview every image in the folder so the arrow keys
page through the rest.

```typescript {% title="app/http/controllers/gallery-preview.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import * as quickLook from "@sdxc/desktop/macos/quick-look";
import { isFailure } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const GALLERY = "~/Pictures/Notes";

export default createAction(routes.galleryPreview, async (ctx) => {
	let form = await ctx.request.formData();
	let selected = String(form.get("path") ?? "");
	let images = await files.dir(GALLERY).glob("*.{png,jpg,jpeg,heic}");
	if (isFailure(images)) return new Response(images.error.message, { status: 404 });
	let paths = (await Array.fromAsync(images.data)).sort();
	let index = paths.indexOf(selected);
	if (index === -1) return new Response("Not in the gallery.", { status: 404 });
	let shown = await quickLook.preview(paths, { index });
	if (isFailure(shown)) return new Response(shown.error.message, { status: 500 });
	return createRedirectResponse(routes.gallery.index.href(), 303);
});
```

## Where to go next

Find the files to preview with [Files](/pkg/desktop/guides/macos/files), ask for one with
[Dialogs](/pkg/desktop/guides/macos/dialogs), or render a page of a PDF yourself with
[PDF](/pkg/desktop/guides/macos/pdf).
