---
title: Settings
description: Declare toggles, text fields, menus and numbers in tabs and sections, get a native Settings window for them, and read and change the values typed from the same catalog.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 47
lastUpdated: 2026-12-07
outcomes:
    - "How to declare a settings catalog with tabs, sections and pages, typed for every call"
    - "How to read, change and reset values, and hand every request the current values"
    - "How to open the Settings window on a tab and draw one of your routes there as native controls"
---

The `settings` module turns a catalog of controls into a native Settings window under ⌘,, stores each
value in macOS user defaults across launches, and types every read and write from the same catalog.
This guide builds the settings of a notes app: a General tab with a badge toggle and a sort order, a
Widget tab, and an Account page drawn from one of your routes.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the catalog

`settings.define()` keeps the catalog's literal keys and options. Each control takes a `label`, a
`default` of its type and an optional `description`: `toggle` holds a boolean, `text` a string (with
a `placeholder`), `select` one of its `options`' values, and `number` a number, drawn as a slider
with both `min` and `max` and as a field with a stepper otherwise:

```typescript {% title="config/settings.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";

const SETTINGSET = settings.define({
	general: settings.tab(
		{ label: "General", symbol: "gearshape" },
		{
			badge: settings.toggle({
				label: "Show the note count on the Dock icon",
				default: true,
			}),
			signature: settings.text({
				label: "Signature",
				default: "",
				placeholder: "— Ada",
			}),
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
			rows: settings.number({
				label: "Notes",
				default: 3,
				min: 1,
				max: 5,
				step: 1,
			}),
		},
	),
	account: settings.page({
		label: "Account",
		symbol: "person.crop.circle",
		href: "/settings/account",
	}),
});

export default SETTINGSET;

declare module "@sdxc/desktop/macos/settings" {
	interface SettingsTypes {
		catalog: typeof SETTINGSET;
	}
}
```

`tab` titles a toolbar tab with an SF Symbol. `section` adds a header inside a pane and keeps its
settings' keys the pane's own. `page` shows one of your routes, as a tab at the top of the catalog
or as a row inside a tab or section. With tabs, keys are `tab.key`: `general.badge`, `general.order`,
`widget.rows`. A catalog holds tabs or plain settings, never both.

The `SettingsTypes` declaration types every call, so a misspelled key or a string for a toggle fails
to type-check. Pass the same catalog to the config, which builds the window and adds the Settings
item to the app menu:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

import settingset from "./settings";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	settings: settingset,
});
```

## Read a value

`settings.get(key)` answers the stored value, or its default until the person changes it.
`settings.all()` answers every value, nested by tab. `settings.defaults(catalog)` answers the
declared defaults laid out the same way, for when a read fails, as it does outside the app:

```typescript {% title="app/services/badge.ts" %}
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

## Hand every request the settings

`settings.middleware(catalog)` reads every value once per request and publishes them as
`ctx.settings`, nested by tab, with the defaults outside the app or when the read fails. The
`Settings` context key holds the same values for `ctx.get(Settings)`:

```typescript {% title="app/initializers/router.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import { createRouter } from "remix/router";

import settingset from "~/config/settings";

export const webRouter = createRouter({
	middleware: [settings.middleware(settingset)],
});

webRouter.get("/", async (ctx) => {
	let notes = await ctx.notes.list({ order: ctx.settings.general.order });
	return Response.json(notes);
});
```

## Change and reset values

`settings.set(key, value)` stores a value and sends a `setting` event; storing the current value does
neither. `settings.reset(key)` returns one setting to its default, and `reset()` every setting,
sending an event for each one that changed:

```typescript {% title="app/http/controllers/settings-reset.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.settingsReset, async (ctx) => {
	let form = await ctx.request.formData();
	let reset =
		form.get("all") === "on"
			? await settings.reset()
			: await settings.reset("widget.rows");
	if (isFailure(reset)) return new Response(reset.error.message, { status: 400 });
	return Response.redirect(new URL("/", ctx.request.url), 303);
});
```

`set` fails with `not-found` for an undeclared key and `invalid` for a value of the wrong type,
outside a number's `min`, `max` or `step`, or not among a select's options.

## React to changes

Every change, from the window, a page's control or `set`, arrives as a `setting` event with its `key`
and new `value`, typed by key:

