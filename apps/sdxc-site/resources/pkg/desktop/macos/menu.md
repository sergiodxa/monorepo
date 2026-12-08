---
title: Menus and commands
description: Declare your app's commands once, answer every run from the menu bar, Dock, menu bar item, shortcuts and right-click menus through one runner, and change items at run time.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 42
lastUpdated: 2026-12-07
outcomes:
    - "How to declare a command catalog, place it in menus and answer each command with a typed handler"
    - "How to pass a record to a command from a right-click menu or a popup, validated by a schema"
    - "How to enable, check, retitle and rebind commands and update the menu bar item at run time"
---

A Mac app's actions live in its menus. The `menu` module declares each action once as a command,
binds one handler to it, and answers every run, wherever it came from, through a runner with
middleware. This guide builds the commands of a notes app: New Note, Delete Note from a right-click
menu, and a Pin Note item whose checkmark follows the note.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the commands

`menu.define()` names every command after its key and keeps its literal shortcut. A command has a
`label`, an optional `shortcut`, an `href` to open a path in place of running a handler, and a
`context` schema for the value a run carries:

```typescript {% title="config/commands.ts" %}
import * as menu from "@sdxc/desktop/macos/menu";
import * as s from "remix/data-schema";

export default menu.define({
	newNote: { label: "New Note", shortcut: "cmd+n" },
	deleteNote: {
		label: "Delete Note",
		shortcut: "cmd+backspace",
		context: s.string(),
	},
	pinNote: { label: "Pin Note", shortcut: "shift+cmd+p", context: s.string() },
	openHelp: { label: "Notes Help", href: "/help" },
});
```

A shortcut names its modifiers in the order macOS shows them, ⌃⌥⇧⌘, then the key, so
`"cmd+shift+n"` fails to type-check. The same catalog is the config's `commands`, and menus place
its keys; the build leaves the `context` schemas out of the bundle:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

import commandset from "./commands";

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.example.notes",
	commands: commandset,
	menus: [
		menu("Note", (item) => [
			item.command("newNote"),
			item.command("pinNote"),
			item.separator(),
			item.command("deleteNote"),
		]),
		menu("Help", (item) => [item.command("openHelp")]),
	],
	contextMenus: {
		note: (item) => [
			item.command("pinNote"),
			item.separator(),
			item.command("deleteNote"),
		],
	},
	dockMenu: (item) => [item.command("newNote")],
	statusItem: {
		symbol: "note.text",
		items: (item) => [item.command("newNote"), item.role("quit")],
	},
}));
```

## Bind a handler to a command

`menu.createCommand(definition, handler)` binds one handler to one command. The handler receives
the run's `context`, typed from the command's schema, its `source` (`menu`, `dock`, `status-item`,
`shortcut`, `context-menu`, `tab-bar`, `settings` or `invoke`) and a `signal`. Returning a failed
`Result` fails the run:

```typescript {% title="app/commands/delete-note.ts" %}
import * as menu from "@sdxc/desktop/macos/menu";
import { failure, success } from "@sdxc/result";

import { deleteNote } from "~/app/models/notes";
import commandset from "~/config/commands";

export default menu.createCommand(commandset.deleteNote, async ({ context }) => {
	let deleted = await deleteNote(context);
	return deleted ? success(undefined) : failure(new Error(`No note ${context}.`));
});
```

## Answer every run

`menu.createCommands(catalog, options)` creates the runner, and `map()` binds each handler; mapping
a command twice is a type error. `listen({ signal })` answers every `command` event until the signal
aborts:

```typescript {% title="app/initializers/commands.ts" %}
import * as menu from "@sdxc/desktop/macos/menu";
import * as windows from "@sdxc/desktop/macos/windows";

import deleteNote from "~/app/commands/delete-note";
import pinNote from "~/app/commands/pin-note";
import commandset from "~/config/commands";
import hotkeyset from "~/config/hotkeys";

let newNote = menu.createCommand(commandset.newNote, async () => {
	await windows.open("/notes/new");
});

