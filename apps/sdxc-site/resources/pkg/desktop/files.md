---
title: Open and save files
description: Ask for files with open and save panels, read and write them, take files dropped on a window or the Dock, and keep recent documents, Quick Look previews and the share picker one call away.
section:
    title: Desktop apps
    order: 4.8
order: 7
lastUpdated: 2026-12-07
outcomes:
    - "How to pick, read and write files from a route, with cancelling as a plain value"
    - "How to accept files dropped on an element or the Dock icon, and opened from Finder"
    - "How to fill Open Recent, preview with Quick Look and share through the share picker"
---

A desktop app works with the user's files: it imports what they pick or drop, exports where they
choose, and remembers what they opened. The `dialogs`, `files`, `shell` and `quickLook` modules
cover each step, and dropped or opened files arrive as events with their real paths.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Pick and read files

`dialogs.open()` shows an open panel as a sheet on the active window and answers the chosen path,
every path with `multiple: true`, or `null` when the user cancelled. `files.file(path).text()`
reads each one off the main thread:

```typescript {% title="app/services/transfer.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";

export async function pickNotes(): Promise<string[]> {
	let picked = await dialogs.open({ types: ["md", "txt"], multiple: true });
	if (isFailure(picked) || picked.data === null) return [];
	let notes: string[] = [];
	for (let path of picked.data) {
		let text = await files.file(path).text();
		if (!isFailure(text)) notes.push(...text.data.split("\n").filter(Boolean));
	}
	return notes;
}
```

`dialogs.save({ suggestedName, types })` answers where to write, and `files.write(path, text)`
writes there, atomically by default so a reader never sees half a file, creating missing folders.
`files.file(path)` reads a file back as `text()`, `json()` or `bytes()` (a `Uint8Array`), and paths
may start with `~`. The handle's `exists()`, `stat()` and `delete()`, `files.dir(path)` with its
`create()`, `delete()`, `list()` and `glob()`, and `files.cp` and `files.rename` cover the rest,
failing with `not-found` or `denied` as a value. Every panel takes a `signal`, such as the
request's, which closes it when the request goes away.

A route serves a file as it reads it, `new Response(file.stream(), { headers: { "Content-Type":
file.type } })`, and `file.writer({ append: true })` adds to the end of one, such as a log.

`dialogs.confirm()` asks a yes-or-no question and answers `true` for the confirm button, and
`dialogs.alert()` takes any buttons and answers the label pressed as `button`:

```typescript {% title="app/services/transfer.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import { isSuccess } from "@sdxc/result";

export async function confirmReplace(): Promise<boolean> {
	let answer = await dialogs.confirm({
		message: "Replace all notes?",
		detail: "The imported file takes the place of every note.",
		style: "warning",
		confirm: "Replace",
	});
	return isSuccess(answer) && answer.data;
}
```

## Accept dropped files

Mark an element with `data-mac-drop` and files dropped on it from Finder reach the server as a
`drop` event with their paths, the window's string id, the attribute's value, the nearest
`data-mac-context` and the drop point. The element carries `data-mac-drop-over` while
files hover it, for styling:

```tsx {% title="resources/views/notes.tsx" %}
<ul data-mac-drop="notes" class="notes">
	{notes.map((note) => (
		<li>{note.body}</li>
	))}
</ul>
```

```css {% title="resources/app.css" %}
.notes[data-mac-drop-over] {
	outline: 2px dashed AccentColor;
}
```

```typescript {% title="app/initializers/desktop.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as files from "@sdxc/desktop/macos/files";
import { isSuccess } from "@sdxc/result";

import { addNote } from "~/app/models/notes";

export function listenToDesktop(): () => void {
	let stops = [
		on("drop", async ({ paths, target }) => {
			if (target !== "notes") return;
			for (let path of paths) {
				let text = await files.file(path).text();
				if (isSuccess(text)) await addNote(text.data);
			}
		}),
		on("open-file", async ({ path }) => {
			let text = await files.file(path).text();
			if (isSuccess(text)) await addNote(text.data);
		}),
	];
	return () => {
		for (let stop of stops) stop();
	};
}
```

Elements without the attribute keep WebKit's own drop, such as a file input.

## Watch a folder

`files.dir(path).watch({ recursive, signal })` answers an async iterable of changes, each with its
`type` (`create`, `modify`, `delete` or `rename`), absolute `path` and `kind`, until the signal
aborts or the loop breaks:

