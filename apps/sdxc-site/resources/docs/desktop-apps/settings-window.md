---
title: Add a Settings window
description: Declare toggles, text fields, menus and numbers in defineApp, get a native Settings window for them, and read and change the values typed from the declaration.
section:
    title: Desktop apps
    order: 4.8
order: 4
lastUpdated: 2026-12-06
outcomes:
    - "How to declare settings so macOS draws and stores them"
    - "How to read and write a setting with its key and value checked by TypeScript"
    - "How to react when the user changes a setting"
---

Mac users expect an app's preferences under ⌘,. Declare the settings in `defineApp` and the app
gets a native Settings window and a Settings item in the app menu, with each value kept in macOS
user defaults across launches. Your code reads them typed from the same declaration.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the settings

`settings` is a callback handed one builder per control. Each takes a `label`, a `default` of the
control's type and an optional `description` shown under it:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	settings: (setting) => ({
		order: setting.select({
			label: "Show notes",
			default: "newest",
			options: [
				{ value: "newest", label: "Newest first" },
				{ value: "oldest", label: "Oldest first" },
			],
		}),
		badge: setting.toggle({
			label: "Show the note count on the Dock icon",
			default: true,
		}),
		signature: setting.text({
			label: "Signature",
			default: "",
			placeholder: "— Ada",
		}),
		widgetRows: setting.number({
			label: "Notes in the widget",
			default: 3,
			min: 1,
			max: 5,
		}),
	}),
});
```

`toggle` holds a boolean, `number` a number within its `min`, `max` and `step`, and `text` and
`select` a string. Until the user changes one, reads answer its `default`.

## Read and change values

`typedSettings<typeof app>()` gives `get`, `set`, `all` and `reset` with keys and values checked
against the declaration, so a misspelled key or a string for a toggle fails type checking:

```typescript {% title="app/services/settings.ts" %}
import { settings } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";

import app from "~/config/app";

export const SETTINGS = settings.typedSettings<typeof app>();

export async function showBadge(): Promise<boolean> {
	let badge = await SETTINGS.get("badge");
	return isSuccess(badge) ? badge.data : app.settings.badge.default;
}
```

The config is plain data, so `app.settings.badge.default` stands in when the read fails, as it does
outside the app. `set` fails with `invalid` for a value outside a number's range or a select's
options, and `reset(key)` returns one setting to its default, or every setting without a key.

`settings.open()` brings the Settings window forward, for a button on a page that says "Change in
Settings".

## React to changes

Every change, from the window or from `set`, arrives as a `setting` event with its key and new
value:

```typescript {% title="app/initializers/desktop.ts" %}
import { dock, on } from "@sdxc/desktop/native";

import { countNotes } from "~/app/models/notes";
import { showBadge } from "~/app/services/settings";

export function listenToDesktop(): () => void {
	return on("setting", async ({ key }) => {
		if (key !== "badge") return;
		await dock.setBadge((await showBadge()) ? await countNotes() : null);
	});
}
```

## Test with settings

A stub answers the reads, as a function of the key when the test needs several:

```typescript {% title="app/services/settings.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { showBadge } from "~/app/services/settings";

test("follows the stored setting", async () => {
	let native = stubNative({
		"settings.get": ({ key }) => ({ value: key === "badge" ? false : null }),
	});

	expect(await showBadge()).toBe(false);
	native.restore();
});

test("falls back to the declared default outside the app", async () => {
	expect(await showBadge()).toBe(true);
});
```

## Where to go next

- [Notifications and the Dock badge](/docs/desktop-apps/notifications-and-dock) — the badge the
  setting above turns on, and notifications with actions.
- [Widgets](/docs/desktop-apps/widgets) — show the latest notes on the desktop.
- [Menus, commands and shortcuts](/docs/desktop-apps/menus-and-shortcuts) — run the app's actions
  from the menu bar.
