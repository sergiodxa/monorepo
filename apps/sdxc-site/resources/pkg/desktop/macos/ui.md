---
title: Build native views from JSON
description: Build view trees the app draws as SwiftUI, for widgets and for native Settings pages with forms, toggles and buttons.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 55
lastUpdated: 2026-12-07
outcomes:
    - "How to lay out text, symbols, gauges and dates in a view tree"
    - "How to style a node and link it to an app path"
    - "How to build a native Settings page whose form posts to your router"
---

`@sdxc/desktop/macos/ui` builds view trees: plain JSON nodes the host draws as SwiftUI. Widgets show
the display nodes, and Settings pages also take input nodes that post forms, send commands and edit
settings. This guide builds a streak widget and an Account page in the Settings window.

```bash
npm add @sdxc/desktop @sdxc/result
```

The builders only return objects, so they need no config, no permission and no `Result`. The call
that draws the tree, `widgets.set()` or `settings.view()`, checks it.

## Lay out with stacks

`ui.vstack()` lays children top to bottom, `ui.hstack()` leading to trailing, and `ui.zstack()`
layers them back to front. Each takes `align` and `spacing`, and `ui.spacer()` pushes its siblings
apart:

```typescript {% title="app/services/streak-view.ts" %}
import * as ui from "@sdxc/desktop/macos/ui";

export function streakView(days: number) {
	return ui.vstack(
		[
			ui.image({ symbol: "flame.fill" }, { color: "orange", size: 22 }),
			ui.spacer(),
			ui.text(String(days), {
				font: "largeTitle",
				design: "rounded",
				weight: "bold",
			}),
			ui.text(days === 1 ? "day streak" : "days streak", {
				font: "caption",
				color: "secondary",
			}),
		],
		{
			align: "leading",
			spacing: 2,
			frame: { maxWidth: "infinity", maxHeight: "infinity", align: "leading" },
		},
	);
}
```

## Show text, images, gauges and dates

| Builder                         | Draws                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------- |
| `ui.text(text, style)`          | Text in a system `font` or a point `size`, with `weight`, `design`, `lineLimit` and `align` |
| `ui.image({ symbol }, options)` | An SF Symbol sized like text; `{ image }` names a widget's bundled image                    |
| `ui.gauge(value, options)`      | A value from 0 to 1 as a `ring` or a `bar`, with an optional `label`                        |
| `ui.date(date, { style })`      | A moment macOS keeps current: `relative`, `timer`, `time` or `date`                         |
| `ui.divider()`                  | A thin line between siblings                                                                |
| `ui.spacer({ min })`            | Space that grows to push its siblings apart                                                 |

A `date` node keeps ticking without another update, so a countdown stays right in a widget:

```typescript {% title="app/services/meeting-view.ts" %}
import * as ui from "@sdxc/desktop/macos/ui";

export function nextMeetingView(meeting: { title: string; startsAt: Date }) {
	return ui.hstack(
		[
			ui.image({ symbol: "calendar" }, { color: "red" }),
			ui.vstack(
				[
					ui.text(meeting.title, { font: "headline", lineLimit: 1 }),
					ui.date(meeting.startsAt, {
						style: "relative",
						font: "caption",
						color: "secondary",
					}),
				],
				{ align: "leading" },
			),
		],
		{ spacing: 8 },
	);
}
```

## Style a node

Every node takes `padding`, `color`, `background`, `frame`, `opacity` and `href`. `color` paints
text, symbols and gauges and passes to children. A color is a system color name, `#rgb`, `#rrggbb`
or `#rrggbbaa`, sRGB channels, a `Color` from `@sdxc/color`, or `{ light, dark }`. `href` is the app
path a click opens: a widget opens it in the app (medium and large sizes), a Settings pane shows it
in place:

```typescript {% title="app/services/streak-view.ts" %}
ui.text("See your notes", {
	font: "callout",
	color: { light: "#9a3412", dark: "orange" },
	background: { light: "#ffedd5", dark: "#431407" },
	padding: 6,
	href: "/notes",
});
```

## Build a Settings page

A Settings page declared with `settings.page({ href })` shows one of your routes. A route answering
`settings.view(tree)` draws the tree as native controls. `ui.form(action, children)` posts its fields
to `action` when a button inside is clicked, and the answer, or the page it redirects to, draws next:

