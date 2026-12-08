---
title: Show your app in a widget
description: Declare desktop and Notification Center widgets, fill them from your server with fields or view trees, and fit them to the sizes the person placed.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 54
lastUpdated: 2026-12-07
outcomes:
    - "How to declare widgets, their sizes and their look"
    - "How to set, read and clear what a widget shows"
    - "How to fit a widget to the sizes placed and draw it with your own SwiftUI"
---

`@sdxc/desktop/macos/widgets` gives a Mac app WidgetKit widgets with no Swift to write: declare them
as a catalog, and the build compiles an extension that lays out whatever the server last stored.
This guide builds a "Recent notes" widget that shows the note count and the latest notes, and opens
the app when clicked.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the catalog

`widgets.define()` names every widget after its key and keeps its literal sizes and image keys, so
`set()` and `placed()` are typed per widget. `families` takes `small`, `medium` and `large`, and an
empty list offers all three:

```typescript {% title="app/widgets/index.ts" %}
import * as widgets from "@sdxc/desktop/macos/widgets";

export default widgets.define({
	recent: {
		title: "Recent notes",
		description: "Your latest notes.",
		families: ["small", "medium"],
		view: {
			symbol: "note.text",
			tint: "orange",
			background: { light: "#fff8ec", dark: "#2a1d0c" },
			images: { logo: "assets/logo.png" },
		},
	},
});
```

`view` styles the built-in layout: an SF Symbol beside the title, a `tint` for the symbol and the
figure, a `background` (a color, `{ gradient: [top, bottom] }` or `{ image: "logo" }`), and the PNG
or JPEG `images` the build bundles. The same catalog is the config's `widgets`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

import widgetset from "~/app/widgets";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	widgets: widgetset,
});
```

macOS loads a widget extension only from an app signed with an Apple-issued identity, such as an
Apple Development certificate. The widget shows in the gallery once the app has run: right-click the
desktop and choose **Edit Widgets**.

## Set what it shows

`widgets.set(widget, data)` stores `data` as everything the widget shows, replacing what it showed
before, and redraws every placed copy. Every field is optional, `value` may be a number, and `href`
is the app path a click opens. Call it after the write that changes the data:

```typescript {% title="app/http/controllers/notes-create.ts" %}
import * as widgets from "@sdxc/desktop/macos/widgets";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import widgetset from "~/app/widgets";
import routes from "~/routes/web";

export default createAction(routes.notes.create, async (ctx) => {
	let form = await ctx.request.formData();
	await ctx.notes.add(String(form.get("body") ?? ""));
	let notes = await ctx.notes.latest(5);
	let shown = await widgets.set(widgetset.recent, {
		title: "Notes",
		value: await ctx.notes.count(),
		caption: "notes",
		rows: notes.map((note) => ({
			title: note.body,
			detail: note.updatedAt.toLocaleDateString(),
		})),
		href: "/",
	});
	if (isFailure(shown)) ctx.log.warn("widget", { code: shown.error.code });
	return Response.redirect(new URL("/", ctx.request.url), 303);
});
```

| Field      | Shows                                                    |
| ---------- | -------------------------------------------------------- |
| `title`    | The heading                                              |
| `subtitle` | A line under the heading                                 |
| `value`    | A large figure, such as a count, as text or a number     |
| `caption`  | A small line under the figure                            |
| `rows`     | A list of `{ title, detail? }`, as many as the size fits |
| `href`     | The app path a click opens, starting with `/`            |

Instead of fields, `set` takes a view tree from [`@sdxc/desktop/macos/ui`](/pkg/desktop/guides/macos/ui),
one for every size or one per size. A size without its own tree draws the nearest smaller one, else
the nearest larger one.

## Read and clear it

`widgets.get(widget)` answers what the widget shows now, or `null` while it shows its gallery title
and description. `widgets.delete(widget)` drops the data, so every placed copy returns to that
placeholder, as after signing out:

```typescript {% title="app/services/widgets.ts" %}
import * as widgets from "@sdxc/desktop/macos/widgets";
import { isSuccess } from "@sdxc/result";

import widgetset from "~/app/widgets";

export async function hasWidgetData(): Promise<boolean> {
	let stored = await widgets.get(widgetset.recent);
	return isSuccess(stored) && stored.data !== null;
}

