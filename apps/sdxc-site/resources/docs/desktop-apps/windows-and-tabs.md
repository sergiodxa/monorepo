---
title: Windows and tabs
description: Open more windows and tabs on app paths, give them a hidden title bar with drag regions and vibrancy, restore them after a quit, and find, print and export what they show.
section:
    title: Desktop apps
    order: 4.8
order: 5
lastUpdated: 2026-12-06
outcomes:
    - "How to open, list and arrange windows and tabs by the id each one gets"
    - "How to hide the title bar and mark the parts of a page that move the window"
    - "How to restore windows after a quit, and find, print or export a page as PDF"
---

Every window shows a path of your router, so a note in its own window is a route like any other.
The `windows` module opens, tabs, arranges and closes them, and the config's `window` decides
their first size, their look and whether they come back after a quit.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Open a window

`windows.open(path)` opens a window on an app path, brings the app forward and answers the new
window's id. Ids count up from 1 and are never reused while the app runs, so a stale id fails with
`not-found` instead of reaching another window:

```typescript {% title="app/services/note-windows.ts" %}
import { windows } from "@sdxc/desktop/native";

export function openNote(id: number, options: { tab?: boolean } = {}) {
	return windows.open(`/notes/${id}`, {
		width: 480,
		height: 640,
		tab: options.tab ?? false,
	});
}
```

`windows.current()` answers the window of the page that made the call; from the server it is the
window the user is working in. `list()` answers every window with its id, title, path and whether
it is focused. With an id, `focus`, `close`, `minimize`, `restore`, `center`,
`toggleFullScreen`, `setSize`, `setBounds`, `setTitle` and `setAlwaysOnTop` do what their names
say, and `bounds(id)` reads the frame in the same top-left screen space as the `screen` module.

Each change arrives as a `window` event with the id and a `state`: `focus`, `blur`, `close`,
`minimize`, `restore`, `fullscreen`, and `resize` or `move` once the window holds still.

## Tab windows together

Every window shares one tab group. `window.tabbing` picks when they open as tabs: `preferred`
always, `disallowed` never, and `automatic`, the default, as the user's "Prefer tabs" setting
says. The tab bar's "+" opens `window.newTab`, a path or a command id:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.example.notes",
	window: {
		width: 880,
		height: 640,
		minWidth: 480,
		minHeight: 360,
		tabbing: "preferred",
		newTab: "new-note",
		restore: true,
	},
	commands: { "new-note": { label: "New Note", shortcut: "cmd+n", href: "/" } },
	menus: [
		menu("Notes", (item) => [
			item.command("new-note"),
			item.submenu("Tabs", (tabs) => [
				tabs.role("selectNextTab"),
				tabs.role("selectPreviousTab"),
				tabs.role("moveTabToNewWindow"),
				tabs.role("mergeAllWindows"),
			]),
		]),
	],
}));
```

`windows.open(path, { tab: true })` opens a tab beside the calling window, and `{ tab: id }`
beside window `id`. `windows.mergeAll()` gathers every window into tabs, and `windows.tabs(id)`
answers a tab group's ids in order. macOS adds the tab items to the Window menu on its own; the
roles above place them in another menu too.

## Shape the title bar

`titleBar: "hiddenInset"` runs the page under a transparent title bar with the traffic lights kept,
and `"hidden"` also drops the title text. `vibrancy` puts a translucent material behind the page
(`sidebar`, `window`, `under-window` or `hud`), seen wherever the page's own background is
transparent. Both apply to every window from `window` in the config, and `windows.open` takes
either per window.

With the title bar hidden, the page says what moves the window. Mark an element with
`data-desktop-drag`, or give it the inherited CSS property `--desktop-app-region: drag`:

```tsx {% title="resources/views/toolbar.tsx" %}
<header data-desktop-drag>
	<h1>Notes</h1>
	<button type="submit" form="new-note">
		New Note
	</button>
	<span data-desktop-no-drag>{count} notes</span>
</header>
```

Links, buttons, fields and anything marked `data-desktop-no-drag` stay clickable inside a drag
region, and a double-click on one zooms or minimizes the window as the user's system setting says.

> [!NOTE]
> WebKit on macOS drops `-webkit-app-region` while parsing CSS, so a stylesheet marks a region with
> `--desktop-app-region: drag` and `no-drag` instead.

## Restore windows after a quit

`window.restore: true` reopens the windows and tabs that were open at quit, each on the page it
showed. The main window's frame and full-screen state come back in every app.

For a window holding a document, `windows.setDocumentEdited(id, true)` puts the unsaved-changes dot
in its close button, and `windows.setRepresentedFile(id, path)` shows the file as the proxy icon
beside the title, which the user drags or Command-clicks.

## Find, print and export a page

The `find`, `findNext` and `findPrevious` roles add the standard find bar to a menu. To search from
code, `windows.find(id, text)` selects the next match and scrolls to it, answering
`{ matchFound }`; calling again with the same text moves to the following match.

`windows.print(id)` shows the print panel as a sheet and answers whether the page printed.
`printToPDF(id)` answers the page as a PDF in base64, which `files.write` saves:

```typescript {% title="app/services/export.ts" %}
import { dialogs, files, windows } from "@sdxc/desktop/native";
import { isFailure } from "@sdxc/result";

export async function exportPDF(id: number): Promise<string | null> {
	let pdf = await windows.printToPDF(id, { landscape: false });
	if (isFailure(pdf)) return null;
	let path = await dialogs.saveFile({
		defaultName: "Notes.pdf",
		extensions: ["pdf"],
	});
	if (isFailure(path) || path.data === null) return null;
	let written = await files.write(path.data, pdf.data);
	return isFailure(written) ? null : path.data;
}
```

Both fail with `busy` while a sheet is already open on the window.

## Test window code

```typescript {% title="app/services/note-windows.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { openNote } from "~/app/services/note-windows";

test("opens a note as a tab", async () => {
	let native = stubNative({ "windows.open": { value: 3 } });

	await openNote(7, { tab: true });

	expect(native.calls[0]).toEqual({
		module: "windows",
		method: "open",
		args: { path: "/notes/7", width: 480, height: 640, tab: true },
	});
	native.restore();
});
```

## Where to go next

- [Open and save files](/docs/desktop-apps/files) — panels, drops on a window, recent documents
  and Quick Look.
- [Live updates](/docs/desktop-apps/live-updates) — keep every window's page current as data
  changes.
- [Menus, commands and shortcuts](/docs/desktop-apps/menus-and-shortcuts) — the commands a tab
  bar's "+" and the Window menu run.
