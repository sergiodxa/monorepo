---
title: Play sound cues
description: Play the person's alert sound, a named system sound or one your app ships, as the short confirmation Mac apps give when an action completes.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 45
lastUpdated: 2026-12-07
outcomes:
    - "How to play a system or bundled sound by name, at a volume"
    - "How to stop a sound early with an abort signal"
    - "How to play the alert sound for a refused action and list the sounds available"
---

Mac apps confirm a finished action with a short sound and refuse one with the alert sound the
person picked. The `sound` module plays both: a sound named after a file in your bundle or in the
system's sound folders, at a volume, and stopped early by a signal. Sounds overlap rather than
cutting each other off. This guide plays Glass when a note saves and the alert sound when a save
is refused.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Play a sound by name

`sound.play(name, options)` looks the name up in the app bundle, then the person's, the Mac's and
the system's sound folders, and resolves once the sound starts. `volume` goes from 0, silent, to 1,
the sound's own level:

```typescript {% title="app/http/controllers/save-note.ts" %}
import * as sound from "@sdxc/desktop/macos/sound";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.saveNote, async (ctx) => {
	let form = await ctx.request.formData();
	await ctx.notes.create(String(form.get("body")));
	await sound.play("Glass", { volume: 0.4 });
	return Response.redirect(new URL("/", ctx.request.url), 303);
});
```

macOS ships Basso, Blow, Bottle, Frog, Funk, Glass, Hero, Morse, Ping, Pop, Purr, Sosumi, Submarine
and Tink, and a sound in your app bundle plays by its name the same way.

## Stop a sound early

`signal` stops the sound when it aborts, at any point while it plays, so a request's signal ends the
sound the request asked for. An already aborted signal fails with `aborted` and plays nothing:

```typescript {% title="app/http/controllers/preview-sound.ts" %}
import * as sound from "@sdxc/desktop/macos/sound";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.previewSound, async (ctx) => {
	let form = await ctx.request.formData();
	let played = await sound.play(String(form.get("sound")), {
		signal: ctx.request.signal,
	});
	if (isFailure(played) && played.error.code === "not-found") {
		return new Response("No such sound.", { status: 404 });
	}
	return new Response(null, { status: 204 });
});
```

## Refuse an action

`sound.beep()` plays the alert sound the person picked in System Settings, the cue for an action the
app refused:

```typescript {% title="app/services/feedback.ts" %}
import * as sound from "@sdxc/desktop/macos/sound";

export async function refuse() {
	return sound.beep();
}
```

## List the sounds

`sound.names()` answers every name `play()` accepts, the bundle's and the installed ones, sorted and
unique, for a picker in Settings:

```typescript {% title="app/http/controllers/sounds.ts" %}
import * as sound from "@sdxc/desktop/macos/sound";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.sounds, async () => {
	let names = await sound.names();
	return Response.json(isFailure(names) ? [] : names.data);
});
```

## Failures

| Code          | What it means for you                            |
| ------------- | ------------------------------------------------ |
| `not-found`   | No sound has that name; offer one from `names()` |
| `failed`      | The sound could not start                        |
| `aborted`     | The signal was already aborted                   |
| `unavailable` | The code runs outside the app; skip the cue      |

## Pattern: A sound setting with a fallback

Play the sound the person picked in Settings for a saved note, falling back to Glass when that
sound is gone, and beep when the save fails.

```typescript {% title="app/services/feedback.ts" %}
import * as settings from "@sdxc/desktop/macos/settings";
import * as sound from "@sdxc/desktop/macos/sound";
import { isFailure, isSuccess } from "@sdxc/result";

export async function confirmSave(saved: boolean) {
	if (!saved) return sound.beep();
	let picked = await settings.get("general.saveSound");
	let name = isSuccess(picked) ? String(picked.data) : "Glass";
	if (name === "") return;
	let played = await sound.play(name, { volume: 0.5 });
	if (isFailure(played) && played.error.code === "not-found") {
		return sound.play("Glass", { volume: 0.5 });
	}
	return played;
}
```

## Where to go next

[Notifications](/pkg/desktop/guides/macos/notifications), [The Dock tile](/pkg/desktop/guides/macos/dock) and
[Settings](/pkg/desktop/guides/macos/settings).
