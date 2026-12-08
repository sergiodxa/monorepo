---
title: Open URLs and files in other apps
description: Open links and files in the apps macOS assigns or the one you pick, name those apps, reveal files in Finder, move them to the Trash and share through the share picker.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 16
lastUpdated: 2026-12-07
outcomes:
    - "How to open a link in the browser and a file in its default app or one you choose"
    - "How to label a button with the app that will open a file, and reveal files in Finder"
    - "How to move a file to the Trash and share content through the macOS share picker"
---

The `shell` module hands URLs and files to other apps: the ones macOS assigns, or one you pick by
bundle identifier. It also names those apps, reveals files in Finder, moves them to the Trash and
opens the share picker. Paths may start with `~`. This guide builds the actions on a note's page:
open its link, open its attachment, show it in Finder, trash it and share it.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Open a URL

`shell.openExternal(url, options)` opens a URL in the app registered for its scheme: the browser
for `https:`, Mail for `mailto:`, FaceTime for `facetime:`. It fails with `not-found` when no app
handles the scheme, and with `invalid` for a `file:` URL, so a link from page content never opens a
local file:

```typescript {% title="app/http/controllers/open-link.ts" %}
import * as shell from "@sdxc/desktop/macos/shell";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.openLink, async (ctx) => {
	let url = String((await ctx.request.formData()).get("url") ?? "");
	let opened = await shell.openExternal(url);
	if (isFailure(opened)) return new Response(opened.error.message, { status: 422 });
	return new Response(null, { status: 204 });
});
```

`app` takes a bundle identifier, such as `"com.apple.Safari"`, to open with that app instead, and
fails with `not-found` when it is not installed. `background: true` leaves the app behind yours.

## Open a file

`shell.openPath(path, options)` opens a file or folder in its default app, or the `app` you name.
A path that would run code (an app, executable, script, installer, Automator workflow or location
file) fails with `denied` unless you pass `allowApps: true`, so a path from page content never
launches anything:

```typescript {% title="app/http/controllers/open-attachment.ts" %}
import * as shell from "@sdxc/desktop/macos/shell";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.openAttachment, async (ctx) => {
	let attachment = await ctx.notes.attachment(ctx.params.id);
	if (attachment === null) return new Response("No attachment", { status: 404 });
	let opened = await shell.openPath(attachment.path);
	if (isFailure(opened)) return new Response(opened.error.message, { status: 422 });
	return new Response(null, { status: 204 });
});
```

## Name the app that opens something

`shell.appFor(target)` answers the app that opens a URL or a file, with its `name`, `identifier`
and `path`, or `null` when none does. A `URL` or a string with a scheme is a URL; any other string
is a path, which fails with `not-found` when nothing is there. Use it to label a button "Open in
Preview":

```typescript {% title="app/services/attachments.ts" %}
import * as shell from "@sdxc/desktop/macos/shell";
import { isSuccess } from "@sdxc/result";

export async function openLabel(path: string): Promise<string> {
	let app = await shell.appFor(path);
	if (isSuccess(app) && app.data !== null) return `Open in ${app.data.name}`;
	return "Open";
}
```

## Reveal in Finder and move to the Trash

`shell.showInFinder(paths)` opens Finder with one path, or several in the same folder, selected.
`shell.trash(path)` moves a file to the Trash and answers where it now is, so you can put it back:

```typescript {% title="app/http/controllers/trash-attachment.ts" %}
import * as shell from "@sdxc/desktop/macos/shell";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.trashAttachment, async (ctx) => {
	let attachment = await ctx.notes.attachment(ctx.params.id);
	if (attachment === null) return new Response("No attachment", { status: 404 });
	let trashed = await shell.trash(attachment.path);
	if (isFailure(trashed))
		return new Response(trashed.error.message, { status: 500 });
	await ctx.notes.setAttachment(ctx.params.id, { trashedAt: trashed.data });
	return Response.json({ undo: trashed.data });
});
```

## Share through the share picker

