---
title: Find the Mac's location
description: Read the Mac's position once or follow it as it moves, from Core Location, with the accuracy and freshness each feature needs.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Personal data and places
    order: 5
order: 25
lastUpdated: 2026-12-07
outcomes:
    - "How to declare location access and read one fix with `location.current()`"
    - "How to answer at once from a recent fix, or wait for a fresh one"
    - "How to follow the Mac's position as an async iterable and stop when the page goes away"
---

`@sdxc/desktop/macos/location` reads the Mac's position from Core Location: one fix with `current`,
or every new one through the async iterable `watch` answers. This guide tags each note with where
it was written and keeps a live "Written near…" line on the page.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare location access

Declare `location` in the config's `permissions`. The first call shows the system prompt with your
reason; after a refusal every call fails with `denied`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	permissions: { location: "Tag notes with where you wrote them." },
});
```

## Read one fix

`location.current(options)` answers one `Position`: `latitude`, `longitude`, `accuracy` (the radius
in meters the true position lies within), and `altitude`, `speed` and `heading` as `null` when Core
Location could not take them. Pass the request's signal, so the work stops when the page goes away:

```typescript {% title="app/http/controllers/note-create.ts" %}
import * as location from "@sdxc/desktop/macos/location";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import { createNote } from "~/app/models/notes";
import routes from "~/routes/web";

export default createAction(routes.noteCreate, async ({ request }) => {
	let form = await request.formData();
	let here = await location.current({
		accuracy: "medium",
		timeout: 10_000,
		signal: request.signal,
	});
	let place = isSuccess(here)
		? { lat: here.data.latitude, lng: here.data.longitude }
		: null;
	let note = await createNote({ body: String(form.get("body") ?? ""), place });
	return Response.json(note, { status: 201 });
});
```

| Option       | What it does                                                                              |
| ------------ | ----------------------------------------------------------------------------------------- |
| `accuracy`   | `best` (slowest), `high` (default), `medium` or `low` (about a kilometer, quickest)       |
| `timeout`    | Milliseconds to wait for a fix before failing with `timeout`; 30 seconds by default       |
| `maximumAge` | Milliseconds old a fix Core Location already holds may be to answer at once; 0 by default |
| `signal`     | Stops the work in Core Location and fails the call with `aborted`                         |

A note that saves without a place is better than one that waits: the handler above keeps the note
when the fix fails.

## Answer from a recent fix

`maximumAge` lets `current` answer at once with a fix Core Location already holds. With `timeout: 0`
that held fix is the only answer: the call fails with `timeout` at once when there is none, so a
page renders without waiting on the GPS:

```typescript {% title="app/services/quick-place.ts" %}
import * as location from "@sdxc/desktop/macos/location";
import { isSuccess } from "@sdxc/result";

export async function quickPlace(): Promise<string | null> {
	let held = await location.current({ timeout: 0, maximumAge: 10 * 60_000 });
	if (!isSuccess(held)) return null;
	return `${held.data.latitude.toFixed(2)}, ${held.data.longitude.toFixed(2)}`;
}
```

`approximate` is `true` when the user granted only approximate location, which blurs every fix to a
few kilometers; show a city rather than a street then.

## Follow the position

`location.watch(options)` answers an async iterable of positions, each one as it arrives, until the
signal aborts or the loop breaks. `distance` is how many meters the Mac must move before the next
position; each watch keeps its own `accuracy` and `distance`:

```typescript {% title="app/services/track.ts" %}
import type { Position } from "@sdxc/desktop/macos/location";

import * as location from "@sdxc/desktop/macos/location";
import { isFailure } from "@sdxc/result";

export async function track(
	signal: AbortSignal,
	onMove: (position: Position) => void,
) {
	let positions = await location.watch({
		accuracy: "medium",
		distance: 500,
		signal,
	});
	if (isFailure(positions)) return positions.error.code;
	for await (let position of positions.data) onMove(position);
	return null;
}
```

A watch fails to start with `undeclared`, `disabled`, `denied` or `aborted`. When the user turns
location off mid-watch, the loop throws a `NativeError` with `denied`, so wrap it with `wrap` from
`@sdxc/result` when you want that as a value.

## Failures

| Code          | What it means for you                                                         |
| ------------- | ----------------------------------------------------------------------------- |
| `undeclared`  | The config's `permissions` leaves out `location`                              |
| `disabled`    | Location Services is off for the whole Mac; only the user can turn it on      |
| `denied`      | The user refused the app; send them to System Settings                        |
| `timeout`     | No fix arrived in time, or `timeout: 0` found no held fix within `maximumAge` |
| `aborted`     | Your signal fired                                                             |
| `unavailable` | The code runs outside the app, such as in a test or a browser                 |
| `failed`      | Core Location answered another error; show the message                        |

Tell the user which of `disabled`, `denied` and `timeout` happened: each needs something different
from them.

## Pattern: Stream the position to the page

Send each new position as a server-sent event while the page is open. The request's signal ends the
watch when the user navigates away:

```typescript {% title="app/http/controllers/location-events.ts" %}
import * as location from "@sdxc/desktop/macos/location";
import { isFailure, wrap } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.locationEvents, async ({ request }) => {
	let positions = await location.watch({
		accuracy: "medium",
		distance: 500,
		signal: request.signal,
	});
	if (isFailure(positions))
		return new Response(positions.error.code, { status: 409 });
	let stream = positions.data;
	let encoder = new TextEncoder();
	let body = new ReadableStream<Uint8Array>({
		async start(controller) {
			await wrap(async () => {
				for await (let { latitude, longitude, approximate } of stream) {
					let data = JSON.stringify({ latitude, longitude, approximate });
					controller.enqueue(encoder.encode(`data: ${data}\n\n`));
				}
			});
			controller.close();
		},
	});
	return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
});
```

## Pattern: A message for each way a fix fails

Turn the failure codes into a line the page shows, so the user knows whether to flip a switch, open
System Settings or try again:

```typescript {% title="app/services/place-status.ts" %}
import * as location from "@sdxc/desktop/macos/location";
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isSuccess } from "@sdxc/result";

export async function placeStatus(signal: AbortSignal): Promise<string> {
	let here = await location.current({ accuracy: "low", timeout: 15_000, signal });
	if (isSuccess(here))
		return `Near ${here.data.latitude.toFixed(1)}, ${here.data.longitude.toFixed(1)}`;
	switch (here.error.code) {
		case "disabled":
			return "Turn on Location Services in System Settings to tag notes.";
		case "denied":
			await permissions.openSettings("location");
			return "Allow location for this app in System Settings.";
		case "timeout":
			return "Couldn't find your location. Try again in a moment.";
		default:
			return "Location isn't available right now.";
	}
}
```

## Where to go next

[Check and request permissions](/pkg/desktop/guides/macos/permissions) asks for location before the first
fix, and [Permissions and personal data](/pkg/desktop/guides/permissions-and-personal-data) shows
the other personal-data modules beside it.
