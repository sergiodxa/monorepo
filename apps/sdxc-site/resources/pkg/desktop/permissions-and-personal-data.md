---
title: Permissions and personal data
description: Declare the protected resources the app uses with the reason macOS shows, then use the camera in a page and read location, contacts, calendars, reminders, speech and Bluetooth from the server.
section:
    title: Desktop apps
    order: 4.8
order: 12
lastUpdated: 2026-12-07
outcomes:
    - "How to declare a permission and the reason macOS shows when it asks"
    - "How to check, request and send the user to System Settings for each permission, alone or as a feature's set"
    - "What the location, contacts, calendar, speech and Bluetooth modules answer"
---

macOS asks the user before an app reaches the camera, the microphone, their location or their
contacts, and it shows the reason the app gives. With `@sdxc/desktop` you declare each resource and
its reason once; the build writes the `Info.plist` usage strings and entitlements, and the modules
that reach the data ask on first use.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare what the app uses

`permissions` names each protected resource with the reason, written as the end of a sentence
about your app:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	permissions: {
		camera: "Attach a photo to a note.",
		microphone: "Dictate a note.",
		location: "Tag notes with where you wrote them.",
		contacts: "Mention people in a note.",
		reminders: "Turn a note into a reminder.",
	},
});
```

The other keys are `calendars`, `photos`, `bluetooth`, `speechRecognition` and `appleMusic`, which
also needs the `musickit` capability. A resource left out
stays unreachable: pages are refused it and the modules fail with `undeclared`, which keeps macOS
from ending an app that asks without a reason.

## Use the camera and microphone in a page

A declared `camera` or `microphone` lets the window's pages call
`navigator.mediaDevices.getUserMedia()`, so a capture island works as it would in a browser:

```typescript {% title="resources/components/photo-capture.tsx" %}
let video = document.querySelector("video");
let stream = await navigator.mediaDevices.getUserMedia({ video: true });
if (video) video.srcObject = stream;
```

## Check and request a permission

`permissions.query(kind)` reads where the app stands without asking, and `request(kind)` asks when
it is at `prompt`. Both answer `granted`, `denied`, `restricted` or `prompt`. After a refusal macOS
never asks again, so send the user to the right pane instead:

```typescript {% title="app/services/permissions.ts" %}
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isSuccess } from "@sdxc/result";

export async function ensure(kind: permissions.PermissionKind): Promise<boolean> {
	let status = await permissions.request(kind);
	if (isSuccess(status) && status.data === "granted") return true;
	if (isSuccess(status) && status.data === "denied")
		await permissions.openSettings(kind);
	return false;
}
```

The same calls cover `notifications`, `screenRecording`, `accessibility` and `fullDiskAccess`,
which need no declaration. Full Disk Access is granted only in System Settings, so `request` fails
with `unsupported` for it and `openSettings` is the way there. A kind the config leaves out
answers `denied` from `query` and fails with `undeclared` from `request`.

## Ask for what a feature needs

A feature often needs several kinds at once. `permissions.define()` declares each as `required` or
`optional`, and its `query()`, `request()` and `watch()` answer a report with every kind's state,
whether the feature is `ready` (every required kind granted) and the required kinds still
`missing`:

```typescript {% title="app/services/recorder.ts" %}
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isFailure, isSuccess } from "@sdxc/result";

const RECORDER = permissions.define({
	microphone: "required",
	screenRecording: "optional",
});

export async function canRecord(): Promise<boolean> {
	let report = await RECORDER.request();
	return isSuccess(report) && report.data.ready;
}

export async function followOnboarding(
	signal: AbortSignal,
	render: (missing: string[]) => void,
) {
	let watched = await RECORDER.watch({ signal });
	if (isFailure(watched)) return;
	for await (let report of watched.data) render(report.missing);
}
```

`request()` asks for each kind still at `prompt`, one prompt at a time. Screen recording and
accessibility answer before the user decides in System Settings, so `watch()` reports the grant: it
reads the states again whenever the app becomes active, which is when the user comes back from
System Settings, and ends when its `signal` aborts. `permissions.watch(kind, { signal })` follows a
single kind the same way.

## Read personal data

Each module asks on its first call and fails with `denied` once refused. Bluetooth asks only
through `permissions.request("bluetooth")`, and its calls fail with `prompt` until the user decides:

```typescript {% title="app/services/note-context.ts" %}
import * as calendar from "@sdxc/desktop/macos/calendar";
import * as contacts from "@sdxc/desktop/macos/contacts";
import * as location from "@sdxc/desktop/macos/location";
import { isSuccess } from "@sdxc/result";