```typescript {% title="app/initializers/desktop.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as dock from "@sdxc/desktop/macos/dock";

import { countNotes } from "~/app/models/notes";

export function followBadgeSetting(signal: AbortSignal) {
	return on(
		"setting",
		async (event) => {
			if (event.key !== "general.badge") return;
			await dock.setBadge(event.value ? await countNotes() : null);
		},
		{ signal },
	);
}
```

## Open the Settings window

`settings.open(tab)` brings the Settings window forward on a tab, or on the tab last shown without
one, for a "Change in Settings" button. It fails with `not-found` when the app declares no settings
or no such tab:

```typescript {% title="app/http/controllers/open-settings.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.openSettings, async (ctx) => {
	let opened = await settings.open("widget");
	if (isFailure(opened)) return new Response(opened.error.message, { status: 404 });
	return Response.redirect(new URL("/", ctx.request.url), 303);
});
```

## Draw a route as native controls

A page route that answers HTML shows in a web view with your windows' cookies. A route that answers
`settings.view(tree)` draws as native controls built with `@sdxc/desktop/macos/ui`; the response
carries the `VIEW_TYPE` media type and `Cache-Control: no-store`. A form posts its fields to its
`action`, and the answer, or the page it redirects to, draws next:

```typescript {% title="app/http/controllers/settings-account.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import * as ui from "@sdxc/desktop/macos/ui";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.settingsAccount.index, async (ctx) => {
	let user = await ctx.account.current();
	return settings.view(
		ui.form("/settings/account", [
			ui.text("Account", { font: "headline" }),
			ui.field("name", { label: "Name", value: user.name }),
			ui.setting("general.badge"),
			ui.button("Save", { prominent: true }),
			ui.button("Sign out", { command: "signOut", role: "destructive" }),
		]),
	);
});
```

`ui.setting(key)` draws a declared setting's own control, which stores its value as the window does.
A button with `command` sends a `command` event with `source: "settings"` instead of posting.

## Failures

| Code          | What it means for you                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| `not-found`   | An undeclared key, or `open` with no settings or no such tab                                           |
| `invalid`     | `set` got a value of the wrong type, outside a number's range or step, or not among a select's options |
| `unavailable` | The code runs outside the app; use `settings.defaults(catalog)`                                        |

## Pattern: A setting that drives the Dock badge

Apply the badge setting at launch and whenever it changes, reading the stored value with the
declared default as a fallback.

```typescript {% title="app/initializers/badge.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as dock from "@sdxc/desktop/macos/dock";
import * as settings from "@sdxc/desktop/macos/settings";
import { isSuccess } from "@sdxc/result";

import { countNotes } from "~/app/models/notes";
import settingset from "~/config/settings";

async function applyBadge(show: boolean) {
	return dock.setBadge(show ? await countNotes() : null);
}

export async function keepBadge(signal: AbortSignal) {
	let stored = await settings.get("general.badge");
	await applyBadge(
		isSuccess(stored) ? stored.data : settings.defaults(settingset).general.badge,
	);
	on(
		"setting",
		(event) => {
			if (event.key === "general.badge") void applyBadge(event.value);
		},
		{ signal },
	);
}
```

## Pattern: A native form that saves to your database

With `settingsAccount: form("/settings/account")` in your routes, draw the page natively, save its
post, and redirect back so the window draws the page again with the stored values.

```typescript {% title="app/http/controllers/settings-account.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import * as ui from "@sdxc/desktop/macos/ui";
import { createController } from "remix/router";

import routes from "~/routes/web";

export default createController(routes.settingsAccount, {
	actions: {
		async index(ctx) {
			let user = await ctx.account.current();
			return settings.view(
				ui.form(routes.settingsAccount.action.href(), [
					ui.field("name", { label: "Name", value: user.name }),
					ui.field("email", { label: "Email", value: user.email }),
					ui.button("Save", { prominent: true }),
				]),
			);
		},
		async action(ctx) {
			let form = await ctx.request.formData();
			await ctx.account.update({
				name: String(form.get("name")),
				email: String(form.get("email")),
			});
			return Response.redirect(
				new URL(routes.settingsAccount.index.href(), ctx.request.url),
				303,
			);
		},
	},
});
```

## Where to go next

[Menus and commands](/pkg/desktop/guides/macos/menu), [The Dock tile](/pkg/desktop/guides/macos/dock) and
[Add a Settings window](/pkg/desktop/guides/settings-window).
