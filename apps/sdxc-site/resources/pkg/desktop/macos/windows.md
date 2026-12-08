---
title: Open and control windows
description: Open windows and tabs on your app's paths, then title, move, size, search, print and close each one through its handle.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 40
lastUpdated: 2026-12-07
outcomes:
    - "How to open a window or a tab on a path and get it back later from its id"
    - "How to move, size, title and mark a window as edited, and follow what happens to it"
    - "How to search, print and export a window's page as a PDF"
---

Every window of a Mac app built with `@sdxc/desktop` shows one of your router's paths, and the
`windows` module opens, arranges and closes them from your server code. This guide opens each
note of a notes app in its own window, keeps track of it, and exports it as a PDF.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Open a window on a path

`windows.open(path, options)` opens a window on a path that starts with `/`, brings the app
forward and answers an `AppWindow`. Open the note from the action behind its "Open in Window"
button, so the page that posted stays where it was:

```typescript {% title="app/http/controllers/note-window.ts" %}
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.noteWindow, async (ctx) => {
	let form = await ctx.request.formData();
	let id = String(form.get("note"));
	let opened = await windows.open(`/notes/${id}`, {
		width: 480,
		height: 640,
		title: `Note ${id}`,
	});
	if (isFailure(opened)) return new Response(opened.error.message, { status: 500 });
	return Response.redirect(new URL("/", ctx.request.url), 303);
});
```

`width` and `height` size the content in points and go together. `title` stays over the page's
`<title>` across navigations. `titleBar` (`"default"`, `"hiddenInset"` or `"hidden"`) and
`vibrancy` (`"sidebar"`, `"window"`, `"under-window"` or `"hud"`) replace the config's
`window.titleBar` and `window.vibrancy` for this window. `activate: false` opens it behind
whatever app is in front.

## Open a tab

`tab: true` opens the path as a tab beside the window the user is working in, and `tab: win`
beside that window:

```typescript {% title="app/services/note-windows.ts" %}
import * as windows from "@sdxc/desktop/macos/windows";

export async function openNoteTab(id: string, beside?: windows.AppWindow) {
	return windows.open(`/notes/${id}`, { tab: beside ?? true, activate: false });
}
```

`win.tabs()` answers the windows in a window's tab group in tab order, itself alone when it has
no tabs. `win.mergeAllWindows()` gathers every window into its tabs, as Window › Merge All
Windows does. Both fail with `unavailable` when the config sets `window.tabbing: "disallowed"`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	window: {
		width: 880,
		height: 640,
		tabbing: "preferred",
		newTab: "/",
		restore: true,
	},
});
```

## Find a window again

A handle holds only its `id`, an opaque string unique for the app's run, so a session or a form
field can carry it. `windows.get(id)` builds the handle back without asking macOS, and every call
on a closed window's handle fails with `not-found`:

```typescript {% title="app/services/note-windows.ts" %}
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure, success } from "@sdxc/result";

export async function focusOrOpen(path: string) {
	let all = await windows.list();
	if (isFailure(all)) return all;
	for (let win of all.data) {
		let info = await win.info();
		if (isFailure(info) || info.data.path !== path) continue;
		let focused = await win.focus();
		return isFailure(focused) ? focused : success(win);
	}
	return windows.open(path);
}
```

`windows.list()` answers every open window, the first one opened first. `windows.current()`
answers the window of the page that made the call; from the server it is the window the user is
working in, else the first one, or `null` with none open. `win.info()` reads its `title`, `path`,
and whether it is `focused`, `main`, `minimized`, `fullScreen`, `alwaysOnTop` or `edited`, plus
the `file` its proxy icon stands for.

## Navigate, reload and close

`win.navigate(path)` loads another path in the window and fails with `invalid` for a path without
a leading `/`. `win.reload()` reloads the page and `win.close()` closes the window, as its close
button does:

```typescript {% title="app/http/controllers/window.ts" %}
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.window, async (ctx) => {
	let form = await ctx.request.formData();
	let win = windows.get(String(form.get("window")));
	let intent = form.get("intent");
	let done = intent === "close" ? await win.close() : await win.reload();
	if (isFailure(done) && done.error.code === "not-found") {
		return new Response("That window is closed.", { status: 404 });
	}
	return Response.redirect(new URL("/windows", ctx.request.url), 303);
});
```

`win.focus()` brings the window forward, out of the Dock when minimized, and the app with it.

## Move, size and change state

`win.bounds()` answers the frame, title bar included, as a `Rect` in the same screen space
`screen.displays()` reports, so a display's `visibleFrame` passes straight to `setBounds()`.
`setBounds()` keeps each field you leave out and fails with `invalid` for an empty change or a
size that is not positive:

```typescript {% title="app/services/note-windows.ts" %}
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure } from "@sdxc/result";

