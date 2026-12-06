---
title: Menus, commands and shortcuts
description: Declare commands once and run them from the menu bar, the Dock, a menu bar item, a right-click menu and a system-wide shortcut, then enable, check and retitle them at run time.
section:
    title: Desktop apps
    order: 4.8
order: 3
lastUpdated: 2026-12-06
outcomes:
    - "How to declare a command and place it in menus, the Dock menu and the menu bar item"
    - "How to show a native right-click menu on an element and know which record it was opened on"
    - "When to use a global shortcut, and how to register one at run time"
---

A Mac app's actions live in its menus, with their shortcuts beside them. With `@sdxc/desktop` you
declare each action once as a command, place it wherever it belongs, and handle it in one
listener, whether it came from the menu bar, the Dock, a right-click or a shortcut pressed in
another app.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare commands

A command has a label and, optionally, a shortcut. One with `href` opens that path in the window;
any other reaches the server as a `command` event:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.example.notes",
	commands: {
		"new-note": { label: "New Note", shortcut: "cmd+n", href: "/" },
		"copy-latest": { label: "Copy Latest Note", shortcut: "cmd+shift+c" },
		"new-window": { label: "New Window", shortcut: "cmd+shift+n" },
		"copy-note": { label: "Copy Note" },
	},
	menus: [
		menu("Notes", (item) => [
			item.command("new-note"),
			item.command("copy-latest"),
			item.command("new-window"),
			item.separator(),
			item.link("About Notes", "/about"),
			item.submenu("Find", (find) => [
				find.role("find"),
				find.role("findNext"),
			]),
		]),
	],
	dockMenu: (item) => [item.command("new-note"), item.command("new-window")],
	statusItem: {
		symbol: "note.text",
		items: (item) => [
			item.command("new-note"),
			item.separator(),
			item.role("quit"),
		],
	},
}));
```

A shortcut names its modifiers, then the key: `"cmd+shift+s"`, `"cmd+,"`, `"ctrl+option+space"`,
`"cmd+backspace"`, `"cmd+up"` or `"f5"`. Taking `cmd+n` for a command moves the File menu's New
Window aside.

Every list of entries is a callback handed the builders: `command(id)`, `link(label, href,
shortcut?)`, `role(role, label?)` for an item macOS runs itself (`quit`, `undo`, `copy`,
`toggleFullScreen`, `find`, `recent`…), `separator()` and `submenu(label, items)`. `dockMenu`
fills the Dock icon's menu, and `statusItem` puts an icon in the menu bar with an SF Symbol, a
`title`, or both. Set `menuBarOnly: true` to run the app with no Dock icon and no app menu, as a
menu bar utility.

## Handle commands

Every command without `href` arrives through `on("command", …)` with its id and where it came
from: `menu`, `shortcut`, `dock`, `statusItem`, `context-menu`, `global-shortcut` or `tab-bar`:

```typescript {% title="app/initializers/desktop.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import * as windows from "@sdxc/desktop/macos/windows";

import { latestNote } from "~/app/models/notes";

export function listenToDesktop(): () => void {
	return on("command", async ({ command }) => {
		if (command === "new-window") await windows.open("/");
		if (command === "copy-latest") await clipboard.writeText(await latestNote());
	});
}
```

## Change menus at run time

The `menu` module changes a command everywhere it shows, menu bar, Dock menu and menu bar item
alike, with its shortcut following:

```typescript {% title="app/services/menus.ts" %}
import * as menu from "@sdxc/desktop/macos/menu";

export async function syncMenus(count: number): Promise<void> {
	await menu.setCommandEnabled("copy-latest", count > 0);
	await menu.setStatusTitle(count === 0 ? null : String(count));
}
```

`setCommandChecked(command, checked)` shows a checkmark, `setCommandLabel(command, label)`
retitles it until the app quits, and `setStatusSymbol` and `setStatusVisible` change the menu bar
item. An undeclared command fails with `not-found`.

## Add a right-click menu

Declare the menu by name, then mark the element it belongs to. A right-click inside an element with
`data-desktop-context-menu` shows that menu instead of WebKit's, and the command arrives with the
nearest `data-desktop-context` value, so the server knows which note was clicked:

```typescript {% title="config/app.ts" %}
contextMenus: {
	note: (item) => [item.command("copy-note"), item.command("new-window")],
},
```

```tsx {% title="resources/views/notes.tsx" %}
<li data-desktop-context-menu="note" data-desktop-context={String(note.id)}>
	{note.body}
</li>
```

```typescript {% title="app/initializers/desktop.ts" %}
on("command", async ({ command, context }) => {
	if (command !== "copy-note" || context === undefined) return;
	let note = await findNote(Number(context));
	if (note !== undefined) await clipboard.writeText(note.body);
});
```

An island opens a menu from code with `menu.popup(name, { x, y })`, or with a list of entries in
place of a name. It resolves with `{ command }` once the menu closes, `command` being `null` when
the menu was dismissed, and the chosen command is the caller's to run.

## Run a command from any app

`global: true` keeps a command's shortcut working while another app is in front. With `href`, the
press opens that path and brings the app forward; without, it reaches the server with `source:
"global-shortcut"`:

```typescript {% title="config/app.ts" %}
commands: {
	"quick-note": { label: "Quick Note", shortcut: "ctrl+option+cmd+n", global: true, href: "/" },
},
```

To let the user pick the combination, register it at run time instead. `register` fails with
`taken` when another app holds the combination and `invalid` when it does not parse:

```typescript {% title="app/services/shortcuts.ts" %}
import * as shortcuts from "@sdxc/desktop/macos/shortcuts";
import { isFailure } from "@sdxc/result";

export async function useQuickNoteShortcut(shortcut: string): Promise<string | null> {
	let registered = await shortcuts.register(shortcut, "quick-note");
	return isFailure(registered) ? registered.error.code : null;
}
```

`shortcuts.unregister(shortcut)` frees one, and `unregisterAll()` frees every global shortcut the
app holds.

> [!NOTE]
> A global shortcut fires in every app, so pick a combination with three modifiers, or let the user
> choose it; macOS gives a combination to whichever app registers it first.

## Test a command

`sendEvent` delivers a command as a menu would, so the listener's calls are what the test reads:

```typescript {% title="app/initializers/desktop.test.ts" %}
import { sendEvent, stubNative } from "@sdxc/desktop/test";
import { expect, test, vi } from "vitest";

import { listenToDesktop } from "~/app/initializers/desktop";

test("the Dock's New Window opens a window", async () => {
	let native = stubNative({ "windows.open": { value: "w2" } });
	let stop = listenToDesktop();

	sendEvent("command", { command: "new-window", source: "dock" });

	await vi.waitFor(() =>
		expect(native.calls.map((call) => call.method)).toEqual(["open"]),
	);
	stop();
	native.restore();
});
```

## Where to go next

- [Add a Settings window](/docs/desktop-apps/settings-window) — declare settings and react when
  they change.
- [Windows and tabs](/docs/desktop-apps/windows-and-tabs) — open more windows, tab them and shape
  their title bars.
- [Call macOS from your app](/docs/desktop-apps/talk-to-macos) — the event list and the test
  helpers in full.
