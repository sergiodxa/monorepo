---
title: Keep the Mac awake and read its power
description: Keep the display or the Mac awake while work runs, and read the battery, power source, thermal pressure, Low Power Mode, idle time and screen lock.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 13
lastUpdated: 2026-12-07
outcomes:
    - "How to keep the Mac from sleeping while a task runs, or until a signal aborts"
    - "How to read the battery, power source, thermal state, Low Power Mode and idle time"
    - "How to scale background work back when the Mac runs on battery or runs hot"
---

The `power` module keeps the display or the whole Mac from idle sleep while your work runs, and
reads the power state macOS reports. Changes arrive as `power` events. This guide builds an export
for a notes app that keeps the Mac awake until it finishes, and a sync job that waits for a power
adapter.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Keep the Mac awake while work runs

`power.keepAwake(kind, work, options)` holds the Mac awake while `work` runs and answers what it
resolves to. `display` keeps the screen on; `system` lets it dim and keeps the Mac from idle sleep.
`work` receives a signal that aborts with `options.signal`, which also ends the hold early, and a
throw from `work` releases the hold and rejects:

```typescript {% title="app/http/controllers/export.ts" %}
import * as power from "@sdxc/desktop/macos/power";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { exportNotes } from "~/app/services/export";
import routes from "~/routes/web";

export default createAction(routes.export, async (ctx) => {
	let exported = await power.keepAwake(
		"system",
		(signal) => exportNotes(ctx.notes, signal),
		{
			reason: "Exporting notes",
			signal: ctx.request.signal,
		},
	);
	if (isFailure(exported))
		return new Response(exported.error.message, { status: 500 });
	return Response.json({ path: exported.data });
});
```

`reason` shows in Activity Monitor and `pmset -g assertions`; it defaults to "<app> is working".

## Hold until a signal aborts

Without a callback, `power.keepAwake(kind, { signal })` holds until `signal` aborts or the app
quits, so the signal is required. It answers once macOS grants the hold, and fails with `aborted`
when the signal aborts first. Keep the controller where every request can reach it:

```typescript {% title="app/services/presentation.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Result } from "@sdxc/result";

import * as power from "@sdxc/desktop/macos/power";
import { isFailure, success } from "@sdxc/result";

const PRESENTING: { hold?: AbortController } = {};

export async function startPresenting(): Promise<Result<void, NativeError>> {
	if (PRESENTING.hold !== undefined) return success(undefined);
	let hold = new AbortController();
	let held = await power.keepAwake("display", {
		reason: "Presenting",
		signal: hold.signal,
	});
	if (isFailure(held)) return held;
	PRESENTING.hold = hold;
	return success(undefined);
}

export function stopPresenting(): void {
	PRESENTING.hold?.abort();
	PRESENTING.hold = undefined;
}
```

## Read the power state

`power.state()` answers the `source` (`ac`, `battery` or `ups`); the `battery` with its `level`
from 0 to 1, whether it is `charging` and `minutesRemaining` (`null` while macOS estimates or the
battery is full), or `null` on a Mac without one; the `thermal` state (`nominal`, `fair`, `serious`
or `critical`); `lowPowerMode`; `idleSeconds` since the last keyboard, mouse or trackpad input; and
whether the screen is `locked` (`null` when macOS does not report it):

```typescript {% title="app/http/controllers/status.ts" %}
import * as power from "@sdxc/desktop/macos/power";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.status, async () => {
	let state = await power.state();
	if (isFailure(state)) return new Response(state.error.message, { status: 500 });
	let { source, battery, thermal } = state.data;
	return Response.json({
		source,
		battery: battery === null ? null : Math.round(battery.level * 100),
		hot: thermal === "serious" || thermal === "critical",
	});
});
```

## React to power changes

A `power` event arrives on `sleep`, `wake`, `lock` and `unlock`, on a switch to `battery`, `ac` or
`ups`, on a `thermal` change with the new `thermal` state, and on `low-power` with `lowPowerMode`:

```typescript {% title="app/initializers/power.ts" %}
import { on } from "@sdxc/desktop/macos";

import { pauseSync, resumeSync } from "~/app/services/sync";

export function listenToPower(): () => void {
	return on("power", (event) => {
		if (event.state === "sleep" || event.state === "lock") pauseSync();
		if (event.state === "wake" || event.state === "unlock") resumeSync();
		if (event.state === "low-power" && event.lowPowerMode) pauseSync();
	});
}
```

## Failures

| Code          | Means for the caller                                          |
| ------------- | ------------------------------------------------------------- |
| `unavailable` | The code runs outside the app, such as in a test or a browser |
| `aborted`     | The signal aborted before macOS granted the hold              |
| `invalid`     | A `kind` other than `display` or `system`                     |
| `failed`      | macOS refused the power assertion                             |

## Pattern: Heavy sync only on power and when cool

A background job checks the power state first and defers the full sync while the Mac runs on
battery, in Low Power Mode or hot, then holds the Mac awake for the run.

```typescript {% title="app/jobs/full-sync.ts" %}
import type { PowerState } from "@sdxc/desktop/macos/power";

import * as power from "@sdxc/desktop/macos/power";
import { isFailure } from "@sdxc/result";

import { syncEverything } from "~/app/services/sync";

function mayRunHeavyWork(state: PowerState): boolean {
	if (state.lowPowerMode) return false;
	if (state.thermal === "serious" || state.thermal === "critical") return false;
	return state.source !== "battery" || (state.battery?.level ?? 0) > 0.5;
}

export async function fullSync(
	signal: AbortSignal,
): Promise<"done" | "deferred" | "failed"> {
	let state = await power.state();
	if (isFailure(state) || !mayRunHeavyWork(state.data)) return "deferred";
	let synced = await power.keepAwake("system", (inner) => syncEverything(inner), {
		reason: "Syncing notes",
		signal,
	});
	return isFailure(synced) ? "failed" : "done";
}
```

## Pattern: Lock the vault when the screen locks or the user walks away

The `lock` event covers the screen locking, and a periodic idle check covers a Mac left unattended
with the screen on.

```typescript {% title="app/initializers/vault-lock.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as power from "@sdxc/desktop/macos/power";
import { isSuccess } from "@sdxc/result";

import { lockVault } from "~/app/services/vault";

const IDLE_LIMIT_SECONDS = 5 * 60;

export function lockWhenAway(signal: AbortSignal): void {
	on(
		"power",
		(event) => {
			if (event.state === "lock" || event.state === "sleep") lockVault();
		},
		{ signal },
	);
	let timer = setInterval(async () => {
		let state = await power.state();
		if (isSuccess(state) && state.data.idleSeconds > IDLE_LIMIT_SECONDS)
			lockVault();
	}, 30_000);
	signal.addEventListener("abort", () => clearInterval(timer), { once: true });
}
```

## Where to go next

Place windows on the right display with [Read displays and capture the screen](/pkg/desktop/guides/macos/screen),
and read the Mac's memory and load with [Read the Mac's system facts](/pkg/desktop/guides/macos/os). The
[power, displays and crash reports guide](/pkg/desktop/guides/power-screens-and-crashes) puts them
together.
