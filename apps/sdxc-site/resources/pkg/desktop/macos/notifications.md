---
title: Notifications
description: Declare kinds of notification with buttons and reply fields, post, schedule, update and withdraw them, and answer what the person chose with a handler.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Notifications and Siri
    order: 4
order: 46
lastUpdated: 2026-12-07
outcomes:
    - "How to declare a notification kind with typed data, buttons and a reply field, and handle each response"
    - "How to post, schedule, update and withdraw a notification through its handle"
    - "How to post a plain notification and list what is scheduled or still shown"
---

The `notifications` module posts to Notification Center and answers what the person does with each
notification. You declare kinds of notification once, each with its data and buttons, give each kind
a handler, and a runner registers the buttons and routes every click, action, reply and dismissal to
that handler. This guide posts a reminder about a note with Mark Done, Snooze and Add a Line buttons.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Ask for permission

macOS asks the person once. `permissions.request("notifications")` shows the prompt while the
answer is still `prompt`, so ask right before the first notification the person asked for:

```typescript {% title="app/services/notify.ts" %}
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isSuccess } from "@sdxc/result";

export async function mayNotify(): Promise<boolean> {
	let permission = await permissions.query("notifications");
	if (isSuccess(permission) && permission.data === "prompt") {
		permission = await permissions.request("notifications");
	}
	return isSuccess(permission) && permission.data === "granted";
}
```

Notifications need no entry in the config's `permissions`. macOS asks only for an app signed with an
Apple-issued identity.

## Declare the kinds

`notifications.define()` names every kind after its key. `data` is a schema for what a notification
of that kind carries, each entry of `actions` is a button, and `dismiss: true` lets a dismissal
reach the handler:

```typescript {% title="app/notifications/index.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";
import * as s from "remix/data-schema";

export default notifications.define({
	reminder: {
		data: s.object({ note: s.string() }),
		actions: {
			done: { title: "Mark Done", background: true },
			snooze: { title: "Snooze 10 Minutes", background: true },
			addLine: {
				title: "Add a Line",
				background: true,
				reply: { placeholder: "Another line", button: "Add" },
			},
			discard: { title: "Delete Note", destructive: true },
		},
		dismiss: true,
	},
});
```

`background: true` runs the handler with the app left where it is, `destructive: true` draws the
button in red, and `reply` turns the button into a text field whose text arrives as `reply`.

## Handle each response

`notifications.createNotification(kind, handler)` binds a handler to one kind. It receives `type`
(`"click"`, `"action"` or `"dismiss"`), the `action` id, the typed `reply`, the notification's `id`,
and `data` already checked by the kind's schema. Returning a failed `Result` fails the response:

```typescript {% title="app/notifications/reminder.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";
import * as windows from "@sdxc/desktop/macos/windows";

import { appendLine, completeNote, deleteNote } from "~/app/models/notes";
import notificationset from "~/app/notifications";

export default notifications.createNotification(
	notificationset.reminder,
	async ({ type, action, reply, data }) => {
		if (type === "click") await windows.open(`/notes/${data.note}`);
		if (action === "done") await completeNote(data.note);
		if (action === "discard") await deleteNote(data.note);
		if (action === "addLine" && reply !== null)
			await appendLine(data.note, reply);
	},
);
```

## Listen with a runner

`notifications.createNotifications(catalog, { middleware })` creates the runner and `map()` binds
each handler; mapping a kind twice is a type error. `listen({ signal })` registers every kind's
buttons and answers responses until the signal aborts, the one that launched the app included:

```typescript {% title="app/initializers/notifications.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";

import notificationset from "~/app/notifications";
import reminder from "~/app/notifications/reminder";

export const notificationRunner = notifications
	.createNotifications(notificationset)
	.map(notificationset.reminder, reminder);

export async function listenToNotifications(signal: AbortSignal) {
	return notificationRunner.listen({ signal });
}
```

A handler that fails reaches `reportError`. Middleware works as it does for commands and hotkeys:
it publishes values with `context.set`, and augmenting `NotificationTypes` with
`NotificationRunnerContext<typeof notificationRunner>` types them in every handler.
`runner.invoke(kind, response)` runs a handler as a click would, for tests.

## Post a notification

`runner.show(kind, options)` posts a notification of one kind and answers a handle. `data` is
required when the kind declares a schema, and is checked before posting. Reusing an `id` replaces
the earlier notification, `group` threads notifications in Notification Center, `silent: true`
posts without the sound, and `at` delivers it later:

```typescript {% title="app/http/controllers/remind.ts" %}
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { notificationRunner } from "~/app/initializers/notifications";
import notificationset from "~/app/notifications";
import routes from "~/routes/web";

export default createAction(routes.remind, async (ctx) => {
	let form = await ctx.request.formData();
	let note = String(form.get("note"));
	let shown = await notificationRunner.show(notificationset.reminder, {
		id: `reminder-${note}`,
		title: "Your note",
		body: String(form.get("title")),
		group: "reminders",
		at: new Date(Date.now() + 60 * 60_000),
		data: { note },
	});
	if (isFailure(shown))
		return Response.json({ error: shown.error.code }, { status: 409 });
	return Response.redirect(new URL("/", ctx.request.url), 303);
});
```

