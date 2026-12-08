---
title: Index records in Spotlight
description: List your app's records in Spotlight, one domain at a time, and open the right page when the person picks a result.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Files and storage
    order: 2
order: 53
lastUpdated: 2026-12-07
outcomes:
    - "How to add, replace and remove a domain's records in Spotlight"
    - "How to make records expire and rank by when they changed"
    - "How to react when the person opens a result"
---

`@sdxc/desktop/macos/spotlight` puts your app's records in Spotlight, so a search from the menu bar
finds a note and opens its page. Each index owns one domain, such as `notes`, and records stay
across launches. This guide keeps every note findable and in step with the database.

```bash
npm add @sdxc/desktop @sdxc/logger @sdxc/result
```

Spotlight needs nothing declared in the config.

## Create an index

`spotlight.createIndex({ domain })` answers the index for one domain. Creating one is free; only its
calls reach Spotlight. `expiresIn` takes a duration, after which Spotlight drops each item:

```typescript {% title="app/services/search-index.ts" %}
import * as spotlight from "@sdxc/desktop/macos/spotlight";

export const NOTES_INDEX = spotlight.createIndex({ domain: "notes" });

export const RECENT_INDEX = spotlight.createIndex({
	domain: "recent",
	expiresIn: "30 days",
});
```

## Add records

`set(items)` adds records, replacing those already indexed under the same ids. An `id` is unique
across every domain of the app, and `path` is the app path opening the result shows. Call it after
the write that changes the record:

```typescript {% title="app/http/controllers/notes-update.ts" %}
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { NOTES_INDEX } from "~/app/services/search-index";
import routes from "~/routes/web";

export default createAction(routes.notes.update, async (ctx) => {
	let form = await ctx.request.formData();
	let note = await ctx.notes.update(ctx.params.id, {
		title: String(form.get("title") ?? ""),
		body: String(form.get("body") ?? ""),
	});
	let indexed = await NOTES_INDEX.set([
		{
			id: `note-${note.id}`,
			title: note.title,
			description: note.body.slice(0, 160),
			keywords: note.tags,
			path: routes.notes.show.href({ id: note.id }),
			modifiedAt: note.updatedAt,
		},
	]);
	if (isFailure(indexed)) ctx.log.warn("spotlight", { code: indexed.error.code });
	return Response.redirect(
		new URL(routes.notes.show.href({ id: note.id }), ctx.request.url),
		303,
	);
});
```

`description` is the line under the title, `keywords` add words search matches, `modifiedAt` ranks
recently changed records higher, and `thumbnail` takes PNG or JPEG bytes shown beside the result.
When any item lacks an id, a title or a path on the app's origin, `set` fails with `invalid` and
sets none.

## Replace a whole domain

`replace(items)` makes `items` the domain's whole content in one batch, so a search finds either the
old set or the new one. Every item is checked first, and an invalid one leaves the domain as it was.
An empty list clears it:

```typescript {% title="app/services/search-index.ts" %}
import type { Note } from "~/app/models/notes";

export async function reindexNotes(notes: Note[]): Promise<void> {
	await NOTES_INDEX.replace(
		notes.map((note) => ({
			id: `note-${note.id}`,
			title: note.title,
			description: note.body.slice(0, 160),
			path: `/notes/${note.id}`,
			modifiedAt: note.updatedAt,
		})),
	);
}
```

## Remove records

`delete(ids)` removes records by id, ignoring ids never set; `clear()` on an index empties its
domain, and the module's own `clear()` removes everything the app indexed, in every domain:

```typescript {% title="app/services/search-index.ts" %}
import * as spotlight from "@sdxc/desktop/macos/spotlight";

export async function forgetNote(id: string): Promise<void> {
	await NOTES_INDEX.delete([`note-${id}`]);
}

export async function signOut(): Promise<void> {
	await spotlight.clear();
}
```

## Open a result

Opening a result opens its `path` in the active window, then sends a `continue` event with
`source: "spotlight"`, the item's `id` and its `domain`:

```typescript {% title="app/initializers/desktop.ts" %}
import { on } from "@sdxc/desktop/macos";

import { recordOpen } from "~/app/models/notes";

export function listenToSpotlight(): () => void {
	return on("continue", async (detail) => {
		if (detail.source === "spotlight" && detail.domain === "notes")
			await recordOpen(detail.id);
	});
}
```

## Failures

Every call answers `Result<void, NativeError>`:

| Code          | Means                                                                                |
| ------------- | ------------------------------------------------------------------------------------ |
| `invalid`     | An item lacks an id or a title, or its path is off the app's origin; nothing was set |
| `unsupported` | Spotlight indexing is turned off on this Mac                                         |
| `unavailable` | The call ran outside the app                                                         |
| `failed`      | Anything else went wrong while writing the index                                     |

## Pattern: Keep Spotlight in step with the database

Reindex the whole domain at launch, so records deleted while the app was closed disappear, then
update single records as they change. A failed reindex is logged and retried at the next launch:

```typescript {% title="app/services/search-index.ts" %}
import type { SpotlightItem } from "@sdxc/desktop/macos/spotlight";

import * as spotlight from "@sdxc/desktop/macos/spotlight";
import { currentLog } from "@sdxc/logger";
import { isFailure } from "@sdxc/result";

import type { Note } from "~/app/models/notes";

const NOTES = spotlight.createIndex({ domain: "notes" });

function toItem(note: Note): SpotlightItem {
	return {
		id: `note-${note.id}`,
		title: note.title || "Untitled note",
		description: note.body.slice(0, 160),
		keywords: note.tags,
		path: `/notes/${note.id}`,
		modifiedAt: note.updatedAt,
	};
}

export async function syncAtLaunch(notes: Note[]): Promise<void> {
	let result = await NOTES.replace(notes.map(toItem));
	if (isFailure(result))
		currentLog().warn("spotlight.reindex", { code: result.error.code });
}

export async function noteSaved(note: Note): Promise<void> {
	await NOTES.set([toItem(note)]);
}

export async function noteDeleted(id: string): Promise<void> {
	await NOTES.delete([`note-${id}`]);
}
```

## Pattern: Recently viewed, with a thumbnail

A domain with `expiresIn` keeps a short-lived list of what the person opened, each with a map
picture as its thumbnail:

```typescript {% title="app/services/recently-viewed.ts" %}
import * as maps from "@sdxc/desktop/macos/maps";
import * as spotlight from "@sdxc/desktop/macos/spotlight";
import { isSuccess } from "@sdxc/result";

const RECENT = spotlight.createIndex({
	domain: "recent-places",
	expiresIn: "14 days",
});

export async function viewedPlace(
	place: { id: string; name: string; latitude: number; longitude: number },
	signal: AbortSignal,
): Promise<void> {
	let png = await maps.snapshot({
		center: place,
		radius: 300,
		width: 120,
		height: 120,
		markers: [place],
		signal,
	});
	await RECENT.set([
		{
			id: `place-${place.id}`,
			title: place.name,
			path: `/places/${place.id}`,
			modifiedAt: new Date(),
			...(isSuccess(png)
				? {
						thumbnail: Uint8Array.from(atob(png.data), (char) =>
							char.charCodeAt(0),
						),
					}
				: {}),
		},
	]);
}
```

## Where to go next

[Continue a page with Handoff](/pkg/desktop/guides/macos/handoff), [Maps](/pkg/desktop/guides/macos/maps) and
[System integration](/pkg/desktop/guides/system-integration).
