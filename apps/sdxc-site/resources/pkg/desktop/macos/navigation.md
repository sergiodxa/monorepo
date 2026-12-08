---
title: Navigate between sections and sheets
description: Drive a window's native sidebar or toolbar tabs from your server, open a page in a sheet that answers a value, and badge a section.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 41
lastUpdated: 2026-12-07
outcomes:
    - "How to declare a window's sections and the path rules that send links to a tab or a sheet"
    - "How to select a tab, visit a path and go back or forward from a route handler"
    - "How to open a sheet that answers a value, and badge a section with a count"
---

With `window.navigation` in the config, a window gets native sections: a source list or toolbar
tabs, each tab its own page with its own Back and Forward history, and sheets that slide over it.
The `navigation` module drives them from your server. This guide builds a mail app with Inbox and
Archive sections and a compose sheet that tells the inbox whether the message went out.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the sections

`window.navigation` lists the tabs in order, each with a label, an SF Symbol and the page it opens
on first. `paths` decides where a link or form opens, the first matching rule winning, and a path
no rule matches pushes onto the current tab:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Mail",
	identifier: "com.example.mail",
	window: {
		navigation: {
			style: "sidebar",
			unloadAfter: "10 minutes",
			tabs: {
				inbox: { label: "Inbox", symbol: "tray", href: "/inbox" },
				archive: { label: "Archive", symbol: "archivebox", href: "/archive" },
			},
			paths: [
				{ match: "/archive/*", open: "tab:archive" },
				{ match: "/compose", open: "sheet", width: 560, height: 420 },
				{ match: "/settings/account", open: "settings" },
			],
		},
	},
});
```

`style: "tabs"` puts the sections in the toolbar and turns window tabbing off. A rule's `open` is
`push`, `replace`, `sheet`, `settings`, `window` or `tab:<key>`. `data-mac-open` on a link or form
overrides the rules for that element:

```tsx {% title="resources/views/message-row.tsx" %}
<a href={`/messages/${message.id}`} data-mac-open="window">
	{message.subject}
</a>
```

A background tab idle for `unloadAfter` frees its page and reloads with its history the next time
it is selected; `false` keeps every loaded tab.

## Type the tab keys

Name your tabs once, and every call that takes a tab key checks it, so `select("archiv")` fails to
type-check:

```typescript {% title="app/types/navigation.ts" %}
declare module "@sdxc/desktop/macos/navigation" {
	interface NavigationTypes {
		tabs: "inbox" | "archive";
	}
}

