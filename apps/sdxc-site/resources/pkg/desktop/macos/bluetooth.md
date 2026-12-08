---
title: Talk to Bluetooth LE devices
description: Check the Bluetooth radio, scan for nearby Bluetooth Low Energy devices, and connect to read, write and subscribe to their characteristics.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 26
lastUpdated: 2026-12-07
outcomes:
    - "How to declare Bluetooth, ask for it, and read the radio's state"
    - "How to scan for nearby devices and connect to one"
    - "How to read, write and subscribe to a device's characteristics, and notice when it drops"
---

`@sdxc/desktop/macos/bluetooth` reaches Bluetooth Low Energy devices through Core Bluetooth: the
radio's state, a timed scan, and a connection that reads, writes and subscribes to a device's
characteristics. This guide builds a workout log that finds a heart rate monitor and records its
readings.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare and ask for Bluetooth

Declare `bluetooth` in the config's `permissions`. Every Bluetooth call fails with `prompt` until
the user decides, so ask first with `permissions.request("bluetooth")`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Workouts",
	identifier: "com.example.workouts",
	permissions: { bluetooth: "Read your heart rate monitor during a workout." },
});
```

## Read the radio's state

`bluetooth.state()` answers `on`, `off`, `unsupported` or `resetting` without asking. Ask for the
permission when it fails with `prompt`, and read again:

```typescript {% title="app/services/radio.ts" %}
import type { BluetoothState } from "@sdxc/desktop/macos/bluetooth";
import type { Result } from "@sdxc/result";

import * as bluetooth from "@sdxc/desktop/macos/bluetooth";
import * as permissions from "@sdxc/desktop/macos/permissions";
import { isFailure } from "@sdxc/result";

export async function radio(): Promise<Result<BluetoothState, Error>> {
	let current = await bluetooth.state();
	if (isFailure(current) && current.error.code === "prompt") {
		let asked = await permissions.request("bluetooth");
		if (isFailure(asked)) return asked;
		return bluetooth.state();
	}
	return current;
}
```

## Scan for devices

`bluetooth.scan(options)` listens for `duration` (5 seconds by default, from 1 to 60) and answers
every device heard, strongest signal first. `services` hears only devices advertising one of those
service UUIDs, such as `"180D"` for Heart Rate:

```typescript {% title="app/http/controllers/monitors.ts" %}
import * as bluetooth from "@sdxc/desktop/macos/bluetooth";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.monitors, async ({ request }) => {
	let nearby = await bluetooth.scan({
		duration: "3 seconds",
		services: ["180D"],
		signal: request.signal,
	});
	if (isFailure(nearby)) return new Response(nearby.error.code, { status: 409 });
	return Response.json(
		nearby.data
			.filter((device) => device.connectable)
			.map((device) => ({
				id: device.id,
				name: device.name ?? "Unnamed",
				rssi: device.rssi,
			})),
	);
});
```

Each device has this Mac's `id` for it, its `name` (or `null`), `rssi` in dBm, the `services` it
advertises, `manufacturerData` as bytes (the first two are the company identifier, little-endian),
`txPower` and whether it is `connectable`. One scan runs at a time; a second fails with `busy`.

## Connect

`bluetooth.connect(id, options)` connects to a device from a scan, or one this Mac connected to
before, and answers a `Peripheral`. It waits 15 seconds by default before failing with `timeout`.
Aborting the signal after it connected disconnects the device:

```typescript {% title="app/services/monitor.ts" %}
import * as bluetooth from "@sdxc/desktop/macos/bluetooth";
import { isFailure } from "@sdxc/result";

export async function inspect(id: string, signal: AbortSignal) {
	let device = await bluetooth.connect(id, { timeout: "10 seconds", signal });
	if (isFailure(device)) return device;
	let services = await device.data.services({ signal });
	let strength = await device.data.rssi({ signal });
	await device.data.disconnect();
	return { services, strength };
}
```

`services()` answers every service the device offers with its characteristics and their
`properties` (`read`, `write`, `writeWithoutResponse`, `notify`, `indicate`, `broadcast`), and
`rssi()` reads the connection's signal strength now. `disconnect()` succeeds on a device already
disconnected.

## Read and write characteristics

A characteristic is named by its service's UUID and its own. `read` answers the current value as a
`Uint8Array`, and `write` sends one, waiting for the device to confirm unless you pass
`withoutResponse: true`:

```typescript {% title="app/services/battery.ts" %}
import type { Peripheral } from "@sdxc/desktop/macos/bluetooth";

import { isSuccess } from "@sdxc/result";

const BATTERY_SERVICE = "180F";
const BATTERY_LEVEL = "2A19";

export async function batteryLevel(device: Peripheral, signal: AbortSignal) {
	let value = await device.read(BATTERY_SERVICE, BATTERY_LEVEL, { signal });
	return isSuccess(value) ? (value.data[0] ?? null) : null;
}

