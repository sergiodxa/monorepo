---
title: Call macOS from your app
description: Call native modules from a route or an island and branch on their Result, listen for what macOS sends with on(), and test both with stubNative and sendEvent.
section:
    title: Desktop apps
    order: 4.8
order: 2
lastUpdated: 2026-12-06
outcomes:
    - "How a native call answers a `Result`, and which error codes to branch on"
    - "How to hear menus, files, notifications and system changes with `on()`"
    - "How to test native calls and events in Vitest without the app"
---

Your router reaches macOS through `@sdxc/desktop/macos/<module>`: one entry point per Swift module, each
function a typed call that answers a `Result`. What macOS sends back, such as a menu command or a
dropped file, arrives as an event. This guide covers both, and how to test them, so the feature
guides after it only have to name the module.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Call a module

Import the modules you need and branch on the result. A route that copies the newest note:

```typescript {% title="app/http/controllers/copy.ts" %}
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import * as dock from "@sdxc/desktop/macos/dock";
import { isFailure } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.copy, async (ctx) => {
	let text = String((await ctx.request.formData()).get("text") ?? "");
	let copied = await clipboard.writeText(text);
	if (isFailure(copied)) return new Response(copied.error.message, { status: 500 });
	await dock.setBadge(null);
	return createRedirectResponse(routes.home.index.href(), 303);
});
```

A failure carries a `NativeError` whose `code` is stable across releases and whose `message` is for
people:

| Code          | Means                                                                |
| ------------- | -------------------------------------------------------------------- |
| `unavailable` | The code runs outside the app, such as in a test or a browser        |
| `denied`      | The user refused a permission, or macOS refused the access           |
| `undeclared`  | The config leaves out the permission or activity type the call needs |
| `not-found`   | No such window, file, command, setting or record                     |
| `invalid`     | An argument the module cannot use                                    |
| `busy`        | The resource is in use, such as a sheet already open on the window   |
| `aborted`     | The `signal` the caller passed aborted                               |
| `cancelled`   | The user dismissed a prompt, sheet or panel                          |
| `failed`      | macOS reported an error of its own                                   |

A module adds its own codes where they help, such as `taken` for a hotkey another app holds; each
function's reference names them.

Every call that can take a while, such as a panel, a prompt, a recording or a transcription, takes
`{ signal }`. Pass the request's, `ctx.request.signal`, and leaving the page stops the work, which
fails with `aborted`.

The same calls work from an island in the window's page, so a button can copy or open a window
without a round trip through a route.

## Know what each module reaches

| Module                                          | What it reaches                                                                  |
| ----------------------------------------------- | -------------------------------------------------------------------------------- |
| `app`                                           | Info, folders, quit and relaunch, appearance, login item, recent files, haptics  |
| `windows`                                       | Opening, tabbing, placing and closing windows; find, print and PDF               |
| `menu`, `hotkeys`                               | Enabling and retitling commands, the menu bar item, pop-up menus, global hotkeys |
| `settings`                                      | The values of the declared settings                                              |
| `dialogs`, `files`, `shell`                     | Panels and alerts, reading and writing files, Finder, the Trash, sharing         |
| `quick-look`, `clipboard`                       | Previews, and text, HTML, images and files on the clipboard                      |
| `notifications`, `dock`                         | Notifications with actions and replies; the badge, bounce and progress           |
| `sound`, `speech`                               | System sounds; reading text aloud, transcription and dictation                   |
| `sqlite`, `keychain`, `auth`                    | Databases, secrets, and Touch ID                                                 |
| `widgets`                                       | The data each declared widget shows                                              |
| `services`, `intents`                           | The Services menu, Shortcuts and Siri                                            |
| `handoff`, `spotlight`                          | Handoff, and the app's records in Spotlight                                      |
| `permissions`                                   | State, prompts and System Settings for protected resources                       |
| `location`, `contacts`, `calendar`, `bluetooth` | Personal data and nearby devices                                                 |
| `power`, `screen`, `crashes`                    | Sleep, battery, displays and crash reports                                       |
| `updates`                                       | Checking for and installing a newer build                                        |

## Call outside APIs

The router runs in a WebKit view, where a browser's `fetch()` would refuse most APIs for lacking
CORS headers. `serve()` sends `fetch()` calls to other origins through macOS's URLSession instead,
so route code calls an API as it would on any server:

```typescript {% title="app/http/controllers/profile.ts" %}
let response = await fetch("https://api.github.com/user", {
	headers: { Authorization: `Bearer ${token}`, "User-Agent": "Notes" },
	signal: AbortSignal.timeout(10_000),
});
let profile = await response.json();
```

Headers go out as you set them, `Cookie` and `Origin` included, and cookies the API sets stay in a
jar of the app's own, apart from the pages' cookies, across launches. The body streams at the pace
your code reads it, an aborted signal cancels the request, and `AbortSignal.timeout()` sets a
limit. Failures reject with a `TypeError` whose `cause` is a `NativeError` with code `redirect`,
`timeout`, `offline`, `tls` or `failed`. Relative URLs and the app's own origin still reach your
router.

A page keeps the browser's CORS; it reaches a server without CORS headers through one of the app's
routes. To keep WebKit's `fetch()` in the router as well, set `server: { nativeFetch: false }` in
`defineApp`.

## Listen for events

`on(type, listener, { signal, once })` calls `listener` with every event of that type and returns
a function that stops it; aborting `signal` stops it too, and `once` stops it after the first
event. Start the listeners in the server entry, after `serve()`:

```typescript {% title="app/initializers/desktop.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as windows from "@sdxc/desktop/macos/windows";

export function listenToDesktop(): () => void {
	let stops = [
		on("command", ({ command }) => {
			if (command === "new-window") void windows.open("/");
		}),
		on("open-url", ({ url }) => {
			void windows.open(new URL(url).pathname);
		}),
	];
	return () => {
		for (let stop of stops) stop();
	};
}
```

```typescript {% title="bootstrap/server.ts" %}
import { serve } from "@sdxc/desktop";

import { listenToDesktop } from "~/app/initializers/desktop";
import { createWebRouter } from "~/app/initializers/router";

serve(createWebRouter());
listenToDesktop();
```

Each event's detail is typed by its name: `command`, `setting`, `open-url`, `open-file`, `drop`,
`continue`, `notification`, `service`, `intent`, `hotkey`, `crash`, `appearance`, `activity`,
`power`, `window`, `navigation`, `screen`, `update`, `download`, `contacts:change` and
`media-command`, among others. Events that arrive before the server
bundle is ready wait for it, and every listener runs in its own microtask, so one that throws
leaves the others called.

Pages receive the same events as `desktop:<type>` DOM events, so an island can follow the
appearance or a window's focus with `addEventListener("desktop:window", …)`.

## Test native calls and events

`stubNative()` from `@sdxc/desktop/test` answers calls from the test instead of Swift and records
each one. A stub is a value, an error with a code, or a function of the call's arguments; a call
with no stub fails with `unknown-method`. `sendEvent()` delivers an event the way the host does:

```typescript {% title="app/initializers/desktop.test.ts" %}
import * as clipboard from "@sdxc/desktop/macos/clipboard";
import { sendEvent, stubNative } from "@sdxc/desktop/test";
import { isFailure } from "@sdxc/result";
import { afterEach, expect, test, vi } from "vitest";

import { listenToDesktop } from "~/app/initializers/desktop";

let stop = () => {};

afterEach(() => stop());

test("New Window opens the notes in another window", async () => {
	let native = stubNative({ "windows.open": { value: "w2" } });
	stop = listenToDesktop();

	sendEvent("command", { command: "new-window", source: "menu" });

	await vi.waitFor(() =>
		expect(native.calls).toEqual([
			{ module: "windows", method: "open", args: { path: "/" } },
		]),
	);
	native.restore();
});

test("a refused permission is a failure to branch on", async () => {
	let native = stubNative({ "clipboard.write": { error: { code: "denied" } } });

	let copied = await clipboard.writeText("Milk");

	expect(isFailure(copied) && copied.error.code).toBe("denied");
	native.restore();
});
```

Listeners run in a microtask, so wait for their calls with `vi.waitFor`. Without any stub, every
call fails with `unavailable`, which is how a router test runs code that reaches macOS.

## Where to go next

- [Menus, commands and shortcuts](/docs/desktop-apps/menus-and-shortcuts) — send `command` events
  from the menu bar, the Dock, a right-click and a hotkey from any app.
- [Store data](/docs/desktop-apps/store-data) — keep notes in SQLite and test the real SQL.
- [`@sdxc/desktop`](/api/desktop) — every module, function and event.
