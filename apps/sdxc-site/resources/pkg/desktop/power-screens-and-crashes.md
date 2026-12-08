---
title: Power, displays and crash reports
description: Keep the Mac awake during long work, react to sleep, battery and screen lock, place windows on the right display, and collect crash reports from earlier runs.
section:
    title: Desktop apps
    order: 4.8
order: 13
lastUpdated: 2026-12-07
outcomes:
    - "How to keep the Mac from sleeping while work runs, and release it after"
    - "How to react to sleep, wake, lock, battery and display changes"
    - "How to send crash reports on with your own metadata, and when to clear them"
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

When the app dies of an uncaught Objective-C exception or a fatal signal, it writes a report to
its data folder. On every later launch each saved report arrives as a `crash` event with
`kind: "report"`, until `crashes.clear(ids)` removes it, so send it to Sentry or any other
service and clear it once the send succeeds. A report that fails to send arrives again on the
next launch:

```typescript {% title="app/initializers/crashes.ts" %}
import type { CrashReport } from "@sdxc/desktop/macos/crashes";

import { on } from "@sdxc/desktop/macos";
import * as crashes from "@sdxc/desktop/macos/crashes";

export function listenToCrashes(
	send: (report: CrashReport) => Promise<boolean>,
): () => void {
	return on("crash", async (event) => {
		if (event.kind !== "report") return;
		if (await send(event.report)) await crashes.clear([event.report.id]);
	});
}
```

A report names the exception or signal and its reason, the time, the app's version and build,
the macOS version and the Mac's model and architecture. Its `frames` list the return addresses,
innermost first, each with the image it falls in and the symbol the process could resolve. Its
`images` carry each of those binaries' Mach-O UUID, load address and size, which is what a
service needs to match the frames to your dSYM and symbolicate them. `crashes.reports()` lists
the saved reports.

### Attach your own metadata

`crashes.setMetadata(values)` merges values into the metadata every later report and `crash`
event carries, such as the signed-in user or the open document. Set a key to `null` to remove
it; the whole metadata stays under 16 KB of JSON:

```typescript
await crashes.setMetadata({ user: { id: user.id }, document: document.id });
await crashes.setMetadata({ user: null });
```

`crashes.trackRoute()` is router middleware that records each request's method and path under
`route` before the handler runs, so a crash while loading a page names it. In the router's
global middleware it runs before routing; on a route's own middleware it adds the route's
params:

```typescript {% title="app/initializers/router.ts" %}
let router = createRouter({ middleware: [crashes.trackRoute()] });
```

### Crashes the app survives

The `crash` event also reports, as they happen, failures the app recovers from:

- `process`: a page's web content process (`process: "page"`, with the window's id) or the
  server process (`process: "server"`, with its `exitCode`) ended and was restarted.
- `script`: an uncaught error or unhandled rejection in a page or the server, with the message,
  source, line, column and stack.

Both carry the metadata as it was when they happened, so the same listener can send them on.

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

- [Windows and tabs](/pkg/desktop/guides/windows-and-tabs) — the `windows` calls that move what a
  display shows.
- [Ship your app](/pkg/desktop/guides/ship-your-app) — the version every crash report names.
- [Call macOS from your app](/pkg/desktop/guides/talk-to-macos) — every event and its detail.