export async function dockToLeft(win: windows.AppWindow) {
	let frame = await win.bounds();
	if (isFailure(frame)) return frame;
	return win.setBounds({ x: 0, width: Math.max(360, frame.data.width / 2) });
}
```

`win.center()` centers the window a little above the middle, as macOS places windows.
`setMinimized(true)` sends it to the Dock, and `false` brings it back leaving focus where it is.
`setFullScreen()` moves it in or out of full screen, and `setAlwaysOnTop(true)` keeps it above
other apps' windows, as a floating panel does. `setTitle(text)` titles it, and `setTitle(null)`
hands the title back to the page.

## Mark a document window

`win.setEdited(true)` puts the unsaved-changes dot in the close button and beside the window's name
in the Window menu. `win.setFile(path)` shows the file as the proxy icon beside the title, which the
user drags or Command-clicks; it fails with `invalid` for a file that does not exist, and `null`
removes it:

```typescript {% title="app/services/documents.ts" %}
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure } from "@sdxc/result";

export async function showDocument(
	win: windows.AppWindow,
	path: string,
	dirty: boolean,
) {
	let file = await win.setFile(path);
	if (isFailure(file)) return file;
	return win.setEdited(dirty);
}
```

## Follow a window

`win.on(state, listener, options)` calls the listener each time that window reaches `state`:
`focus`, `blur`, `close`, `minimize`, `restore`, `fullscreen`, or `resize` and `move` once the
window holds still. It answers a function that stops listening, and takes `once` and `signal`:

```typescript {% title="app/services/drafts.ts" %}
import * as windows from "@sdxc/desktop/macos/windows";

export function discardOnClose(
	win: windows.AppWindow,
	discard: () => void,
	signal: AbortSignal,
) {
	return win.on("close", discard, { once: true, signal });
}
```

## Search, print and export

`win.find(text, options)` selects the next match and scrolls it into view, answering whether there
was one; the same text again moves to the following match. `backwards`, `caseSensitive` and
`wraps` (on by default) shape the search. `win.print()` shows the print panel as a sheet and
answers `false` when the user cancelled. `win.printToPDF({ landscape })` answers the page as PDF
bytes on the system's default paper size:

```typescript {% title="app/http/controllers/export-pdf.ts" %}
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.exportPDF, async () => {
	let win = await windows.current();
	if (isFailure(win) || win.data === null)
		return new Response(null, { status: 404 });
	let pdf = await win.data.printToPDF({ landscape: false });
	if (isFailure(pdf)) return new Response(pdf.error.message, { status: 409 });
	return new Response(pdf.data, {
		headers: {
			"Content-Type": "application/pdf",
			"Content-Disposition": 'attachment; filename="note.pdf"',
		},
	});
});
```

`print` and `printToPDF` fail with `busy` while a sheet is open on the window, and `printToPDF`
fails with `failed` when WebKit produced no file.

## Failures

| Code          | What it means for you                                                                                                              |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `invalid`     | A path without a leading `/`, a `width` without a `height`, an empty or non-positive frame change, or a missing file for `setFile` |
| `not-found`   | The window closed, or the `tab` window given to `open` closed; drop the stored id                                                  |
| `unavailable` | Tabs or merging while the config sets `window.tabbing: "disallowed"`, or the code runs outside the app                             |
| `busy`        | A sheet is already open on the window; try `print` or `printToPDF` again once it closes                                            |
| `failed`      | WebKit produced no PDF                                                                                                             |

## Pattern: One window per note

Open a note's window once and focus it on every later request, keeping each window's id in a map
that forgets a window when it closes.

```typescript {% title="app/services/note-windows.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Result } from "@sdxc/result";

import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure, isSuccess, success } from "@sdxc/result";

const NOTE_WINDOWS = new Map<string, string>();

export async function showNote(
	id: string,
	title: string,
): Promise<Result<windows.AppWindow, NativeError>> {
	let known = NOTE_WINDOWS.get(id);
	if (known !== undefined) {
		let win = windows.get(known);
		let focused = await win.focus();
		if (isSuccess(focused)) return success(win);
		NOTE_WINDOWS.delete(id);
	}
	let opened = await windows.open(`/notes/${id}`, {
		title,
		width: 480,
		height: 640,
	});
	if (isFailure(opened)) return opened;
	NOTE_WINDOWS.set(id, opened.data.id);
	opened.data.on("close", () => NOTE_WINDOWS.delete(id), { once: true });
	return opened;
}
```

## Pattern: Tile two windows side by side

Read the display the windows sit on and split its visible frame between them.

```typescript {% title="app/services/tile.ts" %}
import * as screen from "@sdxc/desktop/macos/screen";
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure, success } from "@sdxc/result";

export async function tile(left: windows.AppWindow, right: windows.AppWindow) {
	let displays = await screen.displays();
	if (isFailure(displays)) return displays;
	let main = displays.data.find((display) => display.main) ?? displays.data[0];
	if (main === undefined) return success(undefined);
	let { x, y, width, height } = main.visibleFrame;
	let half = Math.floor(width / 2);
	let placed = await left.setBounds({ x, y, width: half, height });
	if (isFailure(placed)) return placed;
	return right.setBounds({ x: x + half, y, width: width - half, height });
}
```

## Where to go next

[Navigate between sections and sheets](/pkg/desktop/guides/macos/navigation),
[Windows and tabs](/pkg/desktop/guides/windows-and-tabs) and
[Menus and commands](/pkg/desktop/guides/macos/menu).
