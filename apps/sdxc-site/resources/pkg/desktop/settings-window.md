---
title: Add a Settings window
description: Declare a catalog of toggles, text fields, menus and numbers, in tabs and sections if you like, get a native Settings window for it, and read the values typed from the catalog.
section:
    title: Desktop apps
    order: 4.8
order: 4
lastUpdated: 2026-12-06
outcomes:
    - "How to declare settings, tabs and sections so macOS draws and stores them"
    - "How to read and write a setting, and hand every request the current values"
    - "How to show one of your routes inside the Settings window, as a page or as native controls"
---

Mac users expect an app's preferences under ⌘,. Declare the settings as a catalog and pass it to
`defineApp`: the app gets a native Settings window and a Settings item in the app menu, with each
value kept in macOS user defaults across launches, and your code reads them typed from the same
catalog.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the settings

`settings.define` takes one entry per control, written with `toggle`, `text`, `select` and
`number`. Each takes a `label`, a `default` of the control's type and an optional `description`
shown under it; a select's `default` must be one of its `options`:

```typescript {% title="config/settings.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";

const SETTINGSET = settings.define({
	order: settings.select({
		label: "Show notes",
		default: "newest",
		options: [
			{ value: "newest", label: "Newest first" },
			{ value: "oldest", label: "Oldest first" },
		],
	}),
	badge: settings.toggle({
		label: "Show the note count on the Dock icon",
		default: true,
	}),
	signature: settings.text({
		label: "Signature",
		default: "",
		placeholder: "— Ada",
	}),
	widgetRows: settings.number({
		label: "Notes in the widget",
		default: 3,
		min: 1,
		max: 5,
	}),
});

export default SETTINGSET;

declare module "@sdxc/desktop/macos/settings" {
	interface SettingsTypes {
		catalog: typeof SETTINGSET;
	}
}
```

The `SettingsTypes` declaration types every `settings` call in the app against the catalog. Pass
the same catalog to the config, which builds the window from it:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

