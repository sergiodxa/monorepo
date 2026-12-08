---
title: Notifications and the Dock badge
description: Ask for permission, declare kinds of notification with buttons and inline replies, post, schedule and update them, handle what the user chose, and show counts, progress and attention on the Dock icon.
section:
    title: Desktop apps
    order: 4.8
order: 8
lastUpdated: 2026-12-07
outcomes:
    - "How to ask for notification permission once and post, schedule or update a notification"
    - "How to declare a kind with buttons and a reply field, and handle the user's choice"
    - "How to show a count, a progress bar or a bounce on the Dock icon"
---

A Mac app speaks up in two places: Notification Center, for something the user should know now
or later, and its Dock icon, for a count or long-running work. This guide posts a "Note saved"
notification with a snooze button and an inline reply, and keeps the note count on the Dock.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Ask for permission

macOS asks the user once. `permissions.query("notifications")` reads where the app stands
without asking, and `permissions.request("notifications")` shows the prompt while it is still at
`prompt`, so ask right before the first notification the user asked for:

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

Both answer `granted`, `denied` or `prompt`. `permissions.openSettings("notifications")` opens the
pane where the user turns them back on.

> [!NOTE]
> macOS asks only for an app signed with an Apple-issued identity, and the request fails with
> `failed` for an ad-hoc signed build. The default build signs with your Apple Development
> certificate when the keychain has one.

## Declare the kinds of notification

A kind is a notification the app posts with the same buttons: its `data` schema checks what each
one carries, each entry of `actions` is a button, and an action with `reply` is a text field.
`notifications.define()` names every kind after its key:

```typescript {% title="app/notifications/index.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";
import * as s from "remix/data-schema";

export default notifications.define({
	saved: {
		data: s.object({ note: s.number() }),
		actions: {
			snooze: { title: "Remind Me in 10 Minutes", background: true },
			addLine: {
				title: "Add a Line",
				background: true,
				reply: { placeholder: "Another line", button: "Add" },
			},
		},
		dismiss: true,
	},
});
```

`background: true` runs the action with the app left where it is, and `destructive: true` draws the
button in red. With `dismiss: true`, clearing a notification of that kind reaches its handler too.

## Handle the user's choice

`createNotification()` binds a handler to one kind. It receives `type` (`"click"`, `"action"` or
`"dismiss"`), the chosen `action` id, the typed `reply` and the notification's `data`, parsed by the
kind's schema:

```typescript {% title="app/notifications/saved.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";
import * as windows from "@sdxc/desktop/macos/windows";

import { appendLine } from "~/app/models/notes";
import notificationset from "~/app/notifications";

export default notifications.createNotification(
	notificationset.saved,
	async ({ type, action, reply, data }) => {
		if (type === "click") await windows.open(`/notes/${data.note}`);
		if (action === "addLine" && reply) await appendLine(data.note, reply);
		if (action === "snooze") {
			let { notificationRunner } =
				await import("~/app/initializers/notifications");
			await notificationRunner.show(notificationset.saved, {
				title: "About your note",
				data,
				at: new Date(Date.now() + 600_000),
			});
		}
	},
);
```

The runner maps each kind to its handler. `listen({ signal })` registers the buttons and answers
every response until the signal aborts, the one that launched the app included:

```typescript {% title="app/initializers/notifications.ts" %}
import * as notifications from "@sdxc/desktop/macos/notifications";

import notificationset from "~/app/notifications";
import saved from "~/app/notifications/saved";

export const notificationRunner = notifications
	.createNotifications(notificationset)
	.map(notificationset.saved, saved);
```

```typescript {% title="app/initializers/desktop.ts" %}
import { notificationRunner } from "~/app/initializers/notifications";

export async function listenToDesktop(signal: AbortSignal): Promise<void> {
	await notificationRunner.listen({ signal });
}
```

A handler that fails reaches `reportError`. `createNotifications(catalog, { middleware })` runs
middleware before every handler, so a handler can read what it publishes with `get`.

## Post a notification

`runner.show()` posts a notification of one kind and answers a handle. Reusing an `id` replaces the
earlier notification, `group` groups notifications in Notification Center, and `silent: true`
posts without the sound:

```typescript {% title="app/services/notify.ts" %}
import { notificationRunner } from "~/app/initializers/notifications";
import notificationset from "~/app/notifications";

export async function notifySaved(note: { id: number; body: string }) {
	if (!(await mayNotify())) return;
	await notificationRunner.show(notificationset.saved, {
		id: `note-${note.id}`,
		title: "Note saved",
		body: note.body,
		group: "saved",
		data: { note: note.id },
	});
}
```

