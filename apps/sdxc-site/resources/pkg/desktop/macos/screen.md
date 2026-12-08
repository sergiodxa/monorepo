---
title: Read displays and capture the screen
description: List the connected displays, find the one under the pointer or a window, follow display changes and capture a display as a PNG.
section:
    title: macOS APIs
    order: 4.85
group:
    title: System and devices
    order: 3
order: 14
lastUpdated: 2026-12-07
outcomes:
    - "How to list the displays and place a window on the right one"
    - "How to find the display under the pointer or a point"
    - "How to capture a display, or part of it, as a PNG with the Screen Recording permission"
---

The `screen` module answers the connected displays, where the pointer is, and screenshots. Every
coordinate is in points from the top-left corner of the primary display, the one with the menu bar,
with y growing downward, so it matches `screenX` and `screenY` on the web and the bounds the
windows module takes. This guide opens a notes window on the display the user is working on and
saves a screenshot into a note.

```bash
npm add @sdxc/desktop @sdxc/result
```

## List the displays

`screen.displays()` answers every connected display, the primary one first. Each has an `id`, the
display's UUID that stays the same across reconnects and restarts, so it is safe to store; its
`name`; its `frame` and `visibleFrame` (without the menu bar and the Dock, where windows go); its
`scale` (2 on Retina); its `refreshRate` in hertz; and whether it is `primary` (holds the menu
bar), `main` (holds the window receiving keystrokes) or `internal` (built into the Mac):

```typescript {% title="app/http/controllers/displays.ts" %}
import * as screen from "@sdxc/desktop/macos/screen";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.displays, async () => {
	let displays = await screen.displays();
	if (isFailure(displays))
		return new Response(displays.error.message, { status: 500 });
	return Response.json(
		displays.data.map(({ id, name, scale, refreshRate, main }) => ({
			id,
			name,
			retina: scale >= 2,
			refreshRate,
			main,
		})),
	);
});
```

A `screen` event carries the new list whenever a display is connected, removed, rearranged or
changes resolution.

## Find the display under a point

`screen.cursor()` answers where the pointer is now, and `screen.displayAt(point)` the display under
any point, or `null` when the point falls between or outside displays. Give it a window's bounds to
learn which display its corner sits on:

```typescript {% title="app/services/placement.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Display } from "@sdxc/desktop/macos/screen";
import type { Result } from "@sdxc/result";

import * as screen from "@sdxc/desktop/macos/screen";
import { isFailure } from "@sdxc/result";

export async function displayUnderPointer(): Promise<
	Result<Display | null, NativeError>
> {
	let point = await screen.cursor();
	if (isFailure(point)) return point;
	return screen.displayAt(point.data);
}
```

## Capture the screen

`screen.capture(options)` answers a PNG `Uint8Array` of a display at its full pixel density.
`display` picks one by `id`, defaulting to the display under `rect` or else the main display, and
`rect` keeps an area in screen space, clipped to the display. Pass `signal` to stop a capture the
page no longer waits for. It needs the Screen Recording permission, which macOS answers only as
granted or denied, so ask first with `permissions.request("screenRecording")`:

```typescript {% title="app/http/controllers/screenshot.ts" %}
import * as files from "@sdxc/desktop/macos/files";
import * as permissions from "@sdxc/desktop/macos/permissions";
import * as screen from "@sdxc/desktop/macos/screen";
import { isFailure, isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.screenshot, async (ctx) => {
	let allowed = await permissions.request("screenRecording");
	if (!isSuccess(allowed) || allowed.data !== "granted") {
		await permissions.openSettings("screenRecording");
		return new Response("Allow Screen Recording in System Settings", {
			status: 403,
		});
	}
	let png = await screen.capture({ signal: ctx.request.signal });
	if (isFailure(png)) return new Response(png.error.message, { status: 500 });
	let written = await files.write("~/Desktop/Screenshot.png", png.data);
	if (isFailure(written))
		return new Response(written.error.message, { status: 500 });
	return new Response(null, { status: 204 });
});
```

## Failures

| Code          | Means for the caller                                                      |
| ------------- | ------------------------------------------------------------------------- |
| `unavailable` | The code runs outside the app, such as in a test or a browser             |
| `denied`      | The app lacks the Screen Recording permission                             |
| `not-found`   | `capture()` names a display that is not connected                         |
| `invalid`     | A malformed point, or a `rect` without a positive size or off the display |
| `aborted`     | The `signal` aborted before the capture finished                          |
| `failed`      | macOS could not take or encode the screenshot                             |

## Pattern: Open a window on the display the user is working on

A new window goes to the display under the pointer, centered in its visible frame, so it never
opens behind the menu bar or on a display the user is not looking at.

```typescript {% title="app/services/new-window.ts" %}
import type { NativeError } from "@sdxc/desktop/macos";
import type { Rect } from "@sdxc/desktop/macos/screen";
import type { Result } from "@sdxc/result";

import * as screen from "@sdxc/desktop/macos/screen";
import * as windows from "@sdxc/desktop/macos/windows";
import { isFailure, success } from "@sdxc/result";

const SIZE = { width: 720, height: 560 };

function centered(area: Rect): Rect {
	return {
		x: area.x + Math.round((area.width - SIZE.width) / 2),
		y: area.y + Math.round((area.height - SIZE.height) / 2),
		...SIZE,
	};
}

export async function openNoteWindow(
	path: string,
): Promise<Result<void, NativeError>> {
	let pointer = await screen.cursor();
	if (isFailure(pointer)) return pointer;
	let display = await screen.displayAt(pointer.data);
	if (isFailure(display)) return display;
	let opened = await windows.open(path);
	if (isFailure(opened)) return opened;
	if (display.data === null) return success(undefined);
	return opened.data.setBounds(centered(display.data.visibleFrame));
}
```

## Pattern: Remember a window's display across launches

Store the display's `id` with the window's bounds, and on launch use the stored bounds only when
that display is still connected.

```typescript {% title="app/services/window-place.ts" %}
import type { Rect } from "@sdxc/desktop/macos/screen";

import * as screen from "@sdxc/desktop/macos/screen";
import { isFailure } from "@sdxc/result";

export interface SavedPlace {
	display: string;
	bounds: Rect;
}

export async function restorablePlace(
	saved: SavedPlace | null,
): Promise<Rect | null> {
	if (saved === null) return null;
	let displays = await screen.displays();
	if (isFailure(displays)) return null;
	let display = displays.data.find((candidate) => candidate.id === saved.display);
	return display === undefined ? null : saved.bounds;
}
```

## Where to go next

Keep the display on during a presentation with
[Keep the Mac awake and read its power](/pkg/desktop/guides/macos/power), and see the
[power, displays and crash reports guide](/pkg/desktop/guides/power-screens-and-crashes) and the
[windows and tabs guide](/pkg/desktop/guides/windows-and-tabs).
