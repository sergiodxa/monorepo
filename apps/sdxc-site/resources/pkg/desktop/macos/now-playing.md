---
title: Show the app in Now Playing
description: Put what the app plays in Control Center's Now Playing with artwork and a progress bar, and answer the media keys and AirPods controls.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 8
lastUpdated: 2026-12-07
outcomes:
    - "How to show a title, artist and artwork in Control Center's Now Playing"
    - "How to keep the playing state and the progress bar in step with your player"
    - "How to answer play, pause, skip and seek from the media keys and AirPods"
---

`@sdxc/desktop/macos/now-playing` puts what the app is playing in Control Center's Now Playing and
makes the app the target of the media keys. It is shaped like the web's `navigator.mediaSession`:
metadata, playback state and position each set on their own, and one handler per action the app
takes. This guide builds a notes app that reads a note aloud with the media keys as its remote.

```bash
npm add @sdxc/desktop @sdxc/result
```

The module needs nothing declared in `defineApp` and works in any build.

## Show what is playing

`setMetadata({ title, artist, album, artwork, mediaType })` replaces the item Now Playing shows and
makes the app the target of the media keys. `artwork` is a list of images read with `fetch`, so a
`data:` URL works wherever an `http(s)` one does; the one with the largest `sizes` is shown:

```typescript {% title="app/services/show-reading.ts" %}
import * as nowPlaying from "@sdxc/desktop/macos/now-playing";
import { isFailure } from "@sdxc/result";

export async function showReading(note: { title: string; folder: string }) {
	let shown = await nowPlaying.setMetadata({
		title: note.title,
		artist: "Notes",
		album: note.folder,
		artwork: [
			{
				src: "https://notes.example.com/icon-256.png",
				sizes: "256x256",
				type: "image/png",
			},
			{
				src: "https://notes.example.com/icon-1024.png",
				sizes: "1024x1024",
				type: "image/png",
			},
		],
	});
	return isFailure(shown) ? shown.error.code : null;
}
```

Artwork that cannot be read fails the call like `fetch`: `not-found` for a response that is not OK,
`failed` when it never arrives. The playback state and position stay as they were.

## Set the state and the progress bar

`setPlaybackState(state)` shows the item as `"playing"` or `"paused"`, or `"none"` to leave Now
Playing idle with the item still shown. `setPositionState({ duration, position, playbackRate })`
sets the progress bar in seconds, and macOS advances it on its own while the state is `playing`, so
you set it again only when the position jumps. Call it with no argument to hide the bar:

```typescript {% title="app/services/player-position.ts" %}
import * as nowPlaying from "@sdxc/desktop/macos/now-playing";

export async function showPlaying(duration: number, position: number) {
	await nowPlaying.setPlaybackState("playing");
	await nowPlaying.setPositionState({ duration, position, playbackRate: 1 });
}

export async function showPaused(duration: number, position: number) {
	await nowPlaying.setPlaybackState("paused");
	await nowPlaying.setPositionState({ duration, position });
}
```

A negative duration, a position outside `0…duration` or a zero `playbackRate` fails with `invalid`.
Pass `duration: Infinity` for a live stream.

## Answer the media keys

`setActionHandler(action, handler, options)` offers an action in Now Playing, on the media keys and
on AirPods, and runs `handler` when the person chooses it. The actions are `play`, `pause`, `stop`,
`previoustrack`, `nexttrack`, `seekto` (with `seekTime`), `seekforward` and `seekbackward` (with
`seekOffset`), and `changeplaybackrate` (with `playbackRate`). The play/pause key arrives as `pause`
while the state is `playing` and as `play` otherwise. Setting an action again replaces its handler,
and `null` turns it off:

