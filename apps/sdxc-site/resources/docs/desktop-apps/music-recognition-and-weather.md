---
title: Music, song recognition, weather and your own Swift
description: Show the app in Now Playing, recognize songs with Shazam, play Apple Music, read WeatherKit forecasts with their attribution, and add a Swift module of your own when the built-in ones stop short.
section:
    title: Desktop apps
    order: 4.8
order: 16
lastUpdated: 2026-12-06
outcomes:
    - "How to put the app in Now Playing and answer the media keys"
    - "How to declare MusicKit, ShazamKit and WeatherKit and build with a provisioning profile"
    - "How to compile your own Swift module into the app and call it with types"
---

A notes app can tell you which song is playing, read a note aloud with the media keys as its
remote, and stamp a note with the weather. `nowPlaying` works in any build. `shazam`, `music` and
`weather` use Apple services that check the app's identity, so they need an App ID with the
service turned on and a provisioning profile for it. When none of the modules does what you need,
the app can compile its own Swift into the host.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Show the app in Now Playing

`nowPlaying.set()` puts an item in Control Center's Now Playing and makes the app the target of the
media keys. `enableCommands()` picks the controls macOS offers, and each one the user chooses arrives
as a `media-command` event. Here the play/pause key pauses and resumes a note read aloud, and the
caller's `signal` cuts the reading off:

```typescript {% title="app/services/read-aloud.ts" %}
import { on } from "@sdxc/desktop/macos";
import * as nowPlaying from "@sdxc/desktop/macos/now-playing";
import * as speech from "@sdxc/desktop/macos/speech";

export async function readAloud(title: string, body: string, signal: AbortSignal) {
	let done = new AbortController();
	let paused = false;
	await nowPlaying.set({ title, artist: "Notes", rate: 1 });
	await nowPlaying.enableCommands(["play", "pause", "toggle"]);
	on(
		"media-command",
		(event) => {
			if (event.command === "toggle") paused = !paused;
			else if (event.command === "play" || event.command === "pause")
				paused = event.command === "pause";
			else return;
			void (paused ? speech.pause() : speech.resume());
			void nowPlaying.set({ title, artist: "Notes", rate: paused ? 0 : 1 });
		},
		{ signal: done.signal },
	);
	await speech.say(body, { signal });
	done.abort();
	await nowPlaying.clear();
}
```

Pass `duration` and `elapsed` in seconds for a progress bar, `rate: 0` while paused, and `artwork` as
a base64 PNG. A `seek` command carries the `position` the user dragged to.

## Turn on the Apple services

Declare each service in the config. `musickit` also needs the reason macOS shows before the app
reads the music library, and recognizing from the microphone needs `permissions.microphone`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	capabilities: ["shazamkit", "musickit", "weatherkit"],
	permissions: {
		microphone: "Recognize the song that is playing.",
		appleMusic: "Play the songs your notes mention.",
	},
});
```

On the Certificates, Identifiers & Profiles page, enable WeatherKit under Capabilities and MusicKit
and ShazamKit under App Services for the app's identifier. Then create a Developer ID (or macOS App
Development) provisioning profile for it, and build with it:

```bash
bunx @sdxc/desktop build bootstrap/server.ts --config config/app.ts \
	--sign "Developer ID Application: Example Inc. (ABCDE12345)" \
	--profile Notes_Developer_ID.provisionprofile
