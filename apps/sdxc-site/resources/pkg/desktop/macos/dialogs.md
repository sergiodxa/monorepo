---
title: Ask with open, save and alert panels
description: Show open and save panels, alerts and yes-or-no questions as sheets on the window the user is working in, and read the answer as a plain value.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Files and storage
    order: 2
order: 30
lastUpdated: 2026-12-07
outcomes:
    - "How to ask for files, folders and a save location, with a cancel as a plain value"
    - "How to show an alert with your own buttons and a checkbox, and read which one was pressed"
    - "How to close a panel from code when the request that opened it goes away"
---

The `dialogs` module shows the panels a Mac app asks with: open and save panels, alerts and
confirmations. Each one opens as a sheet on the window the user is working in and resolves once
they answer, and a cancelled panel succeeds with `null`. This guide builds the import, export and
delete flows of a notes app.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Ask for files

`dialogs.open()` answers the chosen path, or `null` when the user cancelled, so cancelling needs
no error branch. `types` takes extensions, with or without the dot, or uniform type identifiers
such as `public.image`:

```typescript {% title="app/http/controllers/import.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.import, async (ctx) => {
	let picked = await dialogs.open({
		message: "Choose a note to import",
		prompt: "Import",
		types: ["md", "txt"],
		directory: "~/Documents",
		signal: ctx.request.signal,
	});
	if (isFailure(picked)) return new Response(picked.error.message, { status: 500 });
	if (picked.data === null) return new Response(null, { status: 204 });
	let text = await files.file(picked.data).text();
	if (isFailure(text)) return new Response(text.error.message, { status: 422 });
	await ctx.notes.add(text.data);
	return Response.json({ imported: picked.data });
});
```

`multiple: true` answers every picked path as an array, and the return type follows it.
`select: "directories"` asks for folders and `select: "any"` for either, and `showHiddenFiles`
shows dot files:

```typescript {% title="app/services/vault.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import { isFailure } from "@sdxc/result";

export async function chooseVault(signal: AbortSignal): Promise<string | null> {
	let folder = await dialogs.open({
		select: "directories",
		prompt: "Use Folder",
		signal,
	});
	if (isFailure(folder)) return null;
	return folder.data;
}

export async function chooseImages(signal: AbortSignal): Promise<string[]> {
	let picked = await dialogs.open({
		types: ["public.image"],
		multiple: true,
		signal,
	});
	if (isFailure(picked) || picked.data === null) return [];
	return picked.data;
}
```

## Ask where to save

`dialogs.save()` answers the path the user chose, or `null`. macOS asks before replacing a file
that is already there, so the path it answers is safe to write:

```typescript {% title="app/http/controllers/export.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.export, async (ctx) => {
	let path = await dialogs.save({
		message: "Export your notes",
		suggestedName: "notes.md",
		types: ["md"],
		signal: ctx.request.signal,
	});
	if (isFailure(path)) return new Response(path.error.message, { status: 500 });
	if (path.data === null) return new Response(null, { status: 204 });
	let notes = await ctx.notes.list();
	let written = await files.write(
		path.data,
		notes.map((note) => `- ${note.body}`).join("\n"),
	);
	if (isFailure(written))
		return new Response(written.error.message, { status: 500 });
	return Response.json({ saved: path.data });
});
```

## Show an alert

`dialogs.alert()` takes any buttons and answers the label of the one pressed. The first button is
the default, pressed by Return, and `cancel` names the one Escape presses. A `checkbox` adds a
labelled checkbox, answered as `checked`:

```typescript {% title="app/services/sync.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import { isFailure } from "@sdxc/result";

export async function resolveConflict(signal: AbortSignal) {
	let answer = await dialogs.alert({
		message: "This note changed on another Mac.",
		detail: "Keep your version, take theirs, or keep both as separate notes.",
		style: "warning",
		buttons: ["Keep Mine", "Keep Theirs", "Keep Both"],
		checkbox: "Do the same for every conflict",
		signal,
	});
	if (isFailure(answer)) return { choice: "Keep Both", always: false };
	return { choice: answer.data.button, always: answer.data.checked };
}
```