```typescript {% title="app/services/media-keys.ts" %}
import * as nowPlaying from "@sdxc/desktop/macos/now-playing";

import { player } from "~/app/services/player";

export async function enableMediaKeys() {
	await nowPlaying.setActionHandler("play", () => void player.play());
	await nowPlaying.setActionHandler("pause", () => void player.pause());
	await nowPlaying.setActionHandler("nexttrack", () => void player.next());
	await nowPlaying.setActionHandler(
		"seekto",
		({ seekTime }) => void player.seek(seekTime),
	);
	await nowPlaying.setActionHandler(
		"seekforward",
		({ seekOffset }) => void player.seek(player.position + seekOffset),
		{ seekOffset: 15 },
	);
	await nowPlaying.setActionHandler(
		"changeplaybackrate",
		({ playbackRate }) => void player.setRate(playbackRate),
		{ playbackRates: [0.75, 1, 1.25, 1.5, 2] },
	);
}
```

`seekOffset` sets the seconds the skip buttons jump and shows them on the buttons, and
`playbackRates` the speeds macOS offers.

## Leave Now Playing

`clear()` removes the app from Now Playing, turns every action off and drops their handlers. Call it
when playback ends, so the media keys go back to the Music app:

```typescript {% title="app/services/stop-reading.ts" %}
import * as nowPlaying from "@sdxc/desktop/macos/now-playing";

export async function stopReading() {
	await nowPlaying.clear();
}
```

## Failures

| Code        | Means for the caller                                                                 |
| ----------- | ------------------------------------------------------------------------------------ |
| `not-found` | The artwork URL answered a response that is not OK                                   |
| `failed`    | The artwork never arrived                                                            |
| `invalid`   | A negative duration, a position past the duration, a zero rate, or an unknown action |

## Pattern: Read a note aloud with the media keys

Show the note in Now Playing while `speech.say()` reads it, let the play/pause key pause and resume
the reading, and leave Now Playing when it ends, the stop key is pressed or the page goes away.

```typescript {% title="app/services/read-aloud.ts" %}
import * as nowPlaying from "@sdxc/desktop/macos/now-playing";
import * as speech from "@sdxc/desktop/macos/speech";

export async function readAloud(
	note: { title: string; body: string },
	signal: AbortSignal,
) {
	let stop = new AbortController();
	signal.addEventListener("abort", () => stop.abort(), {
		once: true,
		signal: stop.signal,
	});
	await nowPlaying.setMetadata({ title: note.title, artist: "Notes" });
	await nowPlaying.setPlaybackState("playing");
	await nowPlaying.setActionHandler("pause", () => {
		void speech.pause();
		void nowPlaying.setPlaybackState("paused");
	});
	await nowPlaying.setActionHandler("play", () => {
		void speech.resume();
		void nowPlaying.setPlaybackState("playing");
	});
	await nowPlaying.setActionHandler("stop", () => stop.abort());
	await speech.say(note.body, { signal: stop.signal });
	stop.abort();
	await nowPlaying.clear();
}
```

## Pattern: Skip between notes in a reading queue

Read a folder of notes one after another, with the next and previous keys moving through the queue
and Now Playing naming the note being read.

```typescript {% title="app/services/read-folder.ts" %}
import * as nowPlaying from "@sdxc/desktop/macos/now-playing";
import * as speech from "@sdxc/desktop/macos/speech";

export async function readFolder(
	notes: { title: string; body: string }[],
	folder: string,
	signal: AbortSignal,
) {
	let index = 0;
	let current = new AbortController();
	let move = (step: number) => {
		index = Math.min(Math.max(index + step, -1), notes.length - 1);
		current.abort();
	};
	await nowPlaying.setActionHandler("nexttrack", () => move(0));
	await nowPlaying.setActionHandler("previoustrack", () => move(-2));
	signal.addEventListener("abort", () => current.abort(), { once: true });
	for (; index < notes.length && !signal.aborted; index++) {
		let note = notes[Math.max(index, 0)];
		if (note === undefined) break;
		current = new AbortController();
		await nowPlaying.setMetadata({
			title: note.title,
			artist: "Notes",
			album: folder,
		});
		await nowPlaying.setPlaybackState("playing");
		await speech.say(note.body, { signal: current.signal });
	}
	await nowPlaying.clear();
}
```

## Where to go next

Read notes aloud with [Speech](/pkg/desktop/guides/macos/speech), and play the catalog with
[Apple Music](/pkg/desktop/guides/macos/music).
