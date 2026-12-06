---
title: System integration
description: Open the app from links with a URL scheme, add entries to every app's Services menu, offer actions to Shortcuts and Siri, and let Handoff and Spotlight bring the user back to a page.
section:
    title: Desktop apps
    order: 4.8
order: 11
lastUpdated: 2026-12-06
outcomes:
    - "How to open the app at a page from a link, a widget or another app"
    - "How to answer the Services menu and Shortcuts, Siri and Spotlight actions from the server"
    - "How to make a page continuable with Handoff and findable in Spotlight"
---

The best Mac apps are reachable from everywhere: a link in an email, the Services menu over a
selection in another app, a Shortcut, Siri, Spotlight, or the same page on another device. Each is
a declaration in `defineApp` and a handler on the server, and the build writes the `Info.plist`
entries and Swift that macOS reads.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Open the app from a link

`urlSchemes` registers the schemes the app opens. A link on the first scheme of the form
`notes://open?path=/notes/3` opens that page directly, as a widget click does; any other link
arrives as an `open-url` event:

```typescript {% title="config/app.ts" %}
urlSchemes: ["notes"],
```

```typescript {% title="app/initializers/desktop.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as app from "@sdxc/desktop/macos/app";

import { addNote } from "~/app/models/notes";

export function listenToDesktop(): () => void {
	return on("open-url", async ({ url }) => {
		let link = new URL(url);
		if (link.host !== "new") return;
		await addNote(link.searchParams.get("text") ?? "");
		await app.focus();
	});
}
```

> [!WARNING]
> Any app or web page can open a URL on your scheme. Treat its parts as untrusted input: validate
> them, and ask before acting on anything destructive.

## Add a Services menu entry

`services` adds entries to the Services menu of every app, run on that app's selection. With
`returnTypes`, the server's reply replaces the selection:

```typescript {% title="config/app.ts" %}
services: {
	"save-as-note": { label: "New Note From Selection", sendTypes: ["text"] },
	"title-case": { label: "Title Case", sendTypes: ["text"], returnTypes: ["text"] },
},
```

`services.handle(name, handler)` runs the handler for each run and replies with what it returns;
a thrown error becomes the error the other app shows:

```typescript {% title="app/initializers/services.ts" %}
import * as services from "@sdxc/desktop/macos/services";

import { addNote } from "~/app/models/notes";

export function listenToServices(): () => void {
	let stops = [
		services.handle("save-as-note", async ({ text }) => {
			await addNote(text ?? "");
		}),
		services.handle("title-case", ({ text }) =>
			(text ?? "").replace(/\b\w/g, (letter) => letter.toUpperCase()),
		),
	];
	return () => {
		for (let stop of stops) stop();
	};
}
```

A run carries `text`, `url` or `files`, by what `sendTypes` asked for, and waits up to 25 seconds
for the reply. macOS reads services from installed apps, so an entry shows once the app is in
`/Applications` or has run, and the user may need to turn it on in **System Settings › Keyboard ›
Keyboard Shortcuts › Services**.

## Offer actions to Shortcuts and Siri

`intents` declares App Intents. Each becomes an action in Shortcuts, with the parameters it asks
for, and an intent with `phrases` also becomes an App Shortcut in Spotlight and Siri:

```typescript {% title="config/app.ts" %}
intents: {
	"add-note": {
		title: "Add Note",
		description: "Saves the text as the newest note.",
		parameters: { text: { title: "Text", type: "string" } },
		phrases: ["Add a note in {app}"],
		symbol: "note.text.badge.plus",
	},
},
```

```typescript {% title="app/initializers/intents.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";

import { addNote } from "~/app/models/notes";

export function listenToIntents(): () => void {
	return intents.handle("add-note", async ({ text }) => {
		await addNote(String(text ?? ""));
		return "Added the note.";
	});
}
```

The returned text is what Siri says and Shortcuts passes to the next action. Parameter types are
`string`, `number`, `integer`, `boolean` and `date`, which arrives as an ISO 8601 string; an
`optional` parameter is `null` when left empty. Each phrase names the app as `{app}`, an app has
ten App Shortcuts at most, and `opensApp: true` brings the app forward when the intent runs.

> [!NOTE]
> The build extracts the metadata Shortcuts reads with Xcode's own tools, so an app with `intents`
> needs Xcode installed, beyond the command line tools. Shortcuts lists the actions once a signed
> build has launched.

## Continue a page with Handoff and Spotlight

`activity.set(win.id, activity)` advertises what a window shows: Handoff offers it to the user's
other devices, and with `searchable: true` Spotlight suggests it. Its `type` must be one of the
config's `activities`:

```typescript {% title="config/app.ts" %}
activities: ["com.example.notes.note"],
```

```typescript {% title="app/services/handoff.ts" %}
import type { AppWindow } from "@sdxc/desktop/macos/windows";

import * as activity from "@sdxc/desktop/macos/activity";
import * as spotlight from "@sdxc/desktop/macos/spotlight";

export async function advertiseNote(
	win: AppWindow,
	note: { id: number; title: string },
) {
	await activity.set(win.id, {
		type: "com.example.notes.note",
		title: note.title,
		path: `/notes/${note.id}`,
		searchable: true,
	});
}

export async function indexNotes(
	notes: { id: number; title: string; body: string }[],
) {
	await spotlight.removeAll("notes");
	await spotlight.index(
		notes.map((note) => ({
			id: `note-${note.id}`,
			title: note.title,
			description: note.body,
			path: `/notes/${note.id}`,
			domain: "notes",
		})),
	);
}
```

`spotlight.index()` adds records to system search, replacing those with the same ids, and they
stay indexed across launches until `remove(ids)` or `removeAll(domain)`. Continuing an activity or
opening a Spotlight result opens its `path` in the active window, then sends a `continue` event
with `source: "activity"` or `"spotlight"`. `activity.clear(win.id)` stops advertising a window.

## Test a service

`sendEvent` runs a service as another app would, and the reply is a call to read back. An intent
tests the same way, with an `intent` event and an `intents.reply` call:

```typescript {% title="app/initializers/services.test.ts" %}
import { sendEvent, stubNative } from "@sdxc/desktop/test";
import { expect, test, vi } from "vitest";

import { listenToServices } from "~/app/initializers/services";

test("Title Case replaces the selection", async () => {
	let native = stubNative({ "services.reply": {} });
	let stop = listenToServices();

	sendEvent("service", {
		id: "run-1",
		service: "title-case",
		returns: true,
		text: "buy milk",
	});

	await vi.waitFor(() =>
		expect(native.calls.at(-1)).toEqual({
			module: "services",
			method: "reply",
			args: { id: "run-1", text: "Buy Milk" },
		}),
	);
	stop();
	native.restore();
});
```

## Where to go next

- [Permissions and personal data](/docs/desktop-apps/permissions-and-personal-data) — location,
  contacts, calendars and the camera.
- [Widgets](/docs/desktop-apps/widgets) — a widget click opens a page through the same URL
  scheme.
- [Ship your app](/docs/desktop-apps/ship-your-app) — sign the build Shortcuts and Services read.