`style` is `info`, `warning` or `critical`; `critical` shows the caution badge macOS keeps for
destructive or irreversible actions.

## Ask a yes-or-no question

`dialogs.confirm()` answers `true` for the confirm button and `false` for the cancel button.
`confirm` defaults to `"OK"` and `cancel` to `"Cancel"`; give them verbs that say what happens:

```typescript {% title="app/http/controllers/clear.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import { isSuccess } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.clear, async (ctx) => {
	let yes = await dialogs.confirm({
		message: "Delete every note?",
		detail: "You can't undo this action.",
		style: "critical",
		confirm: "Delete All",
		signal: ctx.request.signal,
	});
	if (isSuccess(yes) && yes.data) await ctx.notes.clear();
	return createRedirectResponse(routes.home.index.href(), 303);
});
```

## Close a dialog from code

Every dialog takes a `signal`. Aborting it dismisses the dialog, and the call fails with
`aborted`. Pass `ctx.request.signal`, so a request the page abandons, by navigating away or
closing the window, takes its panel with it. A signal that already aborted fails the call before
anything shows.

## Failures

| Code      | What it means for you                                                                                                                                                                         |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invalid` | An argument is wrong: an unknown `select` or type, an empty `message` or `buttons`, a `cancel` missing from `buttons`, an unknown `style`, or `confirm()` with matching labels. Fix the call. |
| `aborted` | The `signal` aborted and the dialog closed. Nobody is waiting for the answer.                                                                                                                 |
| `bridge`  | The call never reached macOS, such as code running outside the app.                                                                                                                           |

A cancel is never a failure: `open()` and `save()` answer `null`, `confirm()` answers `false`, and
`alert()` answers the `cancel` button's label.

## Pattern: Save or discard before closing

Ask before throwing away unsaved work, the way document apps do. Return saves, Escape keeps the
window open, and a third button discards.

```typescript {% title="app/services/drafts.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as files from "@sdxc/desktop/macos/files";
import { isFailure, isSuccess } from "@sdxc/result";

import type { Draft } from "~/app/models/drafts";

export async function closeDraft(
	draft: Draft,
	signal: AbortSignal,
): Promise<boolean> {
	if (!draft.dirty) return true;
	let answer = await dialogs.alert({
		message: `Do you want to save the changes you made to "${draft.title}"?`,
		detail: "Your changes will be lost if you don't save them.",
		buttons: ["Save", "Cancel", "Don't Save"],
		cancel: "Cancel",
		signal,
	});
	if (isFailure(answer) || answer.data.button === "Cancel") return false;
	if (answer.data.button === "Don't Save") return true;
	let path = draft.path;
	if (path === null) {
		let chosen = await dialogs.save({
			suggestedName: `${draft.title}.md`,
			types: ["md"],
			signal,
		});
		if (isFailure(chosen) || chosen.data === null) return false;
		path = chosen.data;
	}
	let written = await files.write(path, draft.body);
	return isSuccess(written);
}
```

## Pattern: Import a folder of notes

Ask for a folder once, then read every Markdown file inside it with `files.dir().glob()`.

```typescript {% title="app/http/controllers/import-folder.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as files from "@sdxc/desktop/macos/files";
import { isFailure, isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.importFolder, async (ctx) => {
	let signal = ctx.request.signal;
	let folder = await dialogs.open({
		select: "directories",
		prompt: "Import",
		signal,
	});
	if (isFailure(folder) || folder.data === null)
		return new Response(null, { status: 204 });
	let found = await files.dir(folder.data).glob("**/*.md");
	if (isFailure(found)) return new Response(found.error.message, { status: 422 });
	let count = 0;
	for await (let path of found.data) {
		if (signal.aborted) break;
		let text = await files.file(path).text();
		if (isSuccess(text)) {
			await ctx.notes.add(text.data);
			count += 1;
		}
	}
	return Response.json({ imported: count });
});
```

## Where to go next

Read and write what the panels answer with [Files](/pkg/desktop/guides/macos/files), preview a file with
[Quick Look](/pkg/desktop/guides/macos/quick-look), or see the whole flow in
[Open and save files](/pkg/desktop/guides/files).
