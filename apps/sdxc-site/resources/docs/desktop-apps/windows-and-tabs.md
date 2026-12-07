---
title: Windows and tabs
description: Open more windows and tabs on app paths, give a window native sections and sheets, give them a hidden title bar with drag regions and vibrancy, restore them after a quit, and find, print and export what they show.
section:
    title: Desktop apps
    order: 4.8
order: 5
lastUpdated: 2026-12-06
outcomes:
    - "How to open, list and arrange windows and tabs through the handle each one answers"
    - "How to hide the title bar and mark the parts of a page that move the window"
    - "How to give a window sidebar or toolbar sections, path rules and sheets that answer a value"
    - "How to restore windows after a quit, and find, print or export a page as PDF"
---

Every window shows a path of your router, so a note in its own window is a route like any other.
The `windows` module opens, tabs, arranges and closes them, and the config's `window` decides
their first size, their look and whether they come back after a quit.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Open a window

`windows.open(path)` opens a window on an app path, brings the app forward and answers an
`AppWindow`, a handle whose methods act on that window. `activate: false` opens it without bringing
the app forward:

```typescript {% title="app/services/note-windows.ts" %}
import * as windows from "@sdxc/desktop/macos/windows";

export function openNote(id: number, options: { tab?: boolean } = {}) {
	return windows.open(`/notes/${id}`, {
		width: 480,
		height: 640,
		tab: options.tab ?? false,
	});
}
```

`windows.current()` answers the window of the page that made the call; from the server it is the
window the user is working in. `list()` answers every open window, and `win.info()` reads one's
title, path and state. `focus`, `close`, `center`, `navigate`, `reload`, `setTitle`,
`setMinimized`, `setFullScreen` and `setAlwaysOnTop` do what their names say, and `bounds()` and
`setBounds()` read and change the frame in the same top-left screen space as the `screen` module.

A handle's `id` is an opaque string, so a route or a session can carry it, and `windows.get(id)`
turns it back into a handle. Once the window closes, every call on its handle fails with
`not-found`:

```typescript {% title="app/services/note-windows.ts" %}
export function followNoteWindow(id: string, onClose: () => void) {
	let win = windows.get(id);
	return win.on("close", onClose, { once: true });
}
```

`win.on(state, listener)` follows that window's `window` events: `focus`, `blur`, `close`,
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

`windows.open(path, { tab: true })` opens a tab beside the calling window, and `{ tab: win }`
beside that window. `win.mergeAllWindows()` gathers every window into its tabs, and `win.tabs()`
answers the windows in its tab group in order. Both fail with `unavailable` when `tabbing` is
`disallowed`. macOS adds the tab items to the Window menu on its own; the
roles above place them in another menu too.

## Shape the title bar

`titleBar: "hiddenInset"` runs the page under a transparent title bar with the traffic lights kept,
and `"hidden"` also drops the title text. `vibrancy` puts a translucent material behind the page
(`sidebar`, `window`, `under-window` or `hud`), seen wherever the page's own background is
transparent. Both apply to every window from `window` in the config, and `windows.open` takes
either per window.

With the title bar hidden, the page says what moves the window. Mark an element with
`data-mac-drag`, or give it the inherited CSS property `--mac-app-region: drag`:

```tsx {% title="resources/views/toolbar.tsx" %}
<header data-mac-drag>
	<h1>Notes</h1>
	<button type="submit" form="new-note">
		New Note
	</button>
	<span data-mac-no-drag>{count} notes</span>
</header>
```

Links, buttons, fields and anything marked `data-mac-no-drag` stay clickable inside a drag
region, and a double-click on one zooms or minimizes the window as the user's system setting says.

> [!NOTE]
> WebKit on macOS drops `-webkit-app-region` while parsing CSS, so a stylesheet marks a region with
> `--mac-app-region: drag` and `no-drag` instead.

## Give a window sections and sheets

`window.navigation` turns a window into native sections: a source list (`style: "sidebar"`) or
toolbar tabs (`style: "tabs"`), each tab its own page with its own Back and Forward history. A tab
loads the first time it is shown, and a background tab idle for `unloadAfter` frees its page and
reloads it with its history when it comes back. Path rules decide where a link or form opens:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Mail",
	identifier: "com.example.mail",
	window: {
		navigation: {
			style: "sidebar",
			unloadAfter: "10 minutes",
			tabs: {
				inbox: { label: "Inbox", symbol: "tray", href: "/inbox" },
				archive: { label: "Archive", symbol: "archivebox", href: "/archive" },
			},
			paths: [
				{ match: "/archive/*", open: "tab:archive" },
				{ match: "/compose", open: "sheet", width: 560, height: 420 },
			],
		},
	},
});
```

A rule's `open` is `push` (the default), `replace`, `sheet`, `settings`, `window` or
`tab:<key>`, and `data-mac-open` on a link or form overrides it for that element. The
`navigation` module drives the same from code; during a request, a call acts on the view that
sent it, so an action can close the sheet that posted to it:

```typescript {% title="app/http/controllers/compose.ts" %}
import { dismiss } from "@sdxc/desktop/macos/navigation";

await dismiss({ sent: true });
```

The page that opened the sheet with `navigation.sheet("/compose")` receives `{ sent: true }`, or
fails with `cancelled` when the person presses Esc. `select()`, `visit()`, `back()`, `setBadge()`
and `on("visit", …)` cover the rest.

## Restore windows after a quit

`window.restore: true` reopens the windows and tabs that were open at quit, each on the page it
showed, and with `window.navigation` each section comes back with its Back and Forward history.
Every window shares the app's cookies, so a restored window is signed in as the others are.
The main window's frame and full-screen state come back in every app.

For a window holding a document, `win.setEdited(true)` puts the unsaved-changes dot in its close
button, and `win.setFile(path)` shows the file as the proxy icon beside the title, which the user
drags or Command-clicks.

## Find, print and export a page

The `find`, `findNext` and `findPrevious` roles add the standard find bar to a menu. To search from
code, `win.find(text)` selects the next match and scrolls to it, answering whether there was one;
calling again with the same text moves to the following match.

`win.print()` shows the print panel as a sheet and answers whether the page printed.
`win.printToPDF()` answers the page's PDF bytes, which `files.write` saves as base64:

```typescript {% title="app/services/export.ts" %}
import * as dialogs from "@sdxc/desktop/macos/dialogs";
import * as files from "@sdxc/desktop/macos/files";
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure } from "@sdxc/result";

export async function exportPDF(win: windows.AppWindow): Promise<string | null> {
	let pdf = await win.printToPDF({ landscape: false });
	if (isFailure(pdf)) return null;
	let path = await dialogs.saveFile({
		defaultName: "Notes.pdf",
		extensions: ["pdf"],
	});
	if (isFailure(path) || path.data === null) return null;
	let binary = "";
	for (let byte of pdf.data) binary += String.fromCharCode(byte);
	let written = await files.write(path.data, btoa(binary));
	return isFailure(written) ? null : path.data;
}
```

Both fail with `busy` while a sheet is already open on the window.

## Test window code

```typescript {% title="app/services/note-windows.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import { openNote } from "~/app/services/note-windows";

test("opens a note as a tab", async () => {
	let native = stubNative({ "windows.open": { value: "w3" } });

	let opened = await openNote(7, { tab: true });

	expect(isSuccess(opened) && opened.data.id).toBe("w3");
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