`show` fails with `denied` when the user turned notifications off and `invalid` for data the
kind's schema rejects. `notifications.show({ title })` posts a plain notification with no kind, no
buttons and no handler.

## Update a notification as work runs

The handle `show` answers changes the notification in place, and its `signal` withdraws it when
the work is cancelled:

```typescript {% title="app/services/export.ts" %}
import { isFailure } from "@sdxc/result";

import { notificationRunner } from "~/app/initializers/notifications";
import notificationset from "~/app/notifications";

export async function exportNotes(count: number, signal: AbortSignal) {
	let shown = await notificationRunner.show(notificationset.saved, {
		title: "Exporting notes…",
		silent: true,
		data: { note: 0 },
		signal,
	});
	if (isFailure(shown)) return;
	await writeExport(signal);
	await shown.data.update({ title: `Exported ${count} notes`, silent: false });
}
```

`notifications.get(id)` answers the same handle for an id from an earlier request or launch, and
its `update()` fails with `not-found` once the notification is gone.

## Schedule for later

`at` delivers a notification at a `Date`. `notifications.list()` answers what is scheduled or still
in Notification Center, each entry with `delivered`, `dismiss(id)` withdraws one whether delivered
or not, and `dismiss()` withdraws every one of the app's.

## Badge, bounce and progress on the Dock

```typescript {% title="app/services/dock.ts" %}
import * as dock from "@sdxc/desktop/macos/dock";

export async function showCount(count: number): Promise<void> {
	await dock.setBadge(count);
}

export async function importWithProgress(
	paths: string[],
	read: (path: string) => Promise<void>,
) {
	for (let [index, path] of paths.entries()) {
		await dock.setProgress(index / paths.length);
		await read(path);
	}
	await dock.setProgress(null);
	await dock.bounce();
}
```

`setBadge` shows a number or a short label, and `0`, `""` or `null` clears it. `setProgress` draws
a bar filled from 0 to 1 over the icon until `null` restores it. `bounce()` asks for attention once
while the app is in the background, or until it becomes active with `{ critical: true }`.
`setIcon(image)` replaces the Dock icon until the app quits, taking bytes, a `Blob`, a
`Response` or a `files.file()` handle, and `null` restores the bundle's icon. `setMenu(items)`
replaces the Dock menu; [The Dock tile](/pkg/desktop/guides/macos/dock) covers both.

To confirm an action without a notification, `sound.play("Glass")` plays a system sound and
`app.haptic()` taps a Force Touch trackpad. `sound.beep()` plays the user's alert sound for an
action the app refused, and `sound.play(name, { signal })` stops a longer sound when the signal
aborts.

## Test the notification flow

Stub the permission and the post, and run a handler with `runner.invoke()` the way a click would:

```typescript {% title="app/services/notify.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import { notificationRunner } from "~/app/initializers/notifications";
import notificationset from "~/app/notifications";
import { notifySaved } from "~/app/services/notify";

test("asks once, then posts the notification", async () => {
	let native = stubNative({
		"permissions.query": { value: "prompt" },
		"permissions.request": { value: "granted" },
		"notifications.register": {},
		"notifications.show": { value: "note-1" },
	});

	await notifySaved({ id: 1, body: "Milk" });

	expect(native.calls.map((call) => `${call.module}.${call.method}`)).toEqual([
		"permissions.query",
		"permissions.request",
		"notifications.register",
		"notifications.show",
	]);
	native.restore();
});

test("snooze posts the notification again later", async () => {
	let native = stubNative({
		"notifications.register": {},
		"notifications.show": { value: "note-1" },
	});

	let outcome = await notificationRunner.invoke(notificationset.saved, {
		type: "action",
		action: "snooze",
		reply: null,
		data: { note: 1 },
	});

	expect(isSuccess(outcome)).toBe(true);
	expect(native.calls.some((call) => call.method === "show")).toBe(true);
	native.restore();
});
```

## Where to go next

- [Widgets](/pkg/desktop/guides/widgets) — the note count on the desktop, even while the app is
  closed.
- [Permissions and personal data](/pkg/desktop/guides/permissions-and-personal-data) — the other
  resources macOS asks the user about.
- [Settings window](/pkg/desktop/guides/settings-window) — a toggle for the notification above.