`shell.share(content, anchor)` shows the macOS share picker over the window whose request is being
handled, pointing at `anchor` (CSS pixels from the page's top-left corner) or the page's center.
`content` takes `text`, an absolute `url` and `paths` to existing files, at least one of them. It
answers the `service` the user picked, such as `"Messages"`, or `null` when they dismissed it:

```typescript {% title="app/http/controllers/share-note.ts" %}
import * as shell from "@sdxc/desktop/macos/shell";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.shareNote, async (ctx) => {
	let note = await ctx.notes.get(ctx.params.id);
	if (note === null) return new Response("No note", { status: 404 });
	let form = await ctx.request.formData();
	let shared = await shell.share(
		{ text: note.body },
		{ x: Number(form.get("x") ?? 0), y: Number(form.get("y") ?? 0) },
	);
	if (isFailure(shared)) return new Response(shared.error.message, { status: 422 });
	return Response.json({ service: shared.data.service });
});
```

## Failures

| Code          | Means for the caller                                                           |
| ------------- | ------------------------------------------------------------------------------ |
| `unavailable` | The code runs outside the app, such as in a test or a browser                  |
| `not-found`   | A missing file, no app for the URL's scheme, or an `app` that is not installed |
| `denied`      | `openPath()` would run code without `allowApps`, or macOS refused the access   |
| `invalid`     | A malformed URL or path, a `file:` URL, or empty share content                 |
| `no-window`   | `share()` with no window open to show the picker over                          |
| `failed`      | macOS could not complete the work                                              |

## Pattern: An "Open in" menu for a file

The page labels the default choice with the app macOS assigns and offers a few editors by bundle
identifier; the route opens the file with the one picked and reports an editor that is missing.

```typescript {% title="app/http/controllers/open-with.ts" %}
import * as shell from "@sdxc/desktop/macos/shell";
import { isFailure, isSuccess } from "@sdxc/result";
import { createController } from "remix/router";

import routes from "~/routes/web";

const EDITORS = [
	{ name: "TextEdit", identifier: "com.apple.TextEdit" },
	{ name: "Visual Studio Code", identifier: "com.microsoft.VSCode" },
];

export default createController(routes.openWith, {
	actions: {
		async index(ctx) {
			let note = await ctx.notes.get(ctx.params.id);
			if (note === null) return new Response("No note", { status: 404 });
			let assigned = await shell.appFor(note.path);
			let label =
				isSuccess(assigned) && assigned.data !== null
					? assigned.data.name
					: "Default app";
			return Response.json({ default: label, editors: EDITORS });
		},
		async action(ctx) {
			let note = await ctx.notes.get(ctx.params.id);
			if (note === null) return new Response("No note", { status: 404 });
			let app = String((await ctx.request.formData()).get("app") ?? "");
			let opened = await shell.openPath(note.path, app === "" ? {} : { app });
			if (isFailure(opened) && opened.error.code === "not-found") {
				return new Response("That editor is not installed", { status: 404 });
			}
			if (isFailure(opened))
				return new Response(opened.error.message, { status: 422 });
			return new Response(null, { status: 204 });
		},
	},
});
```

## Pattern: Trash with undo

The route trashes the file and keeps where it went, and the undo route moves it back with the files
module, so a slip costs nothing.

```typescript {% title="app/services/trash.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Result } from "@sdxc/result";

import * as files from "@sdxc/desktop/macos/files";
import * as shell from "@sdxc/desktop/macos/shell";
import { isFailure, success } from "@sdxc/result";

const TRASHED = new Map<string, { original: string; inTrash: string }>();

export async function trashNote(
	id: string,
	path: string,
): Promise<Result<void, NativeError>> {
	let trashed = await shell.trash(path);
	if (isFailure(trashed)) return trashed;
	TRASHED.set(id, { original: path, inTrash: trashed.data });
	return success(undefined);
}

export async function undoTrash(id: string): Promise<Result<void, NativeError>> {
	let entry = TRASHED.get(id);
	if (entry === undefined) return success(undefined);
	let restored = await files.rename(entry.inTrash, entry.original);
	if (isFailure(restored)) return restored;
	TRASHED.delete(id);
	return success(undefined);
}
```

## Where to go next

Run tools instead of opening apps with [Run command-line tools](/pkg/desktop/guides/macos/process), keep
the files you open in Open Recent with [Control the app itself](/pkg/desktop/guides/macos/app), and read
and write files with the [files guide](/pkg/desktop/guides/files).
