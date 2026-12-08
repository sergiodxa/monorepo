---
title: Check and request permissions
description: Read, ask for and follow the app's access to the camera, location, contacts and every other protected resource, alone or as a feature's set.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 22
lastUpdated: 2026-12-07
outcomes:
    - "How to declare a protected resource and read or request the app's access to it"
    - "How to send the user to the right System Settings pane and follow their choice there"
    - "How to declare everything a feature needs and ask for it in one call"
---

`@sdxc/desktop/macos/permissions` is shaped like the web's `navigator.permissions`: `query` reads
where the app stands, `request` shows the system prompt, `watch` follows a kind as it changes, and
`openSettings` opens its System Settings pane. This guide builds the onboarding step of a recorder
that needs the microphone and would like screen recording.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the resources

Each protected resource needs a reason in the config's `permissions`, written as the end of a
sentence about your app. The build writes it into `Info.plist`, where macOS shows it in the prompt:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Recorder",
	identifier: "com.example.recorder",
	permissions: {
		microphone: "Record your voice notes.",
		location: "Tag recordings with where you made them.",
	},
});
```

The kinds you can declare are `camera`, `microphone`, `location`, `contacts`, `calendars`,
`reminders`, `photos`, `bluetooth`, `speechRecognition` and `appleMusic` (which also needs the
`musickit` capability). `notifications`, `screenRecording`, `accessibility` and `fullDiskAccess`
need no declaration: the user grants them alone.

## Read where the app stands

`permissions.query(kind)` answers without asking: `granted`, `denied`, `prompt` (asking shows the
system prompt) or `restricted` (parental controls or a managed Mac, which the user cannot lift). A
kind the config leaves out answers `denied`:

```typescript {% title="app/http/controllers/onboarding.tsx" %}
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.onboarding, async () => {
	let microphone = await permissions.query("microphone");
	if (isFailure(microphone))
		return new Response(microphone.error.message, { status: 500 });
	return Response.json({ microphone: microphone.data });
});
```

Screen recording, accessibility and Full Disk Access answer only `granted` or `denied`.

## Ask for a permission

`permissions.request(kind)` shows the system prompt for a kind at `prompt` and answers the state
the user leaves it in. After a refusal macOS never asks again, so open the pane where the user can
change their mind with `permissions.openSettings(kind)`:

```typescript {% title="app/http/controllers/allow-microphone.ts" %}
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.allowMicrophone, async () => {
	let state = await permissions.request("microphone");
	if (isFailure(state)) return new Response(state.error.message, { status: 500 });
	if (state.data === "denied") await permissions.openSettings("microphone");
	return Response.json({ microphone: state.data });
});
```

Screen recording and accessibility answer before the user decides in System Settings, so follow
them with `watch`; screen recording applies after a relaunch. Full Disk Access is granted only in
System Settings: `request` fails with `unsupported` for it, and `openSettings` is the way there.

## Follow a permission

`permissions.watch(kind, { signal })` yields the state now, then again each time it changes. It
reads whenever the app becomes active, which is when the user comes back from System Settings, and
ends when the signal aborts:

```typescript {% title="app/services/accessibility.ts" %}
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isFailure } from "@sdxc/result";

export async function waitForAccessibility(signal: AbortSignal): Promise<boolean> {
	let watched = await permissions.watch("accessibility", { signal });
	if (isFailure(watched)) return false;
	for await (let state of watched.data) {
		if (state === "granted") return true;
	}
	return false;
}
```

Leaving the loop ends the watch. A read that fails after the first one throws its `NativeError`
out of the loop.

## Declare what a feature needs

`permissions.define(needs)` names each kind a feature uses as `required` or `optional`. Its
`query()`, `request()` and `watch()` answer a report: `states` for every kind, `ready` when every
required kind is granted, and `missing`, the required kinds still short of `granted`:

```typescript {% title="app/services/recorder.ts" %}
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isSuccess } from "@sdxc/result";

export const RECORDER = permissions.define({
	microphone: "required",
	screenRecording: "optional",
});

export async function canRecord(): Promise<boolean> {
	let report = await RECORDER.request();
	return isSuccess(report) && report.data.ready;
}
```

`request()` asks for each kind still at `prompt`, one prompt at a time in declaration order, and
fails with the first kind that fails. `needs` is a plain object, so it can come from JSON.

## Failures

| Code          | What it means for you                                                          |
| ------------- | ------------------------------------------------------------------------------ |
| `undeclared`  | `request` for a kind the config leaves out, or `appleMusic` without `musickit` |
| `unsupported` | `request("fullDiskAccess")`; open its settings pane instead                    |
| `failed`      | `openSettings` could not open the pane                                         |
| `unavailable` | The code runs outside the app, such as in a test or a browser                  |

A refusal comes back as a state: `query` and `request` answer `denied`.

## Pattern: An onboarding page that updates itself

Stream the feature's report to the page as server-sent events, so the checklist ticks itself off
when the user comes back from System Settings:

```typescript {% title="app/http/controllers/onboarding-events.ts" %}
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

const RECORDER = permissions.define({
	microphone: "required",
	location: "optional",
	screenRecording: "optional",
});

export default createAction(routes.onboardingEvents, async ({ request }) => {
	let watched = await RECORDER.watch({ signal: request.signal });
	if (isFailure(watched))
		return new Response(watched.error.message, { status: 500 });
	let reports = watched.data;
	let encoder = new TextEncoder();
	let body = new ReadableStream<Uint8Array>({
		async start(controller) {
			for await (let report of reports) {
				let data = JSON.stringify({
					ready: report.ready,
					missing: report.missing,
				});
				controller.enqueue(encoder.encode(`data: ${data}\n\n`));
			}
			controller.close();
		},
	});
	return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
});
```

## Pattern: One button that asks or opens System Settings

A single "Allow" button should show the prompt the first time and the settings pane after a
refusal. Branch on the state `query` answers:

```typescript {% title="app/services/allow.ts" %}
import type {
	PermissionKind,
	PermissionState,
} from "@sdxc/desktop/macos/permissions";
import type { Result } from "@sdxc/result";

import * as permissions from "@sdxc/desktop/macos/permissions";
import { isFailure } from "@sdxc/result";

export async function allow(
	kind: PermissionKind,
): Promise<Result<PermissionState, Error>> {
	let current = await permissions.query(kind);
	if (isFailure(current)) return current;
	if (current.data === "prompt") return permissions.request(kind);
	if (current.data === "denied") {
		let opened = await permissions.openSettings(kind);
		if (isFailure(opened)) return opened;
	}
	return current;
}
```

## Where to go next

The modules behind each kind ask on first use: [contacts](/pkg/desktop/guides/macos/contacts),
[calendars and reminders](/pkg/desktop/guides/macos/calendar), [location](/pkg/desktop/guides/macos/location) and
[Bluetooth](/pkg/desktop/guides/macos/bluetooth). [Permissions and personal
data](/pkg/desktop/guides/permissions-and-personal-data) shows them together.