export async function resetEnergy(device: Peripheral) {
	return device.write("180D", "2A39", new Uint8Array([0x01]));
}
```

Calls on one characteristic run in order. A malformed UUID fails with `invalid` before reaching
Core Bluetooth, a value longer than the device accepts fails with `invalid`, and a characteristic
that cannot be read fails with `unsupported`.

## Subscribe to a characteristic

`subscribe` answers an async iterable of every value the device notifies or indicates, until the
signal aborts, the loop breaks or the device disconnects. The last subscriber to leave turns
notifications off:

```typescript {% title="app/services/heart-rate.ts" %}
import type { Peripheral } from "@sdxc/desktop/macos/bluetooth";

import { isFailure } from "@sdxc/result";

function beatsPerMinute(value: Uint8Array): number {
	let wide = ((value[0] ?? 0) & 0x01) === 1;
	return wide ? (value[1] ?? 0) | ((value[2] ?? 0) << 8) : (value[1] ?? 0);
}

export async function followHeartRate(
	device: Peripheral,
	signal: AbortSignal,
	onBeat: (bpm: number) => void,
) {
	let values = await device.subscribe("180D", "2A37", { signal });
	if (isFailure(values)) return values.error.code;
	for await (let value of values.data) onBeat(beatsPerMinute(value));
	return null;
}
```

`closed` settles once the device disconnects: `null` when you asked, else the `NativeError` that
dropped it, so a page can offer to reconnect:

```typescript {% title="app/services/dropped.ts" %}
import type { Peripheral } from "@sdxc/desktop/macos/bluetooth";

export function onDrop(device: Peripheral, notify: (message: string) => void) {
	void device.closed.then((error) => {
		if (error !== null)
			notify(`${device.name ?? "The monitor"} disconnected: ${error.message}`);
	});
}
```

## Failures

| Code          | What it means for you                                                |
| ------------- | -------------------------------------------------------------------- |
| `undeclared`  | The config's `permissions` leaves out `bluetooth`                    |
| `prompt`      | The user is still to decide; call `permissions.request("bluetooth")` |
| `denied`      | The user refused Bluetooth; send them to System Settings             |
| `off`         | The radio is off; ask the user to turn Bluetooth on                  |
| `unsupported` | The Mac has no Bluetooth LE, or the characteristic cannot be read    |
| `resetting`   | The radio is restarting; try again in a moment                       |
| `busy`        | Another scan runs, or another connect to the same device             |
| `not-found`   | `connect` named an id this Mac has never seen                        |
| `timeout`     | The device took longer than the connect `timeout`                    |
| `closed`      | The device disconnected; connect again                               |
| `invalid`     | A malformed UUID, or a value longer than the device accepts          |
| `aborted`     | Your signal fired                                                    |
| `failed`      | Core Bluetooth answered another error; show the message              |

## Pattern: Record a workout from a heart rate monitor

Connect, follow the Heart Rate Measurement characteristic, and save every reading until the user
stops the workout, which aborts the controller and disconnects the device:

```typescript {% title="app/services/workout.ts" %}
import * as bluetooth from "@sdxc/desktop/macos/bluetooth";
import { isFailure } from "@sdxc/result";

import { saveReading } from "~/app/models/readings";

const WORKOUTS = new Map<string, AbortController>();

export async function startWorkout(workoutId: string, deviceId: string) {
	let controller = new AbortController();
	WORKOUTS.set(workoutId, controller);
	let device = await bluetooth.connect(deviceId, { signal: controller.signal });
	if (isFailure(device)) return device.error.code;
	let values = await device.data.subscribe("180D", "2A37", {
		signal: controller.signal,
	});
	if (isFailure(values)) return values.error.code;
	for await (let value of values.data) {
		let wide = ((value[0] ?? 0) & 0x01) === 1;
		let bpm = wide ? (value[1] ?? 0) | ((value[2] ?? 0) << 8) : (value[1] ?? 0);
		await saveReading(workoutId, { bpm, at: Date.now() });
	}
	WORKOUTS.delete(workoutId);
	return null;
}

export function stopWorkout(workoutId: string) {
	WORKOUTS.get(workoutId)?.abort();
}
```

## Pattern: Pick the nearest device

`rssi` with the advertised `txPower` estimates distance; for a picker, the scan's order (strongest
first) is enough. Remember the choice so the next launch connects without scanning:

```typescript {% title="app/services/nearest.ts" %}
import * as bluetooth from "@sdxc/desktop/macos/bluetooth";
import { isFailure, isSuccess } from "@sdxc/result";

import { readSetting, writeSetting } from "~/app/models/settings";

export async function nearestMonitor(signal: AbortSignal) {
	let known = await readSetting("monitor");
	if (known !== null) {
		let device = await bluetooth.connect(known, { timeout: "5 seconds", signal });
		if (isSuccess(device)) return device;
	}
	let nearby = await bluetooth.scan({ services: ["180D"], signal });
	if (isFailure(nearby)) return nearby;
	let [nearest] = nearby.data.filter((device) => device.connectable);
	if (nearest === undefined) return null;
	await writeSetting("monitor", nearest.id);
	return bluetooth.connect(nearest.id, { signal });
}
```

## Where to go next

[Check and request permissions](/pkg/desktop/guides/macos/permissions) asks for Bluetooth before the first
call, and [Find the Mac's location](/pkg/desktop/guides/macos/location) follows a stream the same way.
