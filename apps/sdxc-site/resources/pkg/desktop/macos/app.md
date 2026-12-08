---
title: Control the app itself
description: Read the app's version and folders, quit, relaunch, hide or focus it, pick light or dark, open it at login, keep its recent documents and tap the trackpad.
section:
    title: macOS APIs
    order: 4.85
group:
    title: App and windows
    order: 1
order: 10
lastUpdated: 2026-12-07
outcomes:
    - "How to read the app's version and folders, and quit, relaunch, hide or focus it"
    - "How to let the user pick light, dark or system appearance and open the app at login"
    - "How to fill the Open Recent menu and confirm an action with a trackpad tap"
---

The `app` module is the app's own place in macOS: what its bundle says about it, the folders it
keeps files in, and the controls the app menu and System Settings offer for it. This guide builds
an About and preferences page for a notes app that shows the version, switches appearance and turns
opening at login on and off.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Read the bundle and its folders

`app.info()` answers the bundle's `name`, `identifier`, `version` (`CFBundleShortVersionString`),
`build` (`CFBundleVersion`), the `.app` `path`, the `executable` and whether it runs `sandboxed`.
`app.paths()` answers the app's folders, creating its `data` and `caches` folders when missing:

```typescript {% title="app/http/controllers/about.ts" %}
import * as app from "@sdxc/desktop/macos/app";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.about, async () => {
	let [info, paths] = await Promise.all([app.info(), app.paths()]);
	if (isFailure(info)) return new Response(info.error.message, { status: 500 });
	if (isFailure(paths)) return new Response(paths.error.message, { status: 500 });
	return Response.json({
		version: `${info.data.version} (${info.data.build})`,
		sandboxed: info.data.sandboxed,
		dataFolder: paths.data.data,
	});
});
```

`data` is `~/Library/Application Support/<identifier>`, the place for databases and settings.
`caches` is `~/Library/Caches/<identifier>`, which macOS may empty, so keep only what you can
rebuild there. `documents`, `downloads` and `desktop` are the user's folders, and `resources` is the
bundle's read-only `Contents/Resources`. The home and temporary folders live on the
[`os` module](/pkg/desktop/guides/macos/os).

## Quit, relaunch, hide and focus

`app.quit()` quits once the reply is sent, as the Quit menu item does. `app.relaunch()` quits and
opens the app again, which a change that only applies at launch needs; it fails with `failed` when
macOS cannot schedule the relaunch:

```typescript {% title="app/http/controllers/relaunch.ts" %}
import * as app from "@sdxc/desktop/macos/app";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.relaunch, async () => {
	let relaunched = await app.relaunch();
	if (isFailure(relaunched))
		return new Response(relaunched.error.message, { status: 500 });
	return new Response(null, { status: 204 });
});
```

`app.hide()` hides every window, as Cmd-H does, and `app.focus()` brings the app to the front with
its active window key, which an `open-url` or hotkey handler calls after it acts.

## Pick light or dark

`app.appearance.get()` answers whether the app draws `dark` now and the `preference` behind it.
`app.appearance.set(preference)` draws the app `light`, `dark` or following the `system`, remembers
the choice across launches and answers the resulting appearance:

```typescript {% title="app/http/controllers/appearance.ts" %}
import * as app from "@sdxc/desktop/macos/app";
import { isFailure } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.appearance, async (ctx) => {
	let value = String((await ctx.request.formData()).get("appearance"));
	if (value !== "light" && value !== "dark" && value !== "system") {
		return new Response("Pick light, dark or system", { status: 400 });
	}
	let set = await app.appearance.set(value);
	if (isFailure(set)) return new Response(set.error.message, { status: 500 });
	return createRedirectResponse(routes.about.href(), 303);
});
```

A switch between light and dark also emits an `appearance` event, so every open page can follow.

## Open at login

`app.openAtLogin.get()` answers the `status` System Settings > General > Login Items shows:
`enabled`, `not-registered`, `requires-approval` when the user still has to allow it, or
`not-found` when macOS cannot see the bundle. `app.openAtLogin.set(enabled)` turns it on or off and
answers the new state, and `app.openAtLogin.openSettings()` opens that pane:

```typescript {% title="app/http/controllers/login-item.ts" %}
import * as app from "@sdxc/desktop/macos/app";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.loginItem, async (ctx) => {
	let enabled = (await ctx.request.formData()).get("enabled") === "on";
	let set = await app.openAtLogin.set(enabled);
	if (isFailure(set)) return new Response(set.error.message, { status: 500 });
	if (set.data.status === "requires-approval") await app.openAtLogin.openSettings();
	return Response.json({ status: set.data.status });
});
```

## Recent documents

