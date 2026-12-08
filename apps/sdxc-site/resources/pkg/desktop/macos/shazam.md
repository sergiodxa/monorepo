---
title: Recognize songs with Shazam
description: Recognize the song playing from the microphone, an audio file or uploaded bytes, keep listening for every song in a set, and save songs to the user's Shazam library.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 6
lastUpdated: 2026-12-07
outcomes:
    - "How to turn on ShazamKit for the app and declare the microphone"
    - "How to recognize one song from the microphone, a file or uploaded audio"
    - "How to listen for every song until a signal aborts, and save songs to the Shazam library"
---

`@sdxc/desktop/macos/shazam` recognizes songs against the Shazam catalog, from the microphone, an
audio file or audio bytes, once or as an async iterable, and saves them to the user's Shazam
library. This guide builds a notes app feature that stamps a note with the song playing, and a
set list that fills itself while a DJ plays.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Turn on ShazamKit

Declare the `shazamkit` capability, and `permissions.microphone` for the calls that listen. Enable
ShazamKit under App Services for the app's identifier on the Certificates, Identifiers & Profiles
page, and build with a provisioning profile for it (`build --profile`, or an installed one the build
finds). Without the capability, every call fails with `undeclared`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	capabilities: ["shazamkit"],
	permissions: {
		microphone: "Recognize the song that is playing.",
	},
});
```

## Recognize the song playing

`recognize({ seconds, signal })` listens on the microphone and answers the first song it recognizes,
or `null` when nothing matched in `seconds` (15 by default). Pass the request's signal, so leaving
the page closes the microphone:

```typescript {% title="app/http/controllers/notes/song.ts" %}
import * as shazam from "@sdxc/desktop/macos/shazam";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.notes.song, async (ctx) => {
	let heard = await shazam.recognize({ seconds: 10, signal: ctx.request.signal });
	if (isFailure(heard)) return new Response(heard.error.code, { status: 503 });
	if (heard.data === null) return Response.json({ song: null });
	let { title, artist, artworkURL, appleMusicURL } = heard.data;
	return Response.json({ song: { title, artist, artworkURL, appleMusicURL } });
});
```

A `Song` carries `title`, `artist`, `album`, `genres`, `artworkURL`, `appleMusicURL`,
`appleMusicID`, `webURL`, `isrc`, `shazamID`, `explicit` and `matchOffset` (seconds into the song
where the audio matched); a field the catalog lacks is `null`. `appleMusicID` is what
[Apple Music](/pkg/desktop/guides/macos/music) plays.

## Recognize a file or uploaded audio

`recognize({ file })` reads an audio file, a path that may start with `~`, and `recognize({ audio
})` reads encoded bytes (M4A, MP3, WAV, AIFF, CAF or FLAC), such as a clip a page uploaded. Both
match anywhere in the audio and need no microphone:

```typescript {% title="app/http/controllers/clips/identify.ts" %}
import * as shazam from "@sdxc/desktop/macos/shazam";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.clips.identify, async (ctx) => {
	let clip = (await ctx.request.formData()).get("clip");
	if (!(clip instanceof File))
		return new Response("Attach a clip.", { status: 400 });
	let heard = await shazam.recognize({
		audio: new Uint8Array(await clip.arrayBuffer()),
		signal: ctx.request.signal,
	});
	if (isFailure(heard)) return new Response(heard.error.code, { status: 422 });
	return Response.json({ song: heard.data });
});
```

## Keep listening

`listen({ signal })` listens on the microphone and answers an async iterable of every song it
recognizes, skipping audio that matches nothing. It runs until the signal aborts or the loop breaks,
and either closes the microphone:

```typescript {% title="app/services/listen-for.ts" %}
import type { Song } from "@sdxc/desktop/macos/shazam";

import * as shazam from "@sdxc/desktop/macos/shazam";
import { isFailure } from "@sdxc/result";

export async function firstSongBy(
	artist: string,
	signal: AbortSignal,
): Promise<Song | null> {
	let songs = await shazam.listen({ signal });
	if (isFailure(songs)) return null;
	for await (let song of songs.data) {
		if (song.artist?.toLowerCase() === artist.toLowerCase()) return song;
	}
	return null;
}
```

## Save to the Shazam library

`addToLibrary(song)` saves a recognized song to the user's Shazam library, where the Shazam app and
Control Center list it. A song without a `shazamID` fails with `invalid`:

```typescript {% title="app/services/save-song.ts" %}
import type { Song } from "@sdxc/desktop/macos/shazam";

import * as shazam from "@sdxc/desktop/macos/shazam";
import { isSuccess } from "@sdxc/result";

export async function saveSong(song: Song): Promise<boolean> {
	if (song.shazamID === null) return false;
	let saved = await shazam.addToLibrary(song);
	return isSuccess(saved);
}
```

## Failures

| Code         | Means for the caller                                                                  |
| ------------ | ------------------------------------------------------------------------------------- |
| `undeclared` | The config lacks `shazamkit` or `permissions.microphone`, or the build has no profile |
| `denied`     | The user refused the microphone: point to System Settings                             |
| `not-found`  | The audio file does not exist                                                         |
| `unreadable` | The file or bytes are not audio ShazamKit can read                                    |
| `invalid`    | The song has no `shazamID`, or an argument is wrong                                   |
| `aborted`    | The signal aborted before a match                                                     |
| `failed`     | ShazamKit reported an error, such as no network                                       |

## Pattern: A set list that fills itself

Start listening when the person presses Record, add each new song to the list once, and stop when
they press Stop.

```typescript {% title="app/services/set-list.ts" %}
import type { Song } from "@sdxc/desktop/macos/shazam";

import * as shazam from "@sdxc/desktop/macos/shazam";
import { isFailure } from "@sdxc/result";

const SET: { songs: Song[]; stop?: AbortController } = { songs: [] };

export async function startSet(): Promise<string | null> {
	SET.stop?.abort();
	let stop = new AbortController();
	SET.stop = stop;
	SET.songs = [];
	let songs = await shazam.listen({ signal: stop.signal });
	if (isFailure(songs)) return songs.error.code;
	void (async () => {
		for await (let song of songs.data) {
			let last = SET.songs.at(-1);
			if (last?.shazamID === song.shazamID) continue;
			SET.songs.push(song);
		}
	})();
	return null;
}

export function stopSet(): string {
	SET.stop?.abort();
	return SET.songs
		.map(
			(song, index) =>
				`${index + 1}. ${song.title ?? "Unknown"} by ${song.artist ?? "unknown"}`,
		)
		.join("\n");
}
```

## Pattern: Recognize, then play in Apple Music

Recognize the song playing and queue it in the app's own Apple Music player, which needs the
`musickit` capability too.

```typescript {% title="app/services/play-what-i-hear.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import * as shazam from "@sdxc/desktop/macos/shazam";
import { isFailure } from "@sdxc/result";

export async function playWhatIHear(signal: AbortSignal): Promise<string> {
	let heard = await shazam.recognize({ seconds: 10, signal });
	if (isFailure(heard)) return heard.error.code;
	if (heard.data === null || heard.data.appleMusicID === null) return "no-match";
	let played = await music.player.play([
		{ kind: "song", id: heard.data.appleMusicID },
	]);
	return isFailure(played)
		? played.error.code
		: `Playing ${heard.data.title ?? "the song"}`;
}
```

## Where to go next

Play what you recognized with [Apple Music](/pkg/desktop/guides/macos/music), and show it in Control Center
with [Now Playing](/pkg/desktop/guides/macos/now-playing). [Ship your app](/pkg/desktop/guides/ship-your-app)
covers provisioning profiles.