A moment already past delivers the notification now. `show` fails with `denied` when the person
turned notifications off and `invalid` for data the schema rejects.

## Update or withdraw a notification

The handle's `update(fields)` changes the fields given and posts again under the same id: a
scheduled notification keeps its moment, and a shown one shows again. `dismiss()` withdraws it,
scheduled or shown. A `signal` given to `show` withdraws the notification when it aborts:

```typescript {% title="app/services/export.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";
import { isFailure } from "@sdxc/result";

export async function exportWithNotice(
	count: number,
	write: (signal: AbortSignal) => Promise<void>,
	signal: AbortSignal,
) {
	let shown = await notifications.show({
		title: "Exporting notes…",
		silent: true,
		signal,
	});
	if (isFailure(shown)) return shown;
	await write(signal);
	return shown.data.update({ title: `Exported ${count} notes`, silent: false });
}
```

`notifications.get(id)` answers a handle for an id from an earlier request or launch, and its
`update` fails with `not-found` once the notification is gone.

## Post a plain notification

`notifications.show(options)` posts a notification with no kind: no buttons and no handler, for a
message the person only reads. It answers the same handle.

## List and clear

`notifications.list()` answers the app's notifications still scheduled or listed in Notification
Center, scheduled first, each with `id`, `kind`, `title`, `subtitle`, `body`, its parsed `data`,
`at` for a scheduled one, and `delivered`. `notifications.dismiss(ids)` withdraws one id or a list,
and `dismiss()` every one of the app's:

```typescript {% title="app/services/reminders.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";
import { isFailure } from "@sdxc/result";

export async function cancelReminders(note: string) {
	let all = await notifications.list();
	if (isFailure(all)) return all;
	let ids = all.data
		.filter((entry) => entry.kind === "reminder" && !entry.delivered)
		.filter(
			(entry) => (entry.data as { note?: string } | undefined)?.note === note,
		)
		.map((entry) => entry.id);
	return notifications.dismiss(ids);
}
```

## Failures

| Code          | What it means for you                                                                  |
| ------------- | -------------------------------------------------------------------------------------- |
| `denied`      | The person turned notifications off; offer `permissions.openSettings("notifications")` |
| `invalid`     | The data failed the kind's schema                                                      |
| `not-found`   | `update` ran on a notification that is gone                                            |
| `aborted`     | The `signal` given to `show` was already aborted, so nothing was posted                |
| `failed`      | macOS refused the post, as it does for an ad-hoc signed build                          |
| `unavailable` | The code runs outside the app                                                          |

A response also fails with a plain `Error` when no handler is mapped to its kind, its data fails the
schema, or the handler fails.

## Pattern: Snooze a reminder

Post the same reminder again ten minutes later under the same id, so the snoozed notification
replaces the shown one.

```typescript {% title="app/notifications/reminder.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";
import { isFailure } from "@sdxc/result";

import notificationset from "~/app/notifications";

export default notifications.createNotification(
	notificationset.reminder,
	async ({ action, id, data }) => {
		if (action !== "snooze") return;
		let { notificationRunner } = await import("~/app/initializers/notifications");
		let shown = await notificationRunner.show(notificationset.reminder, {
			id,
			title: "Your note, again",
			at: new Date(Date.now() + 10 * 60_000),
			data,
		});
		if (isFailure(shown)) return shown;
	},
);
```

## Pattern: Progress that a cancel withdraws

Show a silent notification while a sync runs, update it as each batch lands, and let the request's
signal withdraw it when the person cancels.

```typescript {% title="app/http/controllers/sync.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.sync, async (ctx) => {
	let signal = ctx.request.signal;
	let shown = await notifications.show({
		id: "sync",
		title: "Syncing notes…",
		silent: true,
		signal,
	});
	if (isFailure(shown)) return new Response(shown.error.message, { status: 409 });
	let batches = await ctx.sync.batches();
	for (let [index, batch] of batches.entries()) {
		if (signal.aborted) return new Response(null, { status: 499 });
		await ctx.sync.push(batch);
		await shown.data.update({
			body: `${index + 1} of ${batches.length} batches`,
		});
	}
	await shown.data.update({ title: "Notes synced", body: "", silent: false });
	return new Response(null, { status: 204 });
});
```

## Where to go next

[The Dock tile](/pkg/desktop/guides/macos/dock), [Play sound cues](/pkg/desktop/guides/macos/sound) and
[Notifications and the Dock badge](/pkg/desktop/guides/notifications-and-dock).