import settingset from "./settings";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	settings: settingset,
});
```

`toggle` holds a boolean, `number` a number within its `min`, `max` and `step`, `text` a string
and `select` one of its options' values. Until the user changes one, reads answer its `default`.

## Group them in tabs and sections

A long list reads better in tabs. `settings.tab` takes a toolbar label and an SF Symbol, and
`settings.section` adds a header inside a pane:

```typescript {% title="config/settings.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";

export default settings.define({
	general: settings.tab(
		{ label: "General", symbol: "gearshape" },
		{
			badge: settings.toggle({ label: "Show the note count", default: true }),
			appearance: settings.section("Appearance", {
				order: settings.select({
					label: "Show notes",
					default: "newest",
					options: [
						{ value: "newest", label: "Newest first" },
						{ value: "oldest", label: "Oldest first" },
					],
				}),
			}),
		},
	),
	widget: settings.tab(
		{ label: "Widget", symbol: "square.grid.2x2" },
		{
			widgetRows: settings.number({
				label: "Notes",
				default: 3,
				min: 1,
				max: 5,
				step: 1,
			}),
		},
	),
});
```

With tabs, keys are `tab.key`: `general.badge`, `general.order`, `widget.widgetRows`. A section only
adds a header, so its settings keep the pane's keys. The window resizes to each tab and reopens
on the last one shown.

> [!NOTE]
> A catalog holds tabs or plain settings, never both, and no key may contain a dot. The build
> refuses a catalog that breaks either rule, or that repeats a key inside one pane.

## Read and change values

With the tabbed catalog above, `get`, `set`, `all` and `reset` take its keys, so a misspelled key or a string for a
toggle fails type checking:

```typescript {% title="app/services/settings.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import { isSuccess } from "@sdxc/result";

import settingset from "~/config/settings";

export async function showBadge(): Promise<boolean> {
	let badge = await settings.get("general.badge");
	return isSuccess(badge)
		? badge.data
		: settings.defaults(settingset).general.badge;
}
```

`settings.defaults(settingset)` stands in when the read fails, as it does outside the app. `set`
fails with `invalid` for a value outside a number's range or step, or not among a select's
options, and `reset(key)` returns one setting to its default, or every setting without a key.
`settings.open("widget")` brings the Settings window forward on that tab, for a button on a page
that says "Change in Settings".

## Hand every request the settings

`settings.middleware` reads every value once per request and publishes them as `ctx.settings`,
nested by tab, with the defaults outside the app:

```typescript {% title="app/initializers/router.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import { createRouter } from "remix/router";

import settingset from "~/config/settings";

export let router = createRouter({ middleware: [settings.middleware(settingset)] });

router.get("/", (ctx) => {
	let { order } = ctx.settings.general;
	return Response.json({ order });
});
```

## React to changes

Every change, from the window or from `set`, arrives as one `setting` event with its key and new
value, typed by key. Storing the value a setting already holds sends none:

```typescript {% title="app/initializers/desktop.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as dock from "@sdxc/desktop/macos/dock";

import { countNotes } from "~/app/models/notes";

export function listenToDesktop(): () => void {
	return on("setting", async (event) => {
		if (event.key !== "general.badge") return;
		await dock.setBadge(event.value ? await countNotes() : null);
	});
}
```

## Show one of your routes in the window

Some preferences need more than a control: an account, a license key, a list to edit.
`settings.page` shows one of your routes inside the window, as a tab at the top of the catalog
or as a row inside a tab or section:

```typescript {% title="config/settings.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";

export default settings.define({
	general: settings.tab(
		{ label: "General", symbol: "gearshape" },
		{ badge: settings.toggle({ label: "Show the note count", default: true }) },
	),
	account: settings.page({
		label: "Account",
		symbol: "person.crop.circle",
		href: "/settings/account",
	}),
});
```

A route answering HTML shows in a web view with your windows' cookies. A route answering
`settings.view(tree)` draws as native controls, built with `@sdxc/desktop/macos/ui`. A form
posts its fields to its `action`, and the answer, or the page it redirects to, draws next:

```typescript {% title="app/http/controllers/settings-account.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import * as ui from "@sdxc/desktop/macos/ui";

export function show(name: string): Response {
	return settings.view(
		ui.form("/settings/account", [
			ui.text("Account", { font: "headline" }),
			ui.field("name", { label: "Name", value: name }),
			ui.setting("general.badge"),
			ui.button("Save", { prominent: true }),
			ui.button("Sign out", { command: "sign-out", role: "destructive" }),
		]),
	);
}
```

`ui.setting(key)` draws a declared setting's own control, which stores its value as the window
does. A button with `command` sends a `command` event with `source: "settings"` instead of
posting.

> [!NOTE]
> Form posts reach your router like a window's, with the app's `Origin`, so the same CSRF
> middleware and session apply. A tree that names an undeclared setting or an action outside the
> app does not draw; the page shows why instead.

## Test with settings

A stub answers the reads, as a function of the key when the test needs several:

```typescript {% title="app/services/settings.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { showBadge } from "~/app/services/settings";

test("follows the stored setting", async () => {
	let native = stubNative({
		"settings.get": ({ key }) => ({
			value: key === "general.badge" ? false : null,
		}),
	});

	expect(await showBadge()).toBe(false);
	native.restore();
});

test("falls back to the declared default outside the app", async () => {
	expect(await showBadge()).toBe(true);
});
```

## Where to go next

- [Notifications and the Dock badge](/pkg/desktop/guides/notifications-and-dock) — the badge the
  setting above turns on, and notifications with actions.
- [Widgets](/pkg/desktop/guides/widgets) — the same `ui` view trees, on the desktop.
- [Menus, commands and shortcuts](/pkg/desktop/guides/menus-and-shortcuts) — handle the `command`
  a Settings button sends.
