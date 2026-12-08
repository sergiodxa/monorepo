---
title: The Dock tile
description: Show a count on your app's Dock icon, bounce it for attention, draw progress over it, swap its icon and change its right-click menu.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 44
lastUpdated: 2026-12-07
outcomes:
    - "How to show and clear a badge, and draw a progress bar over the Dock icon"
    - "How to bounce the icon for attention and stop the bounce when the work is cancelled"
    - "How to replace the Dock icon and its menu at run time, and hand them back to the bundle"
---

The Dock tile is the one place a Mac app stays visible while it sits in the background. The `dock`
module changes it in place: a badge, a bounce, a progress bar, a replacement icon and the tile's
menu, and `null` hands each piece back to what the bundle and config declare. This guide keeps a
notes app's unread count on its icon and shows an import's progress.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Show a badge

`dock.setBadge(label)` shows a count or short text on the icon until the app quits. A number shows
rounded, and `0` or less clears the badge, as do `null` and `""`:

```typescript {% title="app/services/dock.ts" %}
import * as dock from "@sdxc/desktop/macos/dock";

export async function showUnread(unread: number) {
	return dock.setBadge(unread);
}
```

A number that is not finite fails with `invalid` before anything reaches macOS.

## Ask for attention

`dock.bounce()` bounces the icon once while the app is in the background; an active app gets no
bounce. `critical: true` bounces until the app becomes active, and aborting `signal` stops a bounce
still running:

```typescript {% title="app/http/controllers/import-done.ts" %}
import * as dock from "@sdxc/desktop/macos/dock";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.importDone, async (ctx) => {
	await dock.bounce({ critical: true, signal: ctx.request.signal });
	return new Response(null, { status: 204 });
});
```

## Draw progress over the icon

`dock.setProgress(fraction)` fills a bar to a fraction clamped to 0 through 1, `"indeterminate"`
moves it back and forth for work of unknown length, and `null` removes it:

```typescript {% title="app/services/import.ts" %}
import * as dock from "@sdxc/desktop/macos/dock";

export async function importAll(
	paths: string[],
	read: (path: string) => Promise<void>,
) {
	await dock.setProgress("indeterminate");
	for (let [index, path] of paths.entries()) {
		await read(path);
		await dock.setProgress((index + 1) / paths.length);
	}
	return dock.setProgress(null);
}
```

A fraction that is not finite fails with `invalid`.

## Replace the icon

`dock.setIcon(image)` replaces the icon in the Dock and the app switcher until the app quits. It
takes bytes in any format macOS reads (`ArrayBuffer`, a typed array, a `Blob` or a `Response`) or a
file from `files.file()`, and `null` restores the bundle's icon:

```typescript {% title="app/services/dock.ts" %}
import * as dock from "@sdxc/desktop/macos/dock";
import * as files from "@sdxc/desktop/macos/files";

export async function showUnreadIcon(unread: boolean) {
	if (!unread) return dock.setIcon(null);
	return dock.setIcon(files.file("~/Library/Application Support/Notes/unread.png"));
}
```

`setIcon` fails with `invalid` for data macOS cannot read as an image or a body already read, and
`not-found` for a file that does not exist.

## Change the Dock menu

`dock.setMenu(items)` replaces the menu a right-click on the icon shows, until the app quits. Items
are the config's menu entries: a `command`, a `link`, a `role`, a `separator` or a `submenu`. `null`
restores the config's `dockMenu`, and `[]` shows only the items macOS adds:

```typescript {% title="app/services/dock.ts" %}
import * as dock from "@sdxc/desktop/macos/dock";

export async function showRecent(recent: { id: string; title: string }[]) {
	return dock.setMenu([
		{ type: "command", command: "newNote" },
		{ type: "separator" },
		...recent.map((note) => ({
			type: "link" as const,
			label: note.title,
			href: `/notes/${note.id}`,
		})),
	]);
}
```

A command the config does not declare fails with `not-found`, and the menu stays as it was.

## Failures

| Code          | What it means for you                                                                  |
| ------------- | -------------------------------------------------------------------------------------- |
| `invalid`     | A badge count or progress fraction that is not finite, or image data macOS cannot read |
| `not-found`   | The icon file is missing, or a menu item names an undeclared command                   |
| `unavailable` | The code runs outside the app                                                          |

## Pattern: An import that reports on the Dock

Show progress while the import runs, the count of new notes when it ends, and bounce once if the
person is in another app. Cancelling the request stops the bounce and clears the bar.

```typescript {% title="app/http/controllers/import.ts" %}
import * as dock from "@sdxc/desktop/macos/dock";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.import, async (ctx) => {
	let form = await ctx.request.formData();
	let lines = String(form.get("text")).split("\n").filter(Boolean);
	let signal = ctx.request.signal;
	for (let [index, line] of lines.entries()) {
		if (signal.aborted) break;
		await ctx.notes.create(line);
		await dock.setProgress((index + 1) / lines.length);
	}
	await dock.setProgress(null);
	let badged = await dock.setBadge(await ctx.notes.countUnread());
	if (isFailure(badged)) return new Response(badged.error.message, { status: 500 });
	await dock.bounce({ signal });
	return Response.redirect(new URL("/", ctx.request.url), 303);
});
```

## Where to go next

[Notifications](/pkg/desktop/guides/macos/notifications), [Menus and commands](/pkg/desktop/guides/macos/menu) and
[Notifications and the Dock badge](/pkg/desktop/guides/notifications-and-dock).