export const commandRunner = menu
	.createCommands(commandset, { hotkeys: hotkeyset })
	.map(commandset.newNote, newNote)
	.map(commandset.deleteNote, deleteNote)
	.map(commandset.pinNote, pinNote);
```

```typescript {% title="app/initializers/desktop.ts" %}
import { commandRunner } from "~/app/initializers/commands";

export async function listenToCommands(signal: AbortSignal) {
	return commandRunner.listen({ signal });
}
```

Passing the app's `hotkeys` catalog makes a combination that both a command and a hotkey declare a
type error. A run of a command with no mapped handler fails, and other `on("command")` listeners
still see every run.

## Share values through middleware

Middleware runs around every handler: it publishes values with `context.set`, wraps `next()`, or
ends the run early with its own outcome. Declare what it publishes as its type parameter, and
augment `CommandTypes` once with the runner's context so every handler reads those values typed:

```typescript {% title="app/commands/middleware.ts" %}
import type { CommandMiddleware } from "@sdxc/desktop/macos/menu";

import { createContextKey } from "remix/router";

import type { Notes } from "~/app/models/notes";

import { openNotes } from "~/app/models/notes";

export const NOTES = createContextKey<Notes>();

export function notes(): CommandMiddleware<{ key: typeof NOTES; value: Notes }> {
	return async (context, next) => {
		context.set(NOTES, await openNotes());
		return next();
	};
}
```

```typescript {% title="app/initializers/commands.ts" %}
import type { CommandRunnerContext } from "@sdxc/desktop/macos/menu";

import * as menu from "@sdxc/desktop/macos/menu";

import { notes } from "~/app/commands/middleware";
import commandset from "~/config/commands";

export const commandRunner = menu.createCommands(commandset, {
	middleware: [notes()],
});

declare module "@sdxc/desktop/macos/menu" {
	interface CommandTypes {
		context: CommandRunnerContext<typeof commandRunner>;
	}
}
```

A handler then reads `get(NOTES)`. `createCommand(definition, { middleware, handler })` adds
middleware that runs for that command only, after the runner's.

## Carry a record from a right-click

Mark an element with `data-mac-context-menu` and the record it stands for. A right-click shows the
named menu, and the chosen command's run carries the nearest `data-mac-context` value, read as JSON
and checked by the command's schema:

```tsx {% title="resources/views/note-row.tsx" %}
<li data-mac-context-menu="note" data-mac-context={JSON.stringify(note.id)}>
	{note.title}
</li>
```

A value that is not JSON, or that the schema rejects, fails the run with `invalid` before the
handler starts.

## Open a menu from code

`runner.popup({ name, x, y, context })` opens a context menu the config declares, or a list of
`items`, at a point in the window's page, and runs the chosen command with `context` once it
closes. It answers `{ command }`, `null` when the menu was dismissed or a link or role was chosen:

```typescript {% title="app/http/controllers/note-menu.ts" %}
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { commandRunner } from "~/app/initializers/commands";
import routes from "~/routes/web";

export default createAction(routes.noteMenu, async (ctx) => {
	let form = await ctx.request.formData();
	let chosen = await commandRunner.popup({
		name: "note",
		context: String(form.get("note")),
		x: Number(form.get("x")),
		y: Number(form.get("y")),
	});
	if (isFailure(chosen))
		return Response.json({ error: chosen.error.message }, { status: 400 });
	return Response.json(chosen.data);
});
```

`x` and `y` are CSS pixels from the page's top-left corner, as `MouseEvent.clientX` and `clientY`
measure them. `window` names another window by id. `popup` fails with `not-found` for an undeclared
menu or window.

## Run a command from code

`runner.invoke(definition, { context, signal })` runs a handler as a menu would, with `source:
"invoke"`. `context` is required when the command declares a schema:

```typescript {% title="app/http/controllers/delete-button.ts" %}
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { commandRunner } from "~/app/initializers/commands";
import commandset from "~/config/commands";
import routes from "~/routes/web";

