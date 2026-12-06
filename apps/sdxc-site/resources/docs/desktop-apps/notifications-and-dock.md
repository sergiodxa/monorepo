---
title: Notifications and the Dock badge
description: Ask for permission, post and schedule notifications with buttons and inline replies, handle what the user chose, and show counts, progress and attention on the Dock icon.
section:
    title: Desktop apps
    order: 4.8
order: 8
lastUpdated: 2026-12-06
outcomes:
    - "How to ask for notification permission once and post or schedule a notification"
    - "How to add buttons and a reply field, and act on the user's choice"
    - "How to show a count, a progress bar or a bounce on the Dock icon"
---

A Mac app speaks up in two places: Notification Center, for something the user should know now
or later, and its Dock icon, for a count or long-running work. This guide posts a "Note saved"
notification with a snooze button and an inline reply, and keeps the note count on the Dock.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Ask for permission

macOS asks the user once. `requestPermission()` shows the prompt the first time and answers the
standing permission on every later call, so ask right before the first notification the user
asked for:

```typescript {% title="app/services/notify.ts" %}
import { notifications } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";

export async function mayNotify(): Promise<boolean> {
	let permission = await notifications.permission();
	if (isSuccess(permission) && permission.data === "not-determined") {
		permission = await notifications.requestPermission();
	}
	return isSuccess(permission) && permission.data !== "denied";
}
```

The permission is `granted`, `denied`, `not-determined` or `provisional`, which delivers quietly to
Notification Center.

> [!NOTE]
> macOS asks only for an app signed with an Apple-issued identity, and `requestPermission` fails
> with `failed` for an ad-hoc signed build. The default build signs with your Apple Development
> certificate when the keychain has one.

## Post a notification with actions

`notifications.show()` posts a notification and answers its id. `data` comes back with every click,
each action is a button, and an action with `reply` is a text field:

```typescript {% title="app/services/notify.ts" %}
export async function notifySaved(note: { id: number; body: string }) {
	if (!(await mayNotify())) return;
	await notifications.show({
		title: "Note saved",
		body: note.body,
		data: { note: String(note.id) },
		threadId: "saved",
		actions: [
			{ id: "snooze", title: "Remind Me in 10 Minutes", background: true },
			{
				id: "add-line",
				title: "Add a Line",
				background: true,
				reply: { placeholder: "Another line", button: "Add" },
			},
		],
	});
}
```

`background: true` runs the action with the app left where it is, and `destructive: true` draws the
button in red. Reusing an `id` replaces the earlier notification, and `threadId` groups
notifications in Notification Center.

## Handle the user's choice

A click on the notification, a chosen action or a typed reply arrives as a `notification` event
with the notification's `data`. `action` is `null` for a click on the notification itself:

```typescript {% title="app/initializers/desktop.ts" %}
import { notifications, on } from "@sdxc/desktop/native";

import { appendLine } from "~/app/models/notes";

export function listenToDesktop(): () => void {
	return on("notification", async ({ action, data, reply }) => {
		if (action === "add-line" && reply)
			await appendLine(Number(data.note), reply);
		if (action === "snooze") {
			await notifications.show({
				title: "About your note",
				data,
				delaySeconds: 600,
			});
		}
	});
}
```

With `reportDismiss: true`, clearing the notification sends `action: "dismiss"` too.

## Schedule for later

`at` delivers a notification at a moment, as a `Date` or an ISO 8601 string, and `delaySeconds`
after a wait. `pending()` lists what is scheduled, `cancel(id)` withdraws one whether delivered or
not, and `cancelAll()` withdraws every scheduled one. `delivered()` and `removeDelivered(ids)`
manage what Notification Center still shows.

## Badge, bounce and progress on the Dock

```typescript {% title="app/services/dock.ts" %}
import { dock } from "@sdxc/desktop/native";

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
`setIcon(png)` replaces the Dock icon with a base64 PNG until the app quits.

To confirm an action without a notification, `sound.play("Glass")` plays a system sound and
`app.haptic()` taps a Force Touch trackpad.

## Test the notification flow

```typescript {% title="app/services/notify.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { notifySaved } from "~/app/services/notify";

test("asks once, then posts the notification", async () => {
	let native = stubNative({
		"notifications.permission": { value: "not-determined" },
		"notifications.requestPermission": { value: "granted" },
		"notifications.show": { value: "saved-1" },
	});

	await notifySaved({ id: 1, body: "Milk" });

	expect(native.calls.map((call) => call.method)).toEqual([
		"permission",
		"requestPermission",
		"show",
	]);
	native.restore();
});
```

## Where to go next

- [Widgets](/docs/desktop-apps/widgets) — the note count on the desktop, even while the app is
  closed.
- [Permissions and personal data](/docs/desktop-apps/permissions-and-personal-data) — the other
  resources macOS asks the user about.
- [Settings window](/docs/desktop-apps/settings-window) — a toggle for the notification above.