export async function whereAmI(signal: AbortSignal): Promise<string | null> {
	let here = await location.current({
		accuracy: "medium",
		timeout: 10_000,
		signal,
	});
	return isSuccess(here) ? `${here.data.latitude},${here.data.longitude}` : null;
}

export async function mention(query: string) {
	let found = await contacts.search(query, { limit: 5, fields: ["name"] });
	return isSuccess(found) ? found.data.map((contact) => contact.name) : [];
}

export async function remindTomorrow(title: string) {
	return calendar
		.reminders()
		.add({ title, due: new Date(Date.now() + 86_400_000) });
}
```

| Module      | Answers                                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------------------------- |
| `location`  | `current()` once, or `watch({ signal })` as an async iterable of positions                                  |
| `contacts`  | `list()`, `search(query, { by })` by name, email or phone, `get(id)`, and `select()` from the system picker |
| `calendar`  | `list()` calendars, then `events(id)` or `reminders(id)` to read, add, change and remove one's items        |
| `speech`    | `say(text, { signal })`, settling when spoken through; `pause()`, `resume()`, `voices()`                    |
| `bluetooth` | The radio's `state()`, `scan({ duration })` for nearby Bluetooth LE devices, and `connect(id)` to one       |

Dates go to `calendar` as a `Date` or an ISO 8601 string and come back as `Date`s; a `YYYY-MM-DD` due
saves a reminder for the whole day. A contact arrives as plain JSON a page can render. A contacts call with `fields` reads only
the fields it names, and `on("contacts:change", …)` tells the server when the user's contacts
changed, so a cached list can be read again. `speech.say()` reads aloud with the
system voices and needs no permission; aborting its `signal` cuts the reading off, and a `speech`
event names each word as it is read, so a page can highlight along.

`location.current()` waits up to `timeout` milliseconds for a fix. A `maximumAge` lets it answer
a fix macOS already holds that is at most that many milliseconds old, and with `timeout: 0` that
held fix is the only answer it gives, failing with `timeout` at once when there is none.

> [!NOTE]
> Location fails with `disabled` while Location Services is off for the whole Mac, with
> `timeout` when no fix arrives in time, and with `aborted` when its `signal` aborts. Tell the user which one happened on the page, since only
> they can turn Location Services on or move somewhere with a signal.

## Dictate a note

`speech.listen()` turns what the user says into text as they speak. Declare `speechRecognition`
beside `microphone`; the first call asks for both. It answers an async iterable whose every value
holds the whole transcript so far, revised as recognition hears more:

```typescript {% title="app/services/dictation.ts" %}
import * as speech from "@sdxc/desktop/macos/speech";
import { isFailure } from "@sdxc/result";

export async function dictate(signal: AbortSignal): Promise<string | null> {
	let dictation = await speech.listen({ signal });
	if (isFailure(dictation)) return null;
	let text = "";
	for await (let heard of dictation.data) text = heard.text;
	return text;
}
```

Aborting the signal, or breaking out of the loop, closes the microphone, and the loop also ends
after a value marked `final`. Recognition runs on the Mac when it has the language's model; pass
`language: "es-ES"` for another language, or `preferOnDevice: false` to use Apple's servers.

## Test with a refused permission

```typescript {% title="app/services/permissions.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { ensure } from "~/app/services/permissions";

test("a refusal opens System Settings", async () => {
	let native = stubNative({
		"permissions.request": { value: "denied" },
		"permissions.openSettings": {},
	});

	expect(await ensure("location")).toBe(false);
	expect(native.calls.at(-1)?.method).toBe("openSettings");
	native.restore();
});
```

## Where to go next

- [Notifications and the Dock badge](/pkg/desktop/guides/notifications-and-dock) — the
  notification permission and what to post once granted.
- [Ship your app](/pkg/desktop/guides/ship-your-app) — the App Sandbox an App Store build runs in.
- [`@sdxc/desktop`](/pkg/desktop) — every field each module answers.
