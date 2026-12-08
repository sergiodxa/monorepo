---
title: Continue a page with Handoff
description: Advertise what a window shows so the person's other devices can continue it through Handoff and Spotlight can suggest it.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Notifications and Siri
    order: 4
order: 52
lastUpdated: 2026-12-07
outcomes:
    - "How to declare an activity type and advertise a window's activity"
    - "How to end an activity when the page moves on"
    - "How to react when the person continues an activity"
---

`@sdxc/desktop/macos/handoff` makes what a window shows its current `NSUserActivity`: Handoff
offers it to the person's other devices, and Spotlight can suggest it. This guide advertises the
note a window shows, ends the offer when the page moves on, and opens the right note when someone
continues it.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the activity types

Every type an activity uses must be listed in the config's `activities`, which the build writes to
`NSUserActivityTypes` so Handoff and search can continue them:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	activities: ["com.example.notes.note"],
});
```

## Describe an activity once

`handoff.createActivity({ type })` describes one activity type, so each page passes only what it
shows. `search: true` lists the activity in Spotlight while it is current, and `devices: false`
keeps it off Handoff:

```typescript {% title="app/services/handoff.ts" %}
import * as handoff from "@sdxc/desktop/macos/handoff";

export const NOTE_ACTIVITY = handoff.createActivity({
	type: "com.example.notes.note",
	search: true,
});
```

## Advertise what a window shows

`set({ title, path })` makes that content the window's current activity, replacing any it had; it
is current whenever the window is key. `path` is the app path continuing the activity opens,
`keywords` help search match it, and `url` is an `http:` or `https:` page a device without the app
opens in its browser. Called from a route handler, it acts on the window whose request the server
is handling, and the request's `signal` ends it when the page goes away:

```typescript {% title="app/http/controllers/note.tsx" %}
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { NOTE_ACTIVITY } from "~/app/services/handoff";
import NoteView from "~/resources/views/note";
import routes from "~/routes/web";

export default createAction(routes.note, async (ctx) => {
	let note = await ctx.notes.find(ctx.params.id);
	if (note === null) return new Response("Not found", { status: 404 });
	let offered = await NOTE_ACTIVITY.set({
		title: note.title,
		path: routes.note.href({ id: note.id }),
		keywords: note.tags,
	});
	if (isFailure(offered)) ctx.log.warn("handoff", { code: offered.error.code });
	return ctx.render(<NoteView note={note} />);
});
```

Without a `signal`, the activity stays until a later `set` replaces it or `clear()` ends it, which
suits a route handler, whose request ends as soon as the page is sent. Pass `window` (an `AppWindow` from the
`windows` module) to advertise from another window.

## End it from a page island

An island's `handle.signal` aborts when the island unmounts, so passing it to `set` ends the
activity once the page moves on. A later `set` on the same window replaces it first:

```tsx {% title="resources/components/note-activity.tsx" %}
import type { EntryComponent } from "remix/component";

import { clientEntry } from "remix/component";

import { NOTE_ACTIVITY } from "~/app/services/handoff";

export type NoteActivityProps = { title: string; path: string };

export const NoteActivity: EntryComponent<NoteActivityProps> = clientEntry(
	"~/resources/components/note-activity#NoteActivity",
	function NoteActivity(handle) {
		let offered: string | undefined;

		return () => {
			let { title, path } = handle.props;
			handle.queueTask(async () => {
				if (handle.signal.aborted || offered === path) return;
				offered = path;
				await NOTE_ACTIVITY.set({ title, path }, { signal: handle.signal });
			});
			return <span hidden />;
		};
	},
);
```

`clear()` ends the window's activity when it is of this type, for a page that stops showing the note
without unmounting, such as after deleting it:

```typescript {% title="app/services/handoff.ts" %}
await NOTE_ACTIVITY.clear();
```

## Continue an activity

Continuing an activity opens its `path` in the active window, then sends a `continue` event with
`source: "activity"`, its `type`, and the `path`, `title` and `url` it carried:

```typescript {% title="app/initializers/desktop.ts" %}
import { on } from "@sdxc/desktop/macos";

import { markOpened } from "~/app/models/notes";

export function listenToHandoff(): () => void {
	return on("continue", async (detail) => {
		if (detail.source !== "activity" || detail.path === null) return;
		await markOpened(detail.path);
	});
}
```

## Failures

`set` and `clear` answer `Result<void, NativeError>`:

| Code          | Means                                                                          |
| ------------- | ------------------------------------------------------------------------------ |
| `undeclared`  | The type is missing from the config's `activities`                             |
| `invalid`     | The title, path or url is malformed: a path starts with `/`, a url with `http` |
| `not-found`   | The `window` passed no longer exists                                           |
| `aborted`     | The `signal` had already aborted, so nothing was advertised                    |
| `unavailable` | The call ran outside the app                                                   |

## Pattern: Hand off a draft to a browser

A device without the app opens `url` in its browser, so a draft can continue on a phone through the
web version while a Mac opens the same draft by `path`. List its type in `activities` too:

```tsx {% title="resources/components/draft-activity.tsx" %}
import type { EntryComponent } from "remix/component";

import * as handoff from "@sdxc/desktop/macos/handoff";
import { isSuccess } from "@sdxc/result";
import { clientEntry } from "remix/component";

const DRAFT = handoff.createActivity({ type: "com.example.notes.draft" });

export type DraftActivityProps = { id: string; title: string; shareURL: string };

export const DraftActivity: EntryComponent<DraftActivityProps> = clientEntry(
	"~/resources/components/draft-activity#DraftActivity",
	function DraftActivity(handle) {
		let offered = false;

		handle.queueTask(async () => {
			let { id, title, shareURL } = handle.props;
			let result = await DRAFT.set(
				{ title: `Draft: ${title}`, path: `/drafts/${id}`, url: shareURL },
				{ signal: handle.signal },
			);
			offered = isSuccess(result);
			await handle.update();
		});

		return () => (
			<p hidden={!offered}>
				Pick this draft up on your iPhone or iPad from the app switcher.
			</p>
		);
	},
);
```

## Where to go next

[Spotlight](/pkg/desktop/guides/macos/spotlight), [Offer actions to Shortcuts and Siri](/pkg/desktop/guides/macos/intents)
and [Windows and tabs](/pkg/desktop/guides/windows-and-tabs).