```typescript {% title="app/services/inbox.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import { isFailure } from "@sdxc/result";

import { addNote } from "~/app/models/notes";

export async function watchInbox(signal: AbortSignal): Promise<void> {
	let watched = await files
		.dir("~/Documents/Inbox")
		.watch({ recursive: true, signal });
	if (isFailure(watched)) return;
	for await (let change of watched.data) {
		if (change.type !== "create" || change.kind !== "file") continue;
		let text = await files.file(change.path).text();
		if (!isFailure(text)) await addNote(text.data);
	}
}
```

A folder that covers too much of the Mac, such as `/`, a volume or the home folder, fails with
`invalid`; watch the folder the app needs. `files.file(path).watch({ signal })` follows one file.

## Open files from Finder and the Dock

`fileTypes` registers the documents the app opens. A file opened from Finder, dropped on the Dock
icon or chosen in Open Recent arrives as one `open-file` event each, handled above:

```typescript {% title="config/app.ts" %}
fileTypes: [{ name: "Notes text", extensions: ["md", "txt"], role: "viewer" }],
```

The Dock icon accepts only the declared types. `role` is `editor` for an app that saves the type
back, `viewer` for one that only reads it.

## Remember recent documents

`app.recentDocuments.add(path)` adds a file to the app's recent documents. The `recent` menu role
shows them as Open Recent, which the Dock menu lists too, and choosing one sends `open-file`:

```typescript {% title="config/app.ts" %}
menus: [menu("Notes", (item) => [item.role("recent", "Open Recent Export")])],
```

`app.recentDocuments.list()` answers the paths, newest first, and `app.recentDocuments.clear()`
empties them.

## Preview, reveal and share

Hand a file to macOS once the app has it:

```typescript {% title="app/services/transfer.ts" %}
import * as quickLook from "@sdxc/desktop/macos/quick-look";
import * as shell from "@sdxc/desktop/macos/shell";

export async function showExport(path: string): Promise<void> {
	await quickLook.preview(path);
}

export async function shareExport(path: string, x: number, y: number) {
	return shell.share({ paths: [path], text: "My notes" }, { x, y });
}
```

`quickLook.preview(path)` opens the space-bar preview panel; given a list of paths, the arrow keys
page between files. `shell.share()` shows the share picker pointing at the given point of the page and answers
`{ service }`, the service the user picked, such as `"Messages"`, or `null`. `shell.showInFinder(path)` (or an
array of paths) reveals files, `openPath` opens one in its default app, `trash` moves it to the
Trash and answers where it went, and `openExternal(url)` opens a web or mail link in its app,
refusing `file:` URLs so page content opens only what the app chose. `openPath` refuses apps and
scripts unless given `{ allowApps: true }`, both take `{ app }` with a bundle identifier to open in
a chosen app, and `shell.appFor(path)` answers the app that opens a file, `{ name, identifier,
path }` or `null`, for an "Open in…" button.

A download a page starts lands in `~/Downloads` and ends with a `download` event carrying its
path.

> [!NOTE]
> In the App Sandbox, as every App Store build runs, the app reaches only the files the user picked
> or dropped, and only for that run. Store the bytes `files.bookmark(path)` answers and reopen the file next launch
> with `files.resolveBookmark(bookmark)`, which answers its current path even after it moved.

## Test a file import

```typescript {% title="app/services/transfer.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { pickNotes } from "~/app/services/transfer";

test("imports one note per line of each picked file", async () => {
	let native = stubNative({
		"dialogs.open": { value: ["~/notes.md"] },
		"files.readText": { value: "Milk\nEggs\n" },
	});

	expect(await pickNotes()).toEqual(["Milk", "Eggs"]);
	native.restore();
});

test("a cancelled panel imports nothing", async () => {
	let native = stubNative({ "dialogs.open": { value: null } });

	expect(await pickNotes()).toEqual([]);
	native.restore();
});
```

## Where to go next

- [Notifications and the Dock badge](/pkg/desktop/guides/notifications-and-dock) — tell the user
  an import finished.
- [System integration](/pkg/desktop/guides/system-integration) — take text from the Services menu
  and open the app from links.
- [Ship your app](/pkg/desktop/guides/ship-your-app) — the App Sandbox's file access in an App
  Store build.
