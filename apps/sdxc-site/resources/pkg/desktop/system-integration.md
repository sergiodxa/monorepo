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

Services add entries to the Services menu of every app, run on that app's selection. Declare them
as a catalog with `services.define()` and pass it to the config. With `returnTypes`, the handler's
answer replaces the selection:

```typescript {% title="app/service-menu/index.ts" %}
import * as services from "@sdxc/desktop/macos/services";

export default services.define({
	saveAsNote: { label: "New Note From Selection", sendTypes: ["text"] },
	titleCase: { label: "Title Case", sendTypes: ["text"], returnTypes: ["text"] },
});
```

```typescript {% title="config/app.ts" %}
import serviceset from "~/app/service-menu";

services: serviceset,
```

`services.createService()` binds a handler to one entry. It receives the `selection`, holding only
the fields `sendTypes` asked for (`text`, `urls` or `files`), and a `signal` that aborts when macOS
stops waiting. A handler answers the replacement text, or a failed `Result` that becomes the error
the other app shows:

```typescript {% title="app/service-menu/title-case.ts" %}
import * as services from "@sdxc/desktop/macos/services";

import serviceset from "~/app/service-menu";

export default services.createService(serviceset.titleCase, ({ selection }) =>
	selection.text.replace(/\b\w/g, (letter) => letter.toUpperCase()),
);
```

```typescript {% title="app/service-menu/save-as-note.ts" %}
import * as services from "@sdxc/desktop/macos/services";

import { addNote } from "~/app/models/notes";
import serviceset from "~/app/service-menu";

export default services.createService(
	serviceset.saveAsNote,
	async ({ selection }) => {
		await addNote(selection.text);
	},
);
```

The runner maps every entry to its handler, and `listen({ signal })` answers runs until the signal
aborts:

```typescript {% title="app/initializers/services.ts" %}
import * as services from "@sdxc/desktop/macos/services";

import serviceset from "~/app/service-menu";
import saveAsNote from "~/app/service-menu/save-as-note";
import titleCase from "~/app/service-menu/title-case";

export const serviceRunner = services
	.createServices(serviceset)
	.map(serviceset.saveAsNote, saveAsNote)
	.map(serviceset.titleCase, titleCase);
```

```typescript {% title="app/initializers/desktop.ts" %}
serviceRunner.listen({ signal });
```

A run waits up to 25 seconds for its answer. `createServices(catalog, { middleware })` runs
middleware before every handler, so a handler reads what it publishes with `get`. macOS reads
services from installed apps, so an entry shows once the app is in `/Applications` or has run, and
the user may need to turn it on in **System Settings › Keyboard › Keyboard Shortcuts › Services**.

## Offer actions to Shortcuts and Siri

Intents become actions in Shortcuts, with the parameters each asks for, and an intent with
`phrases` also becomes an App Shortcut in Spotlight and Siri. They are a catalog too:

```typescript {% title="app/intents/index.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";

export default intents.define({
	addNote: {
		title: "Add Note",
		description: "Saves the text as the newest note.",
		parameters: { text: { title: "Text", type: "string" } },
		phrases: ["Add a note in {app}"],
		symbol: "note.text.badge.plus",
	},
});
```

```typescript {% title="config/app.ts" %}
import intentset from "~/app/intents";

intents: intentset,
```

```typescript {% title="app/intents/add-note.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";
import { failure } from "@sdxc/result";

import intentset from "~/app/intents";
import { addNote } from "~/app/models/notes";

export default intents.createIntent(intentset.addNote, async ({ params }) => {
	if (params.text.trim() === "") return failure(new Error("The note is empty."));
	await addNote(params.text);
	return "Added the note.";
});
```

```typescript {% title="app/initializers/intents.ts" %}
import * as intents from "@sdxc/desktop/macos/intents";

import intentset from "~/app/intents";
import addNote from "~/app/intents/add-note";

export const intentRunner = intents
	.createIntents(intentset)
	.map(intentset.addNote, addNote);
```

Call `intentRunner.listen({ signal })` beside the services runner. The returned text is what Siri
says and Shortcuts passes to the next action, and a failed `Result` is the error Shortcuts shows.
Parameter types are `string`, `number`, `integer`, `boolean` and `date`, which arrives as an ISO
8601 string; an `optional` parameter is `null` when left empty. Each phrase names the app as
`{app}`, an app has ten App Shortcuts at most, and `opensApp: true` brings the app forward when the
intent runs. Aborting `listen`'s signal also aborts the runs in flight through their `signal`.

> [!NOTE]
> The build extracts the metadata Shortcuts reads with Xcode's own tools, so an app with `intents`
> needs Xcode installed, beyond the command line tools. Shortcuts lists the actions once a signed
> build has launched.

## Continue a page with Handoff and Spotlight

`handoff.createActivity({ type, search })` describes an activity type once; its `type` must be one
of the config's `activities`. Its `set({ title, path }, { signal })` advertises what the calling
page's window shows: Handoff offers it to the user's other devices, and with `search: true`
Spotlight suggests it. Pass `window` to name another window:

```typescript {% title="config/app.ts" %}
activities: ["com.example.notes.note"],
```

```typescript {% title="app/services/handoff.ts" %}
import * as handoff from "@sdxc/desktop/macos/handoff";
import * as spotlight from "@sdxc/desktop/macos/spotlight";

const NOTES = handoff.createActivity({
	type: "com.example.notes.note",
	search: true,
});

const SEARCH = spotlight.createIndex({ domain: "notes" });

export async function advertiseNote(
	note: { id: number; title: string },
	signal: AbortSignal,
) {
	await NOTES.set({ title: note.title, path: `/notes/${note.id}` }, { signal });
}

export async function indexNotes(
	notes: { id: number; title: string; body: string }[],
) {
	await SEARCH.replace(
		notes.map((note) => ({
			id: `note-${note.id}`,
			title: note.title,
			description: note.body,
			path: `/notes/${note.id}`,
		})),
	);
}
```

The activity ends when its `signal` aborts, such as the request's or an island's, or with
`NOTES.clear()`. `spotlight.createIndex({ domain })` answers one domain's index: `set()` adds
records, replacing those with the same ids, `replace()` swaps the whole domain in one batch, and
`delete(ids)` and `clear()` remove them. Items stay indexed across launches until removed, or for
`expiresIn` when given. Continuing an activity or opening a Spotlight result opens its `path` in
the active window, then sends a `continue` event with `source: "activity"` or `"spotlight"`.

## Test a service and an intent

`invoke()` runs a handler the way the Services menu or Shortcuts would, and answers its outcome:

```typescript {% title="app/initializers/services.test.ts" %}
import { isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import { intentRunner } from "~/app/initializers/intents";
import { serviceRunner } from "~/app/initializers/services";
import intentset from "~/app/intents";
import serviceset from "~/app/service-menu";

test("Title Case replaces the selection", async () => {
	let outcome = await serviceRunner.invoke(serviceset.titleCase, {
		text: "buy milk",
	});

	expect(isSuccess(outcome) && outcome.data).toBe("Buy Milk");
});

test("Add Note refuses an empty note", async () => {
	let outcome = await intentRunner.invoke(intentset.addNote, { text: " " });

	expect(isSuccess(outcome)).toBe(false);
});
```

## Where to go next

- [Permissions and personal data](/pkg/desktop/guides/permissions-and-personal-data) — location,
  contacts, calendars and the camera.
- [Widgets](/pkg/desktop/guides/widgets) — a widget click opens a page through the same URL
  scheme.
- [Ship your app](/pkg/desktop/guides/ship-your-app) — sign the build Shortcuts and Services read.
