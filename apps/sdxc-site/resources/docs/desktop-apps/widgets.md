---
title: Widgets
description: Declare a desktop and Notification Center widget in defineApp, fill it from the server with widgets.update, and open a page when it is clicked.
section:
    title: Desktop apps
    order: 4.8
order: 10
lastUpdated: 2026-12-06
outcomes:
    - "How to declare a widget and the sizes it comes in"
    - "What a widget can show, and how to keep it current from the server"
    - "Why a widget needs an Apple-issued signing identity"
---

A widget shows the app's state on the desktop and in Notification Center, even while the app is
closed. With `@sdxc/desktop` there is no Swift to write: declare the widget, and the build compiles
a WidgetKit extension that lays out whatever data the server last sent it.

```bash
npm add @sdxc/desktop
```

## Declare the widget

Each widget has a key, the name and description the widget gallery shows, and the sizes it comes
in:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	widgets: {
		recent: {
			name: "Recent notes",
			description: "Your latest notes.",
			families: ["small", "medium"],
		},
	},
});
```

`families` takes `small`, `medium` and `large`. The build writes the extension into the app's
`Contents/PlugIns`, and the widget appears in the gallery once the app has run: right-click the
desktop and choose **Edit Widgets**.

## Fill it from the server

`widgets.update(kind, data)` stores what the widget shows and redraws every copy the user placed.
Every field is optional, and the widget lays out what it is given:

```typescript {% title="app/services/widgets.ts" %}
import { widgets } from "@sdxc/desktop/native";

export async function syncWidget(
	notes: { id: number; body: string }[],
): Promise<void> {
	await widgets.update("recent", {
		title: "Notes",
		value: String(notes.length),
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
| `value`    | A large figure, such as a count                          |
| `caption`  | A small line under the figure                            |
| `rows`     | A list of `{ title, detail? }`, as many as the size fits |
| `href`     | The app path a click opens                               |

Call it wherever the data changes: after a form post, a command, a dropped file or a changed
setting. Until the first update, a placed widget shows its name and description.
`widgets.current(kind)` answers what a widget shows now, `reload(kind?)` redraws from the stored
data, and a kind the config does not declare fails with `not-found`.

> [!WARNING]
> macOS loads a widget extension only from an app signed with an Apple-issued identity. An Apple
> Development certificate works, and the build picks one from the keychain by default; an ad-hoc
> signed build shows no widget. App Store builds leave widgets out for now.

## Test the widget's data

```typescript {% title="app/services/widgets.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { syncWidget } from "~/app/services/widgets";

test("shows the count and the latest notes", async () => {
	let native = stubNative({ "widgets.update": {} });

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

- [Notifications and the Dock badge](/docs/desktop-apps/notifications-and-dock) — the other
  places the count can show.
- [Settings window](/docs/desktop-apps/settings-window) — let the user pick how many notes the
  widget lists.
- [Ship your app](/docs/desktop-apps/ship-your-app) — signing identities and what each build
  includes.