export {};
```

## Read the tabs

`navigation.tab()` answers the tab the calling view belongs to, and `tabs()` every tab of the
window in the config's order, loaded or not. Each `TabInfo` carries its `window` id, `key`, `path`,
`title`, `canGoBack`, `canGoForward` and whether it is `loaded`:

```typescript {% title="app/http/controllers/toolbar.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.toolbar, async () => {
	let current = await navigation.tab();
	if (isFailure(current)) return Response.json({ canGoBack: false, tab: null });
	return Response.json({
		canGoBack: current.data.canGoBack,
		tab: current.data.key,
	});
});
```

During a request a call acts on the view that sent it; anywhere else it acts on the key window's
selected tab. `{ window }` with an `AppWindow` from the `windows` module points any call at
another window.

## Select a tab and visit a path

`navigation.select(key)` shows a tab with its page and history kept; a tab shown for the first time
opens on its `href`. `visit(path)` opens a path where the rules send it, from the calling view:
`tab` and `open` override the rules, and `replace` replaces the history entry instead of adding
one:

```typescript {% title="app/http/controllers/archive-message.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.archiveMessage, async (ctx) => {
	let form = await ctx.request.formData();
	let id = String(form.get("message"));
	await ctx.messages.archive(id);
	let shown = await navigation.visit(`/archive/${id}`, { tab: "archive" });
	if (isFailure(shown))
		return Response.redirect(new URL(`/archive/${id}`, ctx.request.url), 303);
	return new Response(null, { status: 204 });
});
```

`select` fails with `not-found` for an unknown tab, and `visit` with `invalid` for a path without a
leading `/`.

## Go back and forward

`navigation.back()` and `forward()` move through the calling view's history and answer `false` when
there is nowhere to go:

```typescript {% title="app/http/controllers/back.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.back, async (ctx) => {
	let moved = await navigation.back();
	if (isSuccess(moved) && moved.data) return new Response(null, { status: 204 });
	return Response.redirect(new URL("/inbox", ctx.request.url), 303);
});
```

## Open a sheet that answers a value

`navigation.sheet<Value>(path, options)` opens the path in a sheet on the calling view's window and
resolves with the value the sheet's page passes to `dismiss`. `width` and `height` replace the
rule's size and go together, and `signal` closes the sheet:

```typescript {% title="app/http/controllers/compose-button.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.composeButton, async (ctx) => {
	let result = await navigation.sheet<{ sent: boolean }>("/compose", {
		signal: ctx.request.signal,
	});
	if (isFailure(result))
		return Response.json({ sent: false, reason: result.error.code });
	return Response.json(result.data);
});
```

The action handling the sheet's form calls `dismiss(value)`, which closes the sheet the request
came from and resolves its opener:

```typescript {% title="app/http/controllers/compose.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.compose, async (ctx) => {
	let form = await ctx.request.formData();
	await ctx.mailer.send(String(form.get("to")), String(form.get("body")));
	let closed = await navigation.dismiss({ sent: true });
	if (isFailure(closed))
		return Response.redirect(new URL("/inbox", ctx.request.url), 303);
	return new Response(null, { status: 204 });
});
```

`sheet` fails with `cancelled` when the person presses Esc, `aborted` when the signal closes it,
and `busy` while the view already has a sheet open. `dismiss` fails with `not-found` outside a
sheet. A sheet opened by a path rule or `visit` returns nothing to anyone.

## Badge a section

`navigation.setBadge(key, value)` shows a number or short text on a tab in every window, and `null`
clears it:

```typescript {% title="app/services/badges.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";

export async function showUnread(unread: number) {
	return navigation.setBadge("inbox", unread === 0 ? null : unread);
}
```

## Follow navigation

`navigation.on(state, listener, options)` calls the listener with each event in `state`: `select`
when a tab is shown, `visit` when a tab or sheet lands on a path (client navigations included), and
`unload` when a background tab's page was freed. Each event carries `window`, `tab` (`null` for a
sheet) and `path`, and the call answers a function that stops listening:

```typescript {% title="app/initializers/desktop.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";

export function trackSections(
	signal: AbortSignal,
	log: (tab: string, path: string) => void,
) {
	return navigation.on(
		"visit",
		({ tab, path }) => {
			if (tab !== null) log(tab, path);
		},
		{ signal },
	);
}
```

## Failures

| Code          | What it means for you                                         |
| ------------- | ------------------------------------------------------------- |
| `invalid`     | `visit` or `sheet` got a path without a leading `/`           |
| `not-found`   | An unknown tab key, or `dismiss` called outside a sheet       |
| `cancelled`   | The person closed the sheet with Esc; treat it as "no change" |
| `aborted`     | The `signal` given to `sheet` closed it                       |
| `busy`        | The calling view already has a sheet open                     |
| `unavailable` | The code runs outside the app; fall back to a redirect        |

## Pattern: Confirm a destructive change in a sheet

Open a confirmation page as a sheet from the delete action, and delete only when the sheet says so.

```typescript {% title="app/http/controllers/delete-message.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

interface Confirmation {
	confirmed: boolean;
}

export default createAction(routes.deleteMessage, async (ctx) => {
	let form = await ctx.request.formData();
	let id = String(form.get("message"));
	let answer = await navigation.sheet<Confirmation>(
		`/messages/${id}/confirm-delete`,
		{
			width: 420,
			height: 180,
			signal: ctx.request.signal,
		},
	);
	if (isFailure(answer) || !answer.data.confirmed)
		return new Response(null, { status: 204 });
	await ctx.messages.delete(id);
	await navigation.visit("/inbox", { tab: "inbox", replace: true });
	return new Response(null, { status: 204 });
});
```

```typescript {% title="app/http/controllers/confirm-delete.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.confirmDelete, async (ctx) => {
	let form = await ctx.request.formData();
	await navigation.dismiss({ confirmed: form.get("intent") === "delete" });
	return new Response(null, { status: 204 });
});
```

## Pattern: Keep the unread badge current

Recount when the inbox section is shown or visited, so the badge follows what the person reads.

```typescript {% title="app/initializers/badges.ts" %}
import * as navigation from "@sdxc/desktop/macos/navigation";

import { countUnread } from "~/app/models/messages";

export function keepUnreadBadge(signal: AbortSignal) {
	let refresh = async () => {
		let unread = await countUnread();
		await navigation.setBadge("inbox", unread === 0 ? null : unread);
	};
	let onInbox = ({ tab }: navigation.NavigationEvent) => {
		if (tab === "inbox") void refresh();
	};
	void refresh();
	navigation.on("visit", onInbox, { signal });
	navigation.on("select", onInbox, { signal });
}
```

## Where to go next

[Open and control windows](/pkg/desktop/guides/macos/windows),
[Windows and tabs](/pkg/desktop/guides/windows-and-tabs) and
[Settings](/pkg/desktop/guides/macos/settings).