```typescript {% title="app/http/controllers/settings-account.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import * as ui from "@sdxc/desktop/macos/ui";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.settingsAccount, async (ctx) => {
	let user = await ctx.users.current();
	return settings.view(
		ui.form(routes.settingsAccount.href(), [
			ui.text("Account", { font: "headline" }),
			ui.field("name", { label: "Name", value: user.name }),
			ui.field("token", {
				label: "API token",
				secure: true,
				placeholder: "Paste a token",
			}),
			ui.toggle("digest", {
				label: "Email me a weekly digest",
				value: user.digest,
			}),
			ui.picker("theme", {
				label: "Theme",
				value: user.theme,
				options: [
					{ value: "system", label: "Match the system" },
					{ value: "light", label: "Light" },
					{ value: "dark", label: "Dark" },
				],
			}),
			ui.setting("general.badge"),
			ui.button("Save", { prominent: true }),
			ui.button("Sign out", { command: "sign-out", role: "destructive" }),
		]),
	);
});
```

| Builder                     | Posts or does                                                                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `ui.field(name, options)`   | Its text under `name`; `secure` hides what is typed                                                                                 |
| `ui.toggle(name, options)`  | `on` under `name` while on, and nothing while off                                                                                   |
| `ui.picker(name, options)`  | The chosen option's `value` under `name`                                                                                            |
| `ui.button(label, options)` | Posts the form, adding `name=value` when given; `command` sends a `command` event with `source: "settings"`; `href` shows that path |
| `ui.setting(key)`           | A declared setting's own control, which stores its value as the window does                                                         |

Form posts reach your router with the app's `Origin`, so the same session and CSRF middleware apply.

## Failures

The builders cannot fail. The call that draws a tree reports what it cannot draw:

| Where           | Code or result | Means                                                             |
| --------------- | -------------- | ----------------------------------------------------------------- |
| `widgets.set()` | `invalid`      | A node, color or image key the widget cannot draw                 |
| A Settings page | An error page  | The tree names an undeclared setting or an action outside the app |

## Pattern: A storage meter in Settings

A Settings page can show state the page computes, such as how much space the library uses, beside a
button that frees it. The form posts to the `clear` route, which cleans up and draws the page again:

```typescript {% title="app/http/controllers/settings-storage.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import * as ui from "@sdxc/desktop/macos/ui";
import { createController } from "remix/router";

import { clearCache, libraryUsage } from "~/app/models/library";
import routes from "~/routes/web";

const QUOTA = 2 * 1024 ** 3;

async function page(signal: AbortSignal): Promise<Response> {
	let usage = await libraryUsage({ signal });
	let gigabytes = (usage.bytes / 1024 ** 3).toFixed(1);
	return settings.view(
		ui.form(routes.settingsStorage.clear.href(), [
			ui.text("Storage", { font: "headline" }),
			ui.gauge(usage.bytes / QUOTA, {
				style: "bar",
				label: `${gigabytes} GB of 2 GB`,
				color: usage.bytes > QUOTA * 0.9 ? "red" : "blue",
			}),
			ui.text(`${usage.cachedFiles} cached attachments`, {
				font: "caption",
				color: "secondary",
			}),
			ui.button("Clear cache", { role: "destructive" }),
		]),
	);
}

export default createController(routes.settingsStorage, {
	actions: {
		async index(ctx) {
			return page(ctx.request.signal);
		},
		async clear(ctx) {
			await clearCache({ signal: ctx.request.signal });
			return page(ctx.request.signal);
		},
	},
});
```

## Pattern: One tree per widget size

A widget's `set` takes one tree per size, and a size without its own draws the nearest smaller one:

```typescript {% title="app/services/inbox-widget.ts" %}
import * as ui from "@sdxc/desktop/macos/ui";
import * as widgets from "@sdxc/desktop/macos/widgets";
import { isFailure } from "@sdxc/result";

import widgetset from "~/app/widgets";

export async function showInbox(
	items: { id: string; title: string }[],
): Promise<void> {
	let count = ui.text(String(items.length), {
		font: "largeTitle",
		design: "rounded",
	});
	let result = await widgets.set(widgetset.inbox, {
		small: ui.vstack(
			[ui.image({ symbol: "tray.full" }), count, ui.text("to file")],
			{
				align: "leading",
			},
		),
		medium: ui.vstack(
			[
				ui.hstack([
					ui.text("Inbox", { font: "headline" }),
					ui.spacer(),
					count,
				]),
				ui.divider(),
				...items.slice(0, 3).map((item) =>
					ui.text(item.title, {
						lineLimit: 1,
						href: `/inbox/${item.id}`,
					}),
				),
			],
			{ align: "leading", spacing: 4 },
		),
	});
	if (isFailure(result)) await widgets.delete(widgetset.inbox);
}
```

## Where to go next

[Show your app in a widget](/pkg/desktop/guides/macos/widgets) and
[Settings window](/pkg/desktop/guides/settings-window).
