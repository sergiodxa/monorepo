---
title: Collect crash reports
description: Attach your own metadata to crash reports, send the reports from earlier runs to any service, and hear about page and server crashes the app survives.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 27
lastUpdated: 2026-12-07
outcomes:
    - "How to attach metadata, such as the user and the route, to every crash report"
    - "How to read the reports from earlier runs, send them on, and clear them once sent"
    - "How to hear about page and server crashes and uncaught script errors as they happen"
---

`@sdxc/desktop/macos/crashes` gives you the reports the app wrote when it died of an uncaught
Objective-C exception or a fatal signal, with frames and images to symbolicate against your dSYM.
Each report stays on disk until you clear it, so you can send it to Sentry or any other service and
retry on the next launch. This guide wires a notes app's crash reporting end to end.

```bash
npm add @sdxc/desktop @sdxc/result
```

The module needs nothing in the config.

## Attach metadata

`crashes.setMetadata(values)` merges values into the metadata every later report and `crash` event
carries, as a JSON merge patch: a key set to `null` is removed. Keep it to what helps you reproduce
a crash, such as the signed-in user or the open document:

```typescript {% title="app/http/controllers/sign-in.ts" %}
import * as crashes from "@sdxc/desktop/macos/crashes";
import { createAction } from "remix/router";

import { signIn } from "~/app/services/accounts";
import routes from "~/routes/web";

export default createAction(routes.signIn, async ({ request }) => {
	let user = await signIn(await request.formData());
	await crashes.setMetadata({ user: { id: user.id }, plan: user.plan });
	return Response.json({ id: user.id });
});
```

Sign-out sends `{ user: null }`. The whole metadata stays under 16 KB of JSON; a call past it fails
with `invalid`.

## Name the route in every report

`crashes.trackRoute(options)` is middleware that records each request as `{ method, path, params }`
under `route` (or `key`) before the handler runs, so a crash while loading a page names it. The
query string stays out, and the request never waits on the host:

```typescript {% title="app/initializers/router.ts" %}
import * as crashes from "@sdxc/desktop/macos/crashes";
import { createRouter } from "remix/router";

export function createWebRouter() {
	return createRouter({ middleware: [crashes.trackRoute()] });
}
```

In the router's global middleware it runs before routing, so `params` is empty; on a route's own
middleware it records the route's params too.

## Read and clear saved reports

`crashes.reports()` answers the saved reports, oldest first, and `crashes.clear(ids)` deletes the
ones named, or every report with no argument. A report you leave arrives again on every launch:

```typescript {% title="app/http/controllers/crash-reports.tsx" %}
import * as crashes from "@sdxc/desktop/macos/crashes";
import { isFailure } from "@sdxc/result";
import { createController } from "remix/router";

import routes from "~/routes/web";

export default createController(routes.crashReports, {
	actions: {
		async index() {
			let saved = await crashes.reports();
			if (isFailure(saved))
				return new Response(saved.error.message, { status: 500 });
			return Response.json(
				saved.data.map((report) => ({
					id: report.id,
					name: report.name,
					reason: report.reason,
					time: report.time,
					version: `${report.version} (${report.build})`,
				})),
			);
		},
		async action() {
			let cleared = await crashes.clear();
			if (isFailure(cleared))
				return new Response(cleared.error.message, { status: 500 });
			return new Response(null, { status: 204 });
		},
	},
});
```

A report names its `kind` (`exception` or `signal`), the exception or signal `name` and `reason`,
the `time` as ISO 8601, the app's `version` and `build`, the `os` and `device`, the `metadata` as it
stood at the crash, and its `frames`, innermost first. Each frame's `address` falls in one of the
report's `images`, whose Mach-O `uuid` matches the dSYM that symbolicates it.

## Hear about crashes

The `crash` event from `on()` in `@sdxc/desktop/macos` carries three kinds:

- `report`: a saved report, on every launch until `clear` removes it.
- `process`: a page's web content process (`process: "page"`, with its `window`) or the server
  process (`process: "server"`, with its `exitCode`) ended and was restarted.
- `script`: an uncaught error or unhandled rejection in a page or the server, with its `message`,
  `source`, `line`, `column`, `stack` and `rejection`.

Each carries the metadata as it stood when it happened:

```typescript {% title="app/initializers/crash-log.ts" %}
import { on } from "@sdxc/desktop/macos";

import { appendLog } from "~/app/models/log";

export function logCrashes(): () => void {
	return on("crash", (event) => {
		if (event.kind === "report") return;
		void appendLog({
			kind: event.kind,
			process: event.process,
			message: event.message,
			metadata: event.metadata,
		});
	});
}
```

## Failures

| Code          | What it means for you                                         |
| ------------- | ------------------------------------------------------------- |
| `invalid`     | `setMetadata` would grow the metadata past 16 KB of JSON      |
| `unavailable` | The code runs outside the app, such as in a test or a browser |
| `bridge`      | The call never reached the host or its answer was unreadable  |
| `failed`      | The host could not read, write or delete the reports          |

## Pattern: Send reports to your service and clear what arrived

Listen for `report` events at launch, post each one, and clear it only once the service accepted it,
so a failed send retries on the next launch:

```typescript {% title="app/initializers/crash-reporting.ts" %}
import type { CrashReport } from "@sdxc/desktop/macos/crashes";

import { on } from "@sdxc/desktop/macos";
import * as crashes from "@sdxc/desktop/macos/crashes";
import { isSuccess, wrap } from "@sdxc/result";

const ENDPOINT = "https://crashes.example.com/api/reports";

async function send(report: CrashReport): Promise<boolean> {
	let sent = await wrap(() =>
		fetch(ENDPOINT, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(report),
		}),
	);
	return isSuccess(sent) && sent.data.ok;
}

export function reportCrashes(): () => void {
	return on("crash", async (event) => {
		if (event.kind !== "report") return;
		if (await send(event.report)) await crashes.clear([event.report.id]);
	});
}
```

## Pattern: Keep the open document in the metadata

Update the metadata as the user moves between notes, so a crash names what they were editing. The
merge patch leaves the other keys, such as `user` and `route`, as they are:

```typescript {% title="app/http/middleware/open-note.ts" %}
import type { Middleware } from "remix/router";

import * as crashes from "@sdxc/desktop/macos/crashes";

export function openNote(): Middleware {
	return async (context, next) => {
		let id = context.params.id ?? null;
		void crashes.setMetadata({ note: id === null ? null : { id } });
		return next();
	};
}
```

## Where to go next

[Power, displays and crash reports](/pkg/desktop/guides/power-screens-and-crashes) covers the rest of
the Mac's life an app meets, and [Ship your app](/pkg/desktop/guides/ship-your-app) builds the
version every report names.