export async function signOut(): Promise<void> {
	await widgets.delete(widgetset.recent);
}
```

## Fit it to the sizes placed

`widgets.placed(widget)` answers the sizes the person placed on the desktop or in Notification
Center, smallest first and typed from `families`. It is empty when none is placed, so the work for
it can wait:

```typescript {% title="app/services/widgets.ts" %}
export async function syncRecent(notes: { body: string }[]): Promise<void> {
	let sizes = await widgets.placed(widgetset.recent);
	if (!isSuccess(sizes) || sizes.data.length === 0) return;
	let rows = sizes.data.includes("medium") ? 5 : 2;
	await widgets.set(widgetset.recent, {
		value: notes.length,
		rows: notes.slice(0, rows).map((note) => ({ title: note.body })),
		href: "/",
	});
}
```

## Draw it with your own SwiftUI

`widgets.view<Data>(swift)` names a SwiftUI file, from the config's folder, that draws the widget.
The type parameter is the data `set` takes for that widget:

```typescript {% title="app/widgets/index.ts" %}
import * as widgets from "@sdxc/desktop/macos/widgets";

export default widgets.define({
	stats: {
		title: "Writing stats",
		description: "Words this week.",
		families: ["medium"],
		view: widgets.view<{ words: number; days: number[] }>("widgets/Stats.swift"),
	},
});
```

The file declares a `DesktopWidgetView` named after it, whose `Content` decodes what `set` stored,
`nil` before the first one. `widgetLink(path)` opens an app path:

```swift {% title="config/widgets/Stats.swift" %}
import SwiftUI
import WidgetKit

struct Stats: DesktopWidgetView {
	struct Content: Decodable {
		let words: Int
		let days: [Int]
	}

	let content: Content?

	var body: some View {
		VStack(alignment: .leading) {
			Text("\(content?.words ?? 0) words").font(.headline)
		}
		.containerBackground(.fill.tertiary, for: .widget)
		.widgetURL(widgetLink("/stats"))
	}
}
```

## Failures

Every call answers a `Result` that fails with a `NativeError`:

| Code          | Means                                                                     |
| ------------- | ------------------------------------------------------------------------- |
| `not-found`   | The app was built without this widget; rebuild after changing the catalog |
| `invalid`     | A field, node or color the widget cannot draw, or an unknown image key    |
| `failed`      | The data could not be written where the extension reads it                |
| `unavailable` | The call ran outside the app                                              |

## Pattern: A daily goal ring

A view tree per size draws a progress ring on the small widget and the ring beside today's notes on
the medium one of a `goal` widget declared with both families; a `date` node counts down to
midnight without another `set`:

```typescript {% title="app/services/goal-widget.ts" %}
import * as ui from "@sdxc/desktop/macos/ui";
import * as widgets from "@sdxc/desktop/macos/widgets";
import { isFailure } from "@sdxc/result";

import widgetset from "~/app/widgets";

export async function showGoal(
	words: number,
	goal: number,
	titles: string[],
): Promise<boolean> {
	let midnight = new Date();
	midnight.setHours(24, 0, 0, 0);
	let ring = ui.gauge(words / goal, {
		style: "ring",
		label: "Goal",
		color: "orange",
	});
	let left = ui.date(midnight, {
		style: "timer",
		font: "caption",
		color: "secondary",
	});
	let result = await widgets.set(widgetset.goal, {
		small: ui.vstack(
			[ring, ui.text(`${words} words`, { font: "headline" }), left],
			{
				spacing: 4,
			},
		),
		medium: ui.hstack(
			[
				ui.vstack([ring, left], { spacing: 4 }),
				ui.vstack(
					titles
						.slice(0, 4)
						.map((title) => ui.text(title, { lineLimit: 1 })),
					{
						align: "leading",
						spacing: 2,
						frame: { maxWidth: "infinity", align: "leading" },
					},
				),
			],
			{ spacing: 12, href: "/today" },
		),
	});
	return !isFailure(result);
}
```

## Pattern: Skip work for a widget nobody placed

Building a widget's data can mean reading the whole database. Check `placed()` first and fill only
when a copy is on screen, with as many rows as the largest size fits:

```typescript {% title="app/services/widgets.ts" %}
import * as widgets from "@sdxc/desktop/macos/widgets";
import { isFailure } from "@sdxc/result";

import { latestNotes } from "~/app/models/notes";
import widgetset from "~/app/widgets";

const ROWS = { small: 2, medium: 4, large: 9 } as const;

export async function refreshRecent(signal: AbortSignal): Promise<void> {
	let sizes = await widgets.placed(widgetset.recent);
	if (isFailure(sizes) || sizes.data.length === 0) return;
	let largest = sizes.data[sizes.data.length - 1] ?? "small";
	let notes = await latestNotes(ROWS[largest], { signal });
	await widgets.set(widgetset.recent, {
		value: notes.length,
		rows: notes.map((note) => ({ title: note.body })),
		href: "/",
	});
}
```

## Where to go next

[Build view trees](/pkg/desktop/guides/macos/ui), [Widgets](/pkg/desktop/guides/widgets) and
[Ship your app](/pkg/desktop/guides/ship-your-app).
