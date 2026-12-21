---
title: System-wide hotkeys
description: Bind keyboard shortcuts that work while another app is in front, answer each press with a handler, and let the person pick the combination.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 43
lastUpdated: 2026-12-07
outcomes:
    - "How to declare a hotkey catalog and answer each press with a handler and middleware"
    - "How to bind, unbind and read a hotkey's combination at run time"
    - "How to turn a combination the person typed into one macOS binds, and handle a taken one"
---

A menu shortcut works only while your app is in front; a hotkey works in every app. The `hotkeys`
module declares the app's hotkeys as a catalog, binds each to a combination and answers every press
through a runner. This guide adds a Quick Note hotkey that opens a capture window from anywhere, with
a combination the person can change.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the hotkeys

`hotkeys.define()` names every hotkey after its key. A `shortcut` is the combination `listen()` binds
when the app gives none; a hotkey without one starts unbound, for the person to pick:

```typescript {% title="config/hotkeys.ts" %}
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";

export default hotkeys.define({
	quickNote: { shortcut: "ctrl+option+cmd+n" },
	pasteLatest: {},
});
```

Modifiers come in the order macOS shows them, ⌃⌥⇧⌘, then the key, and any other order fails to
type-check. A hotkey needs no config entry or permission.

## Answer each press

`hotkeys.createHotkey(definition, handler)` binds a handler to one hotkey. The handler receives the
`hotkey` key and a `signal` that aborts when the runner stops; returning a failed `Result` fails the
press:

```typescript {% title="app/hotkeys/quick-note.ts" %}
import * as app from "@sdxc/desktop/macos/app";
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure } from "@sdxc/result";

import hotkeyset from "~/config/hotkeys";

export default hotkeys.createHotkey(hotkeyset.quickNote, async () => {
	let opened = await windows.open("/capture", { width: 420, height: 220 });
	if (isFailure(opened)) return opened;
	return app.focus();
});
```

`hotkeys.createHotkeys(catalog, { middleware })` creates the runner and `map()` binds each handler;
mapping one twice is a type error. `listen({ signal, bindings })` binds every mapped hotkey, to its
`bindings` entry or else its catalog `shortcut`, and answers presses until the signal aborts, when
it unbinds them all:

```typescript {% title="app/initializers/hotkeys.ts" %}
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";

import quickNote from "~/app/hotkeys/quick-note";
import hotkeyset from "~/config/hotkeys";

export const hotkeyRunner = hotkeys
	.createHotkeys(hotkeyset)
	.map(hotkeyset.quickNote, quickNote);

export async function listenToHotkeys(signal: AbortSignal) {
	return hotkeyRunner.listen({ signal });
}
```

`listen` tries every hotkey and answers the first that failed to bind; presses of the others still
run. `runner.invoke(definition, { signal })` runs a handler as a press would, for a test or a menu
command that shares it.

## Share values through middleware

Middleware runs around every handler, publishing values with `context.set` or ending the press with
its own outcome. Augment `HotkeyTypes` once so every handler reads them typed:

```typescript {% title="app/initializers/hotkeys.ts" %}
import type {
	HotkeyMiddleware,
	HotkeyRunnerContext,
} from "@sdxc/desktop/macos/hotkeys";

import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import { createContextKey } from "remix/router";

import type { Notes } from "~/app/models/notes";

import { openNotes } from "~/app/models/notes";
import hotkeyset from "~/config/hotkeys";

export const NOTES = createContextKey<Notes>();

function notes(): HotkeyMiddleware<{ key: typeof NOTES; value: Notes }> {
	return async (context, next) => {
		context.set(NOTES, await openNotes());
		return next();
	};
}

export const hotkeyRunner = hotkeys.createHotkeys(hotkeyset, {
	middleware: [notes()],
});

declare module "@sdxc/desktop/macos/hotkeys" {
	interface HotkeyTypes {
		context: HotkeyRunnerContext<typeof hotkeyRunner>;
	}
}
```

`createHotkey(definition, { middleware, handler })` adds middleware for one hotkey, after the
runner's.

## Change a combination at run time

`hotkeys.bind(definition, shortcut)` binds a hotkey in every app, replacing the combination it held.
`unbind(definition)` frees it, and `binding(definition)` answers the combination it holds now, or
`null`:

```typescript {% title="app/services/hotkeys.ts" %}
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import { isFailure, success } from "@sdxc/result";

import hotkeyset from "~/config/hotkeys";

export async function toggleQuickNote(on: boolean) {
	if (!on) return hotkeys.unbind(hotkeyset.quickNote);
	let current = await hotkeys.binding(hotkeyset.quickNote);
	if (isFailure(current) || current.data !== null) return success(undefined);
	return hotkeys.bind(hotkeyset.quickNote, "ctrl+option+cmd+n");
}
```

`bind` fails with `taken` when another app, or another of your hotkeys, holds the combination, and
the old combination stays bound.

## Read a typed combination

`hotkeys.parse(text)` reads a combination typed at run time in any modifier order and with the usual
aliases (`alt`, `command`, `esc`), answering the `Shortcut` that `bind` takes. It fails with
`invalid` for an unknown key or modifier:

```typescript {% title="app/http/controllers/hotkey-setting.ts" %}
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import hotkeyset from "~/config/hotkeys";
import routes from "~/routes/web";

export default createAction(routes.hotkeySetting, async (ctx) => {
	let form = await ctx.request.formData();
	let shortcut = hotkeys.parse(String(form.get("shortcut")));
	if (isFailure(shortcut))
		return Response.json({ error: "invalid" }, { status: 400 });
	let bound = await hotkeys.bind(hotkeyset.quickNote, shortcut.data);
	if (isFailure(bound))
		return Response.json({ error: bound.error.code }, { status: 409 });
	return Response.json({ shortcut: shortcut.data });
});
```

## Failures

| Code          | What it means for you                                                               |
| ------------- | ----------------------------------------------------------------------------------- |
| `invalid`     | A key macOS cannot register globally, or text `parse` cannot read                   |
| `taken`       | Another app, or another of your hotkeys, holds the combination; ask for another one |
| `failed`      | macOS refused to register the hotkey                                                |
| `unavailable` | The code runs outside the app                                                       |

A press also fails with a plain `Error` when no handler is mapped to the hotkey, or with the
handler's own failure.

## Pattern: Remember the person's combination

Keep the picked combination in a text setting, bind it at launch, and rebind whenever the setting
changes, falling back to the old combination when the new one is taken.

```typescript {% title="app/initializers/hotkeys.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as hotkeys from "@sdxc/desktop/macos/hotkeys";
import * as settings from "@sdxc/desktop/macos/settings";
import { isFailure, isSuccess } from "@sdxc/result";

import quickNote from "~/app/hotkeys/quick-note";
import hotkeyset from "~/config/hotkeys";

export const hotkeyRunner = hotkeys
	.createHotkeys(hotkeyset)
	.map(hotkeyset.quickNote, quickNote);

function shortcutOf(text: string) {
	let parsed = hotkeys.parse(text);
	return isSuccess(parsed) ? parsed.data : undefined;
}

export async function listenToHotkeys(signal: AbortSignal) {
	let stored = await settings.get("general.quickNote");
	let picked = isSuccess(stored) ? shortcutOf(String(stored.data)) : undefined;
	let listening = await hotkeyRunner.listen({
		signal,
		bindings: { quickNote: picked },
	});
	on(
		"setting",
		async (event) => {
			if (event.key !== "general.quickNote") return;
			let shortcut = shortcutOf(String(event.value));
			let bound = shortcut
				? await hotkeys.bind(hotkeyset.quickNote, shortcut)
				: await hotkeys.unbind(hotkeyset.quickNote);
			if (isFailure(bound)) reportError(bound.error);
		},
		{ signal },
	);
	return listening;
}
```

## Pattern: One action from a hotkey and a menu

Run the same handler from the menu bar item and the hotkey, so both open the capture window the same
way.

```typescript {% title="app/commands/quick-note.ts" %}
import * as menu from "@sdxc/desktop/macos/menu";

import { hotkeyRunner } from "~/app/initializers/hotkeys";
import commandset from "~/config/commands";
import hotkeyset from "~/config/hotkeys";

export default menu.createCommand(commandset.quickNote, async ({ signal }) => {
	return hotkeyRunner.invoke(hotkeyset.quickNote, { signal });
});
```

## Where to go next

[Menus and commands](/pkg/desktop/guides/macos/menu),
[Open and control windows](/pkg/desktop/guides/macos/windows) and
[Settings](/pkg/desktop/guides/macos/settings).
