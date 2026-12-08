---
title: Widgets
description: Declare desktop and Notification Center widgets as a catalog, fill and style them from the server, lay them out with view trees or SwiftUI, and open a page when one is clicked.
section:
    title: Desktop apps
    order: 4.8
order: 10
lastUpdated: 2026-12-07
outcomes:
    - "How to declare a widget, its sizes and its look: styles, a view tree or your own SwiftUI"
    - "What a widget can show, and how to keep it current, clear it and fit it to where it was placed"
    - "Why a widget needs an Apple-issued signing identity"
---

A widget shows the app's state on the desktop and in Notification Center, even while the app is
closed. With `@sdxc/desktop` there is no Swift to write: declare the widget, and the build compiles
a WidgetKit extension that lays out whatever data the server last sent it.

```bash
npm add @sdxc/desktop @sdxc/color @sdxc/result
```

## Declare the widget

Widgets are a catalog: each has a key, the title and description the widget gallery shows, and
the sizes it comes in. `widgets.define()` names every widget after its key:

```typescript {% title="app/widgets/index.ts" %}
import * as widgets from "@sdxc/desktop/macos/widgets";

export default widgets.define({
	recent: {
		title: "Recent notes",
		description: "Your latest notes.",
		families: ["small", "medium"],
	},
});
```

The same catalog is the config's `widgets`, which the build compiles into the extension:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

import widgetset from "~/app/widgets";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	widgets: widgetset,
});
```

`families` takes `small`, `medium` and `large`, and an empty list offers all three. The build
writes the extension into the app's `Contents/PlugIns`, and the widget appears in the gallery once
the app has run: right-click the desktop and choose **Edit Widgets**.

## Fill it from the server

`widgets.set(widget, data)` stores what the widget shows and redraws every copy the user placed.
Every field is optional, and the widget lays out what it is given:

```typescript {% title="app/services/widgets.ts" %}
import * as widgets from "@sdxc/desktop/macos/widgets";

import widgetset from "~/app/widgets";

export async function syncWidget(
	notes: { id: number; body: string }[],
): Promise<void> {
	await widgets.set(widgetset.recent, {
		title: "Notes",
		value: notes.length,
		caption: notes.length === 1 ? "note" : "notes",
		rows: notes.slice(0, 3).map((note) => ({ title: note.body })),
		href: "/",
	});
}
```

| Field      | Shows                                                    |
| ---------- | -------------------------------------------------------- |
| `title`    | The heading                                              |
| `subtitle` | A line under the heading                                 |
| `value`    | A large figure, such as a count, as text or a number     |
| `caption`  | A small line under the figure                            |
| `rows`     | A list of `{ title, detail? }`, as many as the size fits |
| `href`     | The app path a click opens, starting with `/`            |

Call it wherever the data changes: after a form post, a command, a dropped file or a changed
setting. Until the first `set`, a placed widget shows its title and description, and
`widgets.get(widget)` answers `null`.

## Clear it and fit it to the sizes placed

`widgets.delete(widget)` drops the data, so the widget shows its title and description again; call
it when the user signs out or locks what the widget showed. `widgets.placed(widget)` answers the
sizes the user has placed, typed from `families` and empty when none is placed, so the server
can skip the work or list as many rows as the largest size fits:

```typescript {% title="app/services/widgets.ts" %}
import { isSuccess } from "@sdxc/result";

let sizes = await widgets.placed(widgetset.recent);
if (isSuccess(sizes) && sizes.data.length > 0) {
	let rows = sizes.data.includes("medium") ? 5 : 3;
	await widgets.set(widgetset.recent, {
		value: notes.length,
		rows: notes.slice(0, rows).map((note) => ({ title: note.body })),
	});
}
```

## Style it

`view` styles the built-in layout: an SF Symbol beside the title, a `tint` for the symbol and
the figure, a `background`, and the `images` the build bundles into the extension. A color is a
system color name, a hex string, a `Color` from `@sdxc/color`, or `{ light, dark }`:

```typescript {% title="app/widgets/index.ts" %}
import { Color } from "@sdxc/color";
import * as widgets from "@sdxc/desktop/macos/widgets";

