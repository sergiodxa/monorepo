---
title: Update the app in place
description: Check a JSON feed for a newer signed build, then download, verify and install it and relaunch into it, with progress shown on the page.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 17
lastUpdated: 2026-12-07
outcomes:
    - "How to declare an update feed and publish a release in it"
    - "How to check for a newer build and install it, relaunching into it"
    - "How to show download and verification progress, and what each failure means"
---

The `updates` module keeps a direct-download build current. `updates.check()` reads the JSON feed
the config names and compares its version with the running build, and `updates.install()`
downloads the zip, verifies its SHA-256 and code signature, swaps the bundle in place and
relaunches. This guide adds a "Check for Updates" button and an Install button to a notes app.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Declare the feed

`updateFeed` in `defineApp` names the feed, served over HTTPS:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	version: "1.0.0",
	updateFeed: "https://notes.example.com/updates.json",
});
```

Publish one JSON file per release, pointing at the zip that `sdxc-desktop package` writes and
carrying the SHA-256 that `package --json` prints. `minimumSystemVersion` is optional; a Mac
running an older macOS sees no update and stays on the last build it can run:

```json {% title="updates.json" %}
{
	"version": "1.1.0",
	"notes": "Notes can now be pinned.",
	"url": "https://notes.example.com/releases/Notes-1.1.0.zip",
	"sha256": "9f2c4b7e…",
	"minimumSystemVersion": "14.0"
}
```

A Mac App Store build leaves `updateFeed` out, since the App Store installs updates.

## Check for a newer build

`updates.check()` answers `{ available: false }`, or `available: true` with the feed's `version`,
`notes`, `url` and `sha256` when the feed's version is newer than `CFBundleShortVersionString`. It
fails with `no-feed` when the config declares no `updateFeed`:

```typescript {% title="app/http/controllers/check-updates.ts" %}
import * as updates from "@sdxc/desktop/macos/updates";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.checkUpdates, async () => {
	let found = await updates.check();
	if (isFailure(found)) return new Response(found.error.message, { status: 502 });
	if (!found.data.available) return Response.json({ upToDate: true });
	return Response.json({
		upToDate: false,
		version: found.data.version,
		notes: found.data.notes,
	});
});
```

## Install and relaunch

`updates.install()` downloads the feed's build, checks its SHA-256 and that it is signed by the
same team as the running app, swaps it into place and relaunches; on success the app quits right
after answering. A build signed by anyone else fails with `signature`, so a feed someone else
controls can never replace your app:

```typescript {% title="app/http/controllers/install-update.ts" %}
import * as updates from "@sdxc/desktop/macos/updates";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.installUpdate, async () => {
	let installed = await updates.install();
	if (isFailure(installed))
		return new Response(installed.error.message, { status: 500 });
	return new Response(null, { status: 202 });
});
```

## Follow the progress

`install()` emits `update` events on the way: `downloading` with the bytes `received` and the
`total` (`null` when the server sends no length), `verifying` while the checksum and signature are
checked, `ready` right before the relaunch, and `failed` with a `message`:

```typescript {% title="app/initializers/updates.ts" %}
import type { UpdateProgress } from "@sdxc/desktop/macos/updates";

import { on } from "@sdxc/desktop/macos";

export const PROGRESS: { latest: UpdateProgress | null } = { latest: null };

export function listenToUpdates(): () => void {
	return on("update", (progress) => {
		PROGRESS.latest = progress;
	});
}
```

## Failures

| Code          | Means for the caller                                                                    |
| ------------- | --------------------------------------------------------------------------------------- |
| `unavailable` | The code runs outside the app, such as in a test or a browser                           |
| `no-feed`     | The config declares no `updateFeed`                                                     |
| `no-update`   | `install()` found no newer build in the feed                                            |
| `checksum`    | The downloaded zip's SHA-256 differs from the feed's                                    |
| `signature`   | The new build is unsigned, is another app, or is signed by another team                 |
| `denied`      | macOS refused to replace the bundle, such as an app outside a folder the user can write |
| `failed`      | The feed or the download could not be read, or the swap failed                          |

## Pattern: Check once a day and offer the update

The server checks after launch and then daily, keeps the version it found, and the page shows an
Install button only while one is waiting.

```typescript {% title="app/services/update-check.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Result } from "@sdxc/result";

import * as updates from "@sdxc/desktop/macos/updates";
import { isFailure, isSuccess, success } from "@sdxc/result";

const DAY = 24 * 60 * 60 * 1000;

const FOUND: { version: string | null } = { version: null };

async function checkNow(): Promise<void> {
	let checked = await updates.check();
	if (isSuccess(checked))
		FOUND.version = checked.data.available ? checked.data.version : null;
}

export function checkDaily(signal: AbortSignal): void {
	void checkNow();
	let timer = setInterval(() => void checkNow(), DAY);
	signal.addEventListener("abort", () => clearInterval(timer), { once: true });
}

export function waitingUpdate(): string | null {
	return FOUND.version;
}

export async function installWaiting(): Promise<Result<boolean, NativeError>> {
	if (FOUND.version === null) return success(false);
	let installed = await updates.install();
	if (isFailure(installed)) return installed;
	return success(true);
}
```

## Pattern: Stream install progress to the page

A route turns `update` events into server-sent events, so the page draws a progress bar while the
build downloads and verifies.

```typescript {% title="app/http/controllers/update-progress.ts" %}
import type { UpdateProgress } from "@sdxc/desktop/macos/updates";

import { on } from "@sdxc/desktop/macos";
import { createAction } from "remix/router";

import routes from "~/routes/web";

function percent(progress: UpdateProgress): number | null {
	if (progress.state !== "downloading" || progress.total === null) return null;
	return Math.round((progress.received / progress.total) * 100);
}

export default createAction(routes.updateProgress, (ctx) => {
	let encoder = new TextEncoder();
	let body = new ReadableStream<Uint8Array>({
		start(controller) {
			on(
				"update",
				(progress) => {
					let data = JSON.stringify({
						state: progress.state,
						percent: percent(progress),
					});
					controller.enqueue(encoder.encode(`data: ${data}\n\n`));
					if (progress.state === "failed" || progress.state === "ready")
						controller.close();
				},
				{ signal: ctx.request.signal },
			);
		},
	});
	return new Response(body, { headers: { "content-type": "text/event-stream" } });
});
```

## Where to go next

Relaunch and read the running version with [Control the app itself](/pkg/desktop/guides/macos/app), and
build, sign, notarize and publish releases with the [shipping guide](/pkg/desktop/guides/ship-your-app).