```

Leave out `--profile` and the build picks an installed profile itself (one you double-clicked or
Xcode downloaded) that fits the identifier, the signing certificate and the capabilities, and prints
its name. With none installed, it warns and builds without the capabilities. A `--profile` that names
another identifier or lacks the WeatherKit entitlement stops the build before compiling. A capability
left out of the config answers `undeclared` from its module, and the build links its framework only
when declared.

## Recognize a song and play it

`shazam.recognize()` listens on the microphone and answers the first match, or `null` when nothing
matched in time; `recognize({ file })` and `recognize({ audio })` do the same for an audio file or
uploaded bytes. Pass `signal` to stop listening when the request goes away, and the call fails with
`aborted`. `listen({ signal })` answers an async iterable of every song heard until the signal
aborts, and `addToLibrary(song)` saves one to the user's Shazam library:

```typescript {% title="app/services/now-listening.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import * as shazam from "@sdxc/desktop/macos/shazam";
import { isFailure } from "@sdxc/result";

export async function songNote(signal: AbortSignal): Promise<string | null> {
	let heard = await shazam.recognize({ seconds: 10, signal });
	if (isFailure(heard) || heard.data === null) return null;
	let { title, artist, appleMusicID } = heard.data;
	if (appleMusicID !== null)
		await music.player.play([{ kind: "song", id: appleMusicID }]);
	return `${title ?? "Unknown song"} by ${artist ?? "unknown artist"}`;
}
```

The first `music` call asks the user for Apple Music, and fails with `denied` once they refuse; ask
ahead of time with `permissions.request("appleMusic")`. `music.search(term, { kinds, limit })`
searches the catalog and `music.library(kind)` reads the user's library, a page at a time. Every
item is a `{ kind, id, source }` ref that `music.player.play()` takes, whether it is a song, an
album or a playlist, from the catalog or the library:

```typescript {% title="app/services/focus-mix.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import { isFailure } from "@sdxc/result";

export async function playFocusMix(signal: AbortSignal) {
	let found = await music.search("lofi focus", {
		kinds: ["playlist"],
		limit: 1,
		signal,
	});
	if (isFailure(found)) return found.error.code;
	let playlist = found.data.playlists[0];
	if (playlist === undefined) return "not-found";
	let played = await music.player.play([playlist]);
	return isFailure(played) ? played.error.code : "playing";
}
```

`player.play()` replaces the queue, and `player.queue.add(items, { position: "next" })` adds to it
without stopping. `resume`, `pause`, `seek`, `next` and `set({ shuffle, repeat })` drive the player
like an `<audio>` element, and `player.watch({ signal })` yields its state each time it changes.
Playing the catalog needs an Apple Music subscription, and fails with `subscription-required`
without one.

## Show the weather with its attribution

`weather.current()` answers the conditions and alerts at a coordinate, and
`weather.forecast({ by: "day", in: "5 days" })` answers one entry per day, hour or minute of a
window (up to ten days by day, 240 hours by hour, one hour by minute). Both measure in the Mac's
units unless you pass `units: "metric"` or `"imperial"`, and take a `signal`:

```typescript {% title="app/services/weather-tag.ts" %}
import * as location from "@sdxc/desktop/macos/location";
import * as weather from "@sdxc/desktop/macos/weather";
import { isFailure } from "@sdxc/result";

export async function weatherTag(signal: AbortSignal): Promise<string | null> {
	let here = await location.current({ signal });
	if (isFailure(here)) return null;
	let { latitude, longitude } = here.data;
	let now = await weather.current({ latitude, longitude, signal });
	if (isFailure(now)) return null;
	let unit = now.data.units === "metric" ? "C" : "F";
	return `${Math.round(now.data.temperature)}°${unit}, ${now.data.description}`;
}
```

Apple requires an app showing WeatherKit data to show the Apple Weather mark linked to its legal
page. Every answer carries `attribution`: render `combinedMarkLightURL` (or `combinedMarkDarkURL` on a
dark background) as a link to `legalPageURL` wherever the data appears; `weather.attribution()`
answers the same object on its own.

## Add your own Swift module

List Swift files in `native.sources`, relative to the config file. Every non-private class adopting
`NativeModule` in them joins the host's modules under its `name`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	native: { sources: ["native/Tempo.swift"] },
});
```

The module reads its arguments with `NativeArgs`, answers once with a `NativeReply`, and sends events
with `Host.shared.emit`:

```text {% title="config/native/Tempo.swift" %}
import Foundation

final class TempoModule: NativeModule {
	let name = "tempo"
	private var taps: [Date] = []

	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		guard method == "tap" else { return reply(.unknown(name, method)) }
		taps = Array((taps + [Date()]).suffix(8))
		guard let first = taps.first, let last = taps.last, taps.count > 1 else { return reply(.value(nil)) }
		let bpm = 60 / (last.timeIntervalSince(first) / Double(taps.count - 1))
		Host.shared.emit("tempo", ["bpm": bpm])
		reply(.value(["bpm": bpm]))
	}
}
```

`defineNative` types the calls, and declaring the event on `DesktopEvents` types `on()`:

```typescript {% title="app/services/tempo.ts" %}
import { defineNative } from "@sdxc/desktop/macos";

declare module "@sdxc/desktop/macos" {
	interface DesktopEvents {
		tempo: { bpm: number };
	}
}

export const tempo = defineNative<{ tap(): { bpm: number } | null }>("tempo");
```

Check `Privacy.declared(kind)` before the Swift asks for a protected resource, since macOS ends an
app that asks without its usage string, and answer `Privacy.undeclared(kind)` when it is missing.

## Test the calls

`stubNative` answers your module's calls the same way it answers the built-in ones:

```typescript {% title="app/services/now-listening.test.ts" %}
import { stubNative } from "@sdxc/desktop/test";
import { expect, test } from "vitest";

import { songNote } from "~/app/services/now-listening";

test("a recognized song becomes a note", async () => {
	let native = stubNative({
		"shazam.recognize": {
			value: { title: "Clair de Lune", artist: "Debussy", appleMusicID: null },
		},
		"music.play": { error: { code: "denied" } },
	});

	expect(await songNote(new AbortController().signal)).toBe(
		"Clair de Lune by Debussy",
	);
	native.restore();
});
```

## Where to go next

- [Permissions and personal data](/docs/desktop-apps/permissions-and-personal-data) — the
  microphone and location reasons these modules read.
- [Ship your app](/docs/desktop-apps/ship-your-app) — signing, notarizing and the App Store, where
  `--profile` comes from.
- [Call macOS from your app](/docs/desktop-apps/talk-to-macos) — `Result`, error codes and events.
