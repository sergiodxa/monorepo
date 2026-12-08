---
title: Menus, commands and shortcuts
description: Declare commands once and run them from the menu bar, the Dock, a menu bar item and a right-click menu, enable, check and retitle them at run time, and add hotkeys that work in any app.
section:
    title: Desktop apps
    order: 4.8
order: 3
lastUpdated: 2026-12-07
outcomes:
    - "How to declare a command and place it in menus, the Dock menu and the menu bar item"
    - "How to show a native right-click menu on an element and know which record it was opened on"
    - "How to add a hotkey that works in any app, and let the person change it"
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
		"copy-latest": { label: "Copy Latest Note", shortcut: "shift+cmd+c" },
		"new-window": { label: "New Window", shortcut: "shift+cmd+n" },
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

A shortcut names its modifiers in the order macOS shows them, ⌃⌥⇧⌘, then the key: `"shift+cmd+s"`,
`"cmd+,"`, `"ctrl+option+space"`, `"cmd+backspace"`, `"cmd+up"` or `"f5"`. Any other order, or a
key macOS has no name for, fails to typecheck. Taking `cmd+n` for a command moves the File menu's New
Window aside.

Every list of entries is a callback handed the builders: `command(id)`, `link(label, href,
shortcut?)`, `role(role, label?)` for an item macOS runs itself (`quit`, `undo`, `copy`,
`toggleFullScreen`, `find`, `recent`…), `separator()` and `submenu(label, items)`. `dockMenu`
fills the Dock icon's menu, and `statusItem` puts an icon in the menu bar with an SF Symbol, a
`title`, or both. Set `menuBarOnly: true` to run the app with no Dock icon and no app menu, as a
menu bar utility.

## Translate native labels

Give the config your app's messages and write each label as a key. `localize()` takes the
source language first; `t()` is typed by its keys, and a message may read the app's name as
`{$app}`:

```typescript {% title="config/labels.ts" %}
import { localize } from "@sdxc/desktop/config";

import en from "../resources/locales/en";
import es from "../resources/locales/es";

export default localize("en", { en, es });
```

```typescript {% title="config/app.ts" %}
import labels from "./labels";

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.example.notes",
	localization: labels,
	commands: {
		"new-note": { label: labels.t("commands.new-note"), shortcut: "cmd+n" },
	},
	menus: [menu(labels.t("menus.notes"), (item) => [item.command("new-note")])],
	permissions: { camera: labels.t("permissions.camera") },
}));
```

Every label in the config takes a key the same way: menus, Settings, widgets, the Services entry,
Shortcuts actions and their phrases, file types and permission prompts. The build writes each
language into the bundle and macOS shows the system language's copy, the standard menus included.
A label written as text, a key one language lacks, or a message that needs a value besides
`$app` fails the build. To catch it in a test first, run the config through `localizeConfig()`
from `@sdxc/desktop/test`.

## Handle commands

Every command without `href` arrives through `on("command", …)` with its id and where it came
from: `menu`, `shortcut`, `dock`, `status-item`, `context-menu`, `tab-bar` or `settings`:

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
	await menu.update({ name: "copy-latest" }, { enabled: count > 0 });
	await menu.updateStatusItem({ title: count === 0 ? null : String(count) });
}
```

`update(command, changes)` also takes `checked` to show a checkmark, `label` to retitle it until
the app quits (`null` restores the declared one) and `shortcut` to rebind it, and
`updateStatusItem` changes the menu bar item's `title`, `symbol` and `visible`. An undeclared
command fails with `not-found`. [Menus and commands](/pkg/desktop/guides/macos/menu) covers typed command
catalogs and a runner with a handler per command.

## Add a right-click menu

Declare the menu by name, then mark the element it belongs to. A right-click inside an element with
`data-mac-context-menu` shows that menu instead of WebKit's, and the command arrives with the
nearest `data-mac-context` value, as JSON text, so the server knows which note was clicked:

```typescript {% title="config/app.ts" %}
contextMenus: {
	note: (item) => [item.command("copy-note"), item.command("new-window")],
},
```

```tsx {% title="resources/views/notes.tsx" %}
<li data-mac-context-menu="note" data-mac-context={JSON.stringify(note.id)}>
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

To open a menu from code, a runner from `menu.createCommands()` calls `runner.popup({ name, x, y,
context })` and runs the chosen command once the menu closes; [Menus and
commands](/pkg/desktop/guides/macos/menu#open-a-menu-from-code) shows it.

## Run an action from any app

A menu shortcut works only while the app is in front. A hotkey works in every app: declare the
catalog with the combination each one starts with, or none to leave it for the person to pick:

```typescript {% title="config/hotkeys.ts" %}
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";

export default hotkeys.define({
	quickNote: { shortcut: "ctrl+option+cmd+n" },
	pasteLatest: {},
});
```

Give each hotkey a handler, and listen. `listen` binds every mapped hotkey, to the combination you
pass in `bindings` or else its catalog `shortcut`, and unbinds them all when the signal aborts:

```typescript {% title="app/initializers/hotkeys.ts" %}
import * as app from "@sdxc/desktop/macos/app";
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import * as windows from "@sdxc/desktop/macos/windows";

import hotkeyset from "~/config/hotkeys";

let quickNote = hotkeys.createHotkey(hotkeyset.quickNote, async () => {
	await windows.open("/");
	await app.focus();
});

export const hotkeyRunner = hotkeys
	.createHotkeys(hotkeyset)
	.map(hotkeyset.quickNote, quickNote);

export async function listenToHotkeys(signal: AbortSignal): Promise<void> {
	await hotkeyRunner.listen({ signal });
}
```

A handler takes `middleware`, and the runner middleware for every hotkey, the same way intents
do. To let the person pick the combination, read what they typed with `parse` and `bind` it:

```typescript {% title="app/services/hotkeys.ts" %}
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import { isFailure } from "@sdxc/result";

import hotkeyset from "~/config/hotkeys";

export async function changeQuickNote(text: string): Promise<string | null> {
	let shortcut = hotkeys.parse(text);
	if (isFailure(shortcut)) return shortcut.error.code;
	let bound = await hotkeys.bind(hotkeyset.quickNote, shortcut.data);
	return isFailure(bound) ? bound.error.code : null;
}
```

`parse` reads any modifier order and the usual aliases, such as `"Cmd+Alt+N"`, and fails with
`invalid` for a key it does not know. `bind` fails with `taken` when another app, or another of
your hotkeys, holds the combination, and keeps the old one bound. `unbind(hotkeyset.quickNote)`
frees it, and `binding(hotkeyset.quickNote)` answers what it holds now, so pass that back in
`bindings` at the next launch.

> [!NOTE]
> A hotkey fires in every app, so pick a combination with three modifiers, or let the person
> choose it; macOS gives a combination to whichever app binds it first.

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

- [Add a Settings window](/pkg/desktop/guides/settings-window) — declare settings and react when
  they change.
- [Windows and tabs](/pkg/desktop/guides/windows-and-tabs) — open more windows, tab them and shape
  their title bars.
- [Call macOS from your app](/pkg/desktop/guides/talk-to-macos) — the event list and the test
  helpers in full.