`app.recentDocuments.add(path)` puts a file at the top of the list the `recent` menu role (Open
Recent) and the Dock menu show, and fails with `not-found` when nothing exists at `path`.
`app.recentDocuments.list()` answers the paths, the most recent first, and
`app.recentDocuments.clear()` empties them, as the menu's Clear Menu item does:

```typescript {% title="app/services/documents.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Result } from "@sdxc/result";

import * as app from "@sdxc/desktop/macos/app";
import * as files from "@sdxc/desktop/macos/files";
import { isFailure, success } from "@sdxc/result";

export async function openDocument(
	path: string,
): Promise<Result<string, NativeError>> {
	let text = await files.file(path).text();
	if (isFailure(text)) return text;
	await app.recentDocuments.add(path);
	return success(text.data);
}
```

Declare the menu item with the `recent` role in `defineApp`'s `menus`; picking an entry arrives as
an `open-file` event.

## Tap the trackpad

`app.haptic(pattern)` taps a Force Touch trackpad while a finger rests on it: `alignment` for
snapping into place, `levelChange` for crossing a step such as a zoom level, and `generic`, the
default, for anything else. Pair it with a visible change, since a mouse feels nothing:

```typescript {% title="app/http/controllers/pin.ts" %}
import * as app from "@sdxc/desktop/macos/app";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.pin, async (ctx) => {
	await ctx.notes.pin(ctx.params.id);
	await app.haptic("alignment");
	return new Response(null, { status: 204 });
});
```

## Failures

| Code          | Means for the caller                                                                        |
| ------------- | ------------------------------------------------------------------------------------------- |
| `unavailable` | The code runs outside the app, such as in a test or a browser                               |
| `invalid`     | An appearance other than `light`, `dark` or `system`, a haptic pattern it lacks, or no path |
| `not-found`   | `recentDocuments.add()` points at a file that does not exist                                |
| `failed`      | macOS refused the relaunch or the login item, or the Library folders are unreadable         |

## Pattern: An appearance picker that shows the current choice

The page reads the stored preference to check the right radio button, and the same route switches
it, so the choice survives relaunches without your own storage.

```typescript {% title="app/http/controllers/appearance.ts" %}
import type { AppearancePreference } from "@sdxc/desktop/macos/app";

import * as app from "@sdxc/desktop/macos/app";
import { isFailure, isSuccess } from "@sdxc/result";
import { createRedirectResponse } from "remix/response/redirect";
import { createController } from "remix/router";

import routes from "~/routes/web";

const PREFERENCES: AppearancePreference[] = ["light", "dark", "system"];

function isPreference(value: unknown): value is AppearancePreference {
	return PREFERENCES.some((preference) => preference === value);
}

export default createController(routes.appearance, {
	actions: {
		async index() {
			let current = await app.appearance.get();
			let preference = isSuccess(current) ? current.data.preference : "system";
			return Response.json({ options: PREFERENCES, preference });
		},
		async action(ctx) {
			let value = (await ctx.request.formData()).get("appearance");
			if (!isPreference(value))
				return new Response("Unknown appearance", { status: 400 });
			let set = await app.appearance.set(value);
			if (isFailure(set))
				return new Response(set.error.message, { status: 500 });
			return createRedirectResponse(routes.appearance.index.href(), 303);
		},
	},
});
```

## Pattern: Open at login with an approval fallback

macOS may hold the login item until the user approves it, so the route answers what the toggle
should show and opens System Settings only when approval is pending.

```typescript {% title="app/services/login-item.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { OpenAtLoginStatus } from "@sdxc/desktop/macos/app";
import type { Result } from "@sdxc/result";

import * as app from "@sdxc/desktop/macos/app";
import { isFailure, success } from "@sdxc/result";

export interface LoginToggle {
	checked: boolean;
	pending: boolean;
}

function toggleFor(status: OpenAtLoginStatus): LoginToggle {
	return { checked: status === "enabled", pending: status === "requires-approval" };
}

export async function setOpenAtLogin(
	enabled: boolean,
): Promise<Result<LoginToggle, NativeError>> {
	let set = await app.openAtLogin.set(enabled);
	if (isFailure(set)) return set;
	if (set.data.status === "requires-approval") {
		let opened = await app.openAtLogin.openSettings();
		if (isFailure(opened)) return opened;
	}
	return success(toggleFor(set.data.status));
}
```

## Where to go next

Read the Mac itself with [Read the Mac's system facts](/pkg/desktop/guides/macos/os), hand files to other
apps with [Open URLs and files in other apps](/pkg/desktop/guides/macos/shell), and ship new versions with
[Update the app in place](/pkg/desktop/guides/macos/updates).