let brand = Color.oklch(0.7, 0.17, 60);

export default widgets.define({
	recent: {
		title: "Recent notes",
		description: "Your latest notes.",
		families: ["small", "medium"],
		view: {
			symbol: "note.text",
			tint: brand,
			background: { light: "#fff8ec", dark: brand.darken(0.55) },
			images: { logo: "assets/logo.png" },
		},
	},
});
```

A background may also be `{ gradient: [top, bottom] }` or `{ image: "logo" }`, naming one of the
`images`. The styles apply before the first `set`, so the placeholder matches too.

## Lay it out yourself

Instead of the fields, `set` takes a view tree built with `@sdxc/desktop/macos/ui`: stacks, text, symbols and
bundled images, spacers, dividers, gauges and dates that keep counting on their own. Send one
tree, or one per size; a size without its own draws the nearest smaller one, else the nearest
larger one:

```typescript {% title="app/services/widgets.ts" %}
import * as ui from "@sdxc/desktop/macos/ui";

await widgets.set(widgetset.recent, {
	small: ui.vstack(
		[
			ui.image({ symbol: "flame.fill" }, { color: "orange" }),
			ui.text(String(streak), { font: "largeTitle", design: "rounded" }),
			ui.text("day streak", { font: "caption", color: "secondary" }),
		],
		{ align: "leading", spacing: 2 },
	),
	medium: ui.hstack(
		[
			ui.gauge(progress, { style: "ring", label: "Goal" }),
			ui.vstack(
				notes.slice(0, 4).map((note) =>
					ui.text(note.body, {
						lineLimit: 1,
						href: `/notes/${note.id}`,
					}),
				),
				{ align: "leading" },
			),
			ui.image({ image: "logo" }, { size: 20 }),
		],
		{ spacing: 12 },
	),
});
```

Every node takes `padding`, `color`, `background`, `frame`, `opacity` and `href`, and text takes
`font`, `size`, `weight`, `design` and `lineLimit`. `ui.date(deadline, { style: "timer" })` ticks
without another `set`. An image key must be one of the widget's `images`, and the types check it.
A tree the widget cannot draw fails with `invalid`.

## Draw it in SwiftUI

When a layout needs more than a tree, `widgets.view()` names a SwiftUI view of your own. The
type parameter is the data `set` takes for that widget:

```typescript {% title="app/widgets/index.ts" %}
export default widgets.define({
	stats: {
		title: "Writing stats",
		description: "Words this week.",
		families: ["medium"],
		view: widgets.view<{ words: number; days: number[] }>("widgets/Stats.swift"),
	},
});
```

The file, found from the config's folder, declares a `DesktopWidgetView` named after it. Its
`Content` decodes what `set` stored, `nil` before the first one:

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

`widgetLink(path)` opens an app path, and the view sets its own `containerBackground`.

> [!WARNING]
> macOS loads a widget extension only from an app signed with an Apple-issued identity. An Apple
> Development certificate works, and the build picks one from the keychain by default; an ad-hoc
> signed build shows no widget. An App Store build declares no widgets.

## Test the widget's data

```typescript {% title="app/services/widgets.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { syncWidget } from "~/app/services/widgets";

test("shows the count and the latest notes", async () => {
	let native = stubNative({ "widgets.set": {} });

	await syncWidget([
		{ id: 2, body: "Eggs" },
		{ id: 1, body: "Milk" },
	]);

	expect(native.calls[0]?.args).toMatchObject({
		kind: "recent",
		data: { value: "2", rows: [{ title: "Eggs" }, { title: "Milk" }] },
	});
	native.restore();
});
```

## Where to go next

- [Notifications and the Dock badge](/pkg/desktop/guides/notifications-and-dock) — the other
  places the count can show.
- [Settings window](/pkg/desktop/guides/settings-window) — let the user pick how many notes the
  widget lists.
- [Ship your app](/pkg/desktop/guides/ship-your-app) — signing identities and what each build
  includes.