export default createAction(routes.deleteButton, async (ctx) => {
	let form = await ctx.request.formData();
	let ran = await commandRunner.invoke(commandset.deleteNote, {
		context: String(form.get("note")),
		signal: ctx.request.signal,
	});
	if (isFailure(ran)) return new Response(ran.error.message, { status: 404 });
	return Response.redirect(new URL("/", ctx.request.url), 303);
});
```

## Change items at run time

`menu.update(definition, changes)` changes every item for a command in every menu at once, until the
app quits: `enabled: false` greys it out and turns off its shortcut, `checked` shows a checkmark,
`label` retitles it (`null` restores the declared label), and `shortcut` rebinds it (`null` removes
it):

```typescript {% title="app/services/menus.ts" %}
import * as menu from "@sdxc/desktop/macos/menu";

import commandset from "~/config/commands";

export async function syncPin(pinned: boolean) {
	return menu.update(commandset.pinNote, {
		checked: pinned,
		label: pinned ? "Unpin Note" : null,
	});
}
```

`menu.updateStatusItem({ title, symbol, visible })` changes the menu bar item; `null` removes the
title or the symbol. `listen({ bindings })` gives commands the shortcuts the person picked, `null`
leaving one without, and restores the declared shortcuts when its signal aborts.

## Failures

| Code          | What it means for you                                                                                                                   |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `not-found`   | `update` named a command the config lacks, `updateStatusItem` ran without a `statusItem`, or `popup` named an undeclared menu or window |
| `invalid`     | An empty label, a combination the menu bar cannot show, or a run's context that is not JSON or fails its schema                         |
| `unavailable` | The code runs outside the app                                                                                                           |

A run also fails with a plain `Error` when no handler is mapped to the command, or with the
handler's own failure.

## Pattern: A checkmark that follows the selected note

Toggle the pin from the menu or a right-click, then update the item so its checkmark and label
match the note.

```typescript {% title="app/commands/pin-note.ts" %}
import * as menu from "@sdxc/desktop/macos/menu";
import { failure, isFailure } from "@sdxc/result";

import { NOTES } from "~/app/commands/middleware";
import commandset from "~/config/commands";

export default menu.createCommand(commandset.pinNote, async ({ context, get }) => {
	let notes = get(NOTES);
	let note = await notes.find(context);
	if (note === undefined) return failure(new Error(`No note ${context}.`));
	let pinned = !note.pinned;
	await notes.update(context, { pinned });
	let updated = await menu.update(commandset.pinNote, {
		checked: pinned,
		label: pinned ? "Unpin Note" : null,
	});
	if (isFailure(updated)) return updated;
	return menu.updateStatusItem({ symbol: pinned ? "pin.fill" : "note.text" });
});
```

## Pattern: Shortcuts the person picks in Settings

Store each command's combination as a setting and hand them to `listen` at launch, so the menu bar
shows what the person chose.

```typescript {% title="app/initializers/desktop.ts" %}
import type { Shortcut } from "@sdxc/desktop/config";

import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import * as settings from "@sdxc/desktop/macos/settings";
import { isSuccess } from "@sdxc/result";

import { commandRunner } from "~/app/initializers/commands";

async function pickedShortcut(): Promise<Shortcut | null | undefined> {
	let stored = await settings.get("shortcuts.newNote");
	if (!isSuccess(stored) || stored.data === "") return undefined;
	let parsed = hotkeys.parse(String(stored.data));
	return isSuccess(parsed) ? parsed.data : undefined;
}

export async function listenToCommands(signal: AbortSignal) {
	let newNote = await pickedShortcut();
	return commandRunner.listen({ signal, bindings: { newNote } });
}
```

## Where to go next

[System-wide hotkeys](/pkg/desktop/guides/macos/hotkeys),
[The Dock tile](/pkg/desktop/guides/macos/dock) and
[Menus, commands and shortcuts](/pkg/desktop/guides/menus-and-shortcuts).
