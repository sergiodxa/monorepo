---
title: Power, displays and crash reports
description: Keep the Mac awake during long work, react to sleep, battery and screen lock, place windows on the right display, and collect crash reports from earlier runs.
section:
    title: Desktop apps
    order: 4.8
order: 13
lastUpdated: 2026-12-06
outcomes:
    - "How to keep the Mac from sleeping while work runs, and release it after"
    - "How to react to sleep, wake, lock, battery and display changes"
    - "Where crash reports come from, and when to clear them"
---

An app that runs for hours meets the rest of the Mac's life: the lid closes, the battery runs
low, a display comes and goes, and once in a while the app crashes. The `power`, `screen` and
`crashes` modules, with their events, let the server handle each one.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Keep the Mac awake

`power.keepAwake(kind, work, { reason })` holds the Mac awake while `work` runs and answers what
it resolves to; pass `{ reason, signal }` without a callback to hold it until the signal aborts.
`display` keeps the screen on, and `system` lets it dim while the Mac keeps working:

```typescript {% title="app/services/export.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Result } from "@sdxc/result";

import * as power from "@sdxc/desktop/macos/power";

export async function whileAwake<Value>(
	work: (signal: AbortSignal) => Promise<Value>,
	signal: AbortSignal,
): Promise<Result<Value, NativeError>> {
	return power.keepAwake("system", work, { reason: "Exporting notes", signal });
}
```

`work` receives a signal that aborts with the one you pass, which also ends the hold early. The
reason shows in Activity Monitor and `pmset -g assertions`, so name the work. `power.state()`
answers the power `source` (`ac`, `battery` or `ups`), the `battery` with its `level`, `charging`
and `minutesRemaining` (or `null` on a Mac without one), the thermal state, Low Power Mode, the
seconds since the last input and whether the screen is locked.

## React to sleep, lock and battery

A `power` event arrives as the Mac sleeps or wakes, locks or unlocks its screen, switches between
battery, a power adapter and a UPS, changes thermal pressure, or turns Low Power Mode on or off
(`low-power`, with `lowPowerMode`):

```typescript {% title="app/initializers/desktop.ts" %}
import { on } from "@sdxc/desktop/macos";

import { pauseSync, resumeSync } from "~/app/services/sync";

export function listenToDesktop(): () => void {
	return on("power", (event) => {
		if (event.state === "sleep" || event.state === "lock") pauseSync();
		if (event.state === "wake" || event.state === "unlock") resumeSync();
		if (event.state === "thermal" && event.thermal === "critical") pauseSync();
		if (event.state === "low-power" && event.lowPowerMode) pauseSync();
	});
}
```

The `appearance` event reports a switch between light and dark, and `activity` reports the app
becoming active or going to the background.

## Place windows on a display

`screen.displays()` answers every connected display with its frame, the visible frame without the
menu bar and Dock, its scale and refresh rate, and whether it is `primary` (holds the menu bar),
`main` (holds the key window) or `internal` (built in). `id` is the display's UUID, safe to store.
Coordinates are points from the primary display's top-left corner, y growing downward, the same
`Rect` a window's `setBounds` takes:

```typescript {% title="app/services/placement.ts" %}
import type * as windows from "@sdxc/desktop/macos/windows";

import * as screen from "@sdxc/desktop/macos/screen";
import { isFailure } from "@sdxc/result";

export async function fillSecondDisplay(win: windows.AppWindow): Promise<void> {
	let displays = await screen.displays();
	if (isFailure(displays)) return;
	let target =
		displays.data.find((display) => !display.primary) ?? displays.data.at(0);
	if (target !== undefined) await win.setBounds(target.visibleFrame);
}
```

A `screen` event carries the new list whenever a display is connected, removed, rearranged or
changes resolution, and `screen.cursor()` answers where the pointer is.

`screen.displayAt(point)` answers the display under a point, such as `screen.cursor()`'s, or
`null`. `screen.capture({ display, rect, signal })` answers a PNG `Uint8Array` of a display or part
of it, and needs the Screen Recording permission: ask with
`permissions.request("screenRecording")` first, or it fails with `denied`.

## Collect crash reports

When the app dies of an uncaught exception or a fatal signal, it writes a report to its data
folder. On every later launch each saved report arrives as a `crash` event with `kind: "native"`,
until `crashes.clear(ids)` removes it, so send it on and then clear it:

```typescript {% title="app/initializers/crashes.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as crashes from "@sdxc/desktop/macos/crashes";

export function listenToCrashes(
	send: (report: unknown) => Promise<boolean>,
): () => void {
	return on("crash", async (event) => {
		if (event.kind !== "native") return;
		if (await send(event.report)) await crashes.clear([event.report.id]);
	});
}
```

A report holds the reason, the symbolicated stack, the time and the app version. The same event
also reports, as they happen, a web content process that ended (`page-process` with the window's
id, or `server-process`) and an uncaught error or unhandled rejection in a page or the server
(`script`, with the message, source, line and stack). `crashes.reports()` lists the saved reports.

## Test a power change

```typescript {% title="app/initializers/desktop.test.ts" %}
import { sendEvent } from "@sdxc/desktop/test";
import { expect, test, vi } from "vitest";

import { listenToDesktop } from "~/app/initializers/desktop";
import { isSyncing } from "~/app/services/sync";

test("sleep pauses syncing", async () => {
	let stop = listenToDesktop();

	sendEvent("power", { state: "sleep" });

	await vi.waitFor(() => expect(isSyncing()).toBe(false));
	stop();
});
```

## Where to go next

- [Windows and tabs](/docs/desktop-apps/windows-and-tabs) — the `windows` calls that move what a
  display shows.
- [Ship your app](/docs/desktop-apps/ship-your-app) — the version every crash report names.
- [Call macOS from your app](/docs/desktop-apps/talk-to-macos) — every event and its detail.
