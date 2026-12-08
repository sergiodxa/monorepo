---
title: Search and play Apple Music
description: Search the Apple Music catalog, read the user's library, and play songs, albums and playlists in the app's own player with a queue you control.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 7
lastUpdated: 2026-12-07
outcomes:
    - "How to turn on MusicKit and check what the user's Apple Music account allows"
    - "How to search the catalog, read the library, and load an album's or playlist's tracks"
    - "How to play, queue and follow the app's own player"
---

`@sdxc/desktop/macos/music` gives a Mac app Apple Music through MusicKit, in two parts: the music
itself (catalog search, the user's library, one item and its tracks) and `player`, the app's own
player with its queue, separate from the Music app's. This guide builds a notes app that plays a
focus playlist while you write and shows what is playing beside the editor.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Turn on MusicKit

Declare the `musickit` capability and the reason macOS shows before the app reads Apple Music. Enable
MusicKit under App Services for the app's identifier on the Certificates, Identifiers & Profiles
page, and build with a provisioning profile for it (`build --profile`, or an installed one the build
finds). Without either declaration, every call fails with `undeclared`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	capabilities: ["musickit"],
	permissions: {
		appleMusic: "Play music while you write.",
	},
});
```

The first `music` call asks the user for Apple Music, and fails with `denied` once they refuse. Ask
ahead of time, from an onboarding step, with `permissions.request("appleMusic")` from
`@sdxc/desktop/macos/permissions`.

## Check the subscription

`subscription()` answers what the account allows: `canPlayCatalogContent`, `canBecomeSubscriber`
and `hasCloudLibraryEnabled`. Playing the catalog without a subscription fails with
`subscription-required`, so check first and offer the library instead:

```typescript {% title="app/services/music-access.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import { isFailure } from "@sdxc/result";

export async function musicAccess(signal: AbortSignal) {
	let account = await music.subscription({ signal });
	if (isFailure(account))
		return { catalog: false, library: false, reason: account.error.code };
	return {
		catalog: account.data.canPlayCatalogContent,
		library: account.data.hasCloudLibraryEnabled,
		reason: null,
	};
}
```

## Search the catalog

`search(term, options)` searches the Apple Music catalog in the user's storefront. `kinds` picks
`song`, `album`, `artist` and `playlist` (songs by default), `limit` answers at most 25 per kind, and
`offset` pages through. The answer holds `songs`, `albums`, `artists` and `playlists`, a kind you
did not ask for left empty:

```typescript {% title="app/http/controllers/music/search.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.music.search, async (ctx) => {
	let term = new URL(ctx.request.url).searchParams.get("q") ?? "";
	let found = await music.search(term, {
		kinds: ["song", "album", "playlist"],
		limit: 10,
		signal: ctx.request.signal,
	});
	if (isFailure(found)) return new Response(found.error.code, { status: 503 });
	return Response.json(found.data);
});
```

Every item is a `MusicItemRef`, `{ kind, id, source }`, so you hand it to `player.play()` as it is. A
catalog id from elsewhere, such as Shazam's `appleMusicID`, becomes one as `{ kind: "song", id }`.

## Read the library and an item's tracks

`library(kind, { limit, offset })` answers the user's own items of a kind, 25 at a time by default,
with library ids. `get(ref)` answers one item from the catalog or the library, and `tracks(ref)` the
songs of an album or playlist in order:

```typescript {% title="app/services/my-playlists.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import { isFailure } from "@sdxc/result";

export async function playlistWithTracks(name: string, signal: AbortSignal) {
	let playlists = await music.library("playlist", { limit: 100, signal });
	if (isFailure(playlists)) return null;
	let playlist = playlists.data.find((item) => item.name === name);
	if (playlist === undefined) return null;
	let songs = await music.tracks(playlist, { signal });
	if (isFailure(songs)) return null;
	return {
		name: playlist.name,
		songs: songs.data.map((song) => `${song.title} by ${song.artist}`),
	};
}
```

A song carries `title`, `artist`, `album`, `duration` in seconds and `isrc`; an album its
`trackCount` and `releaseDate`; a playlist its `curator` and `description`. Every item has
`artworkURL` (`null` for library art macOS keeps local) and `url` on music.apple.com.

## Play music

`player.play(items)` replaces the queue with songs, albums or playlists, in order, and plays from
the first. `resume()`, `pause()`, `stop()` (which rewinds and keeps the queue), `seek(seconds)`,
`next()` and `previous()` drive it like an `<audio>` element, and `set({ shuffle, repeat, rate })`
changes its settings:

```typescript {% title="app/http/controllers/music/player.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.music.player, async (ctx) => {
	let form = await ctx.request.formData();
	let action = String(form.get("action") ?? "");
	let result = await (async () => {
		if (action === "play") {
			let id = String(form.get("id") ?? "");
			return music.player.play([{ kind: "playlist", id }]);
		}
		if (action === "pause") return music.player.pause();
		if (action === "resume") return music.player.resume();
		if (action === "next") return music.player.next();
		if (action === "shuffle")
			return music.player.set({ shuffle: true, repeat: "all" });
		return music.player.stop();
	})();
	if (isFailure(result)) return new Response(result.error.code, { status: 409 });
	let state = await music.player.state();
	return Response.json(isFailure(state) ? null : state.data);
});
```

`state()` answers the player's `status`, `currentTime`, `duration`, `rate`, `shuffle`, `repeat` and
the `current` queue entry.

## Manage the queue

`player.queue` reads and changes what plays next. `entries()` answers every entry, the current one
included, each with its own `id` so a song can be queued twice. `add(items, { position })` queues
items after the current entry (`"next"`) or after everything (`"last"`, the default) without stopping
what plays; `remove(id)`, `skipTo(id)` and `clear()` do what they say:

```typescript {% title="app/services/play-next.ts" %}
import type { Song } from "@sdxc/desktop/macos/music";

import * as music from "@sdxc/desktop/macos/music";
import { isFailure } from "@sdxc/result";

export async function playNext(song: Song) {
	let added = await music.player.queue.add([song], { position: "next" });
	if (isFailure(added)) return added.error.code;
	let entries = await music.player.queue.entries();
	return isFailure(entries) ? null : entries.data.map((entry) => entry.title);
}
```

## Follow the player

`player.watch({ signal })` answers an async iterable that yields the state now and again on each
change of status, entry, queue or setting. `currentTime` advances between them without an event, so
compute the elapsed time from the last state. It ends when the signal aborts:

```typescript {% title="app/services/now-playing-label.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import { isFailure } from "@sdxc/result";

export async function followPlayer(
	onLabel: (label: string) => void,
	signal: AbortSignal,
) {
	let watched = await music.player.watch({ signal });
	if (isFailure(watched)) return;
	for await (let state of watched.data) {
		let entry = state.current;
		onLabel(
			entry === null ? "Nothing playing" : `${entry.title} · ${state.status}`,
		);
	}
}
```

## Failures

Every call fails with a `MusicError`, whose `code` is one of these:

| Code                    | Means for the caller                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `undeclared`            | The config lacks `musickit` or `permissions.appleMusic`, or the build has no profile |
| `denied`                | The user refused Apple Music: point to System Settings                               |
| `subscription-required` | Playing the catalog needs a subscription: offer the library instead                  |
| `not-found`             | An id that names nothing, or a queue entry that is gone                              |
| `offline`               | No network for the catalog                                                           |
| `invalid`               | A wrong argument, such as a search `limit` over 25                                   |
| `unavailable`           | Apple Music is unavailable on this Mac                                               |
| `aborted`               | The signal aborted the call                                                          |
| `failed`                | MusicKit reported an error of its own                                                |

## Pattern: Play the album a note mentions

Search the catalog for the album a note names, play it from the first track, and fall back to the
user's library when the account has no subscription.

```typescript {% title="app/services/play-album.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import { isFailure } from "@sdxc/result";

export async function playAlbum(name: string, signal: AbortSignal): Promise<string> {
	let account = await music.subscription({ signal });
	let catalog = !isFailure(account) && account.data.canPlayCatalogContent;
	if (catalog) {
		let found = await music.search(name, { kinds: ["album"], limit: 1, signal });
		let album = isFailure(found) ? undefined : found.data.albums[0];
		if (album !== undefined) {
			let played = await music.player.play([album]);
			return isFailure(played)
				? played.error.code
				: `${album.title} by ${album.artist}`;
		}
	}
	let albums = await music.library("album", { limit: 200, signal });
	if (isFailure(albums)) return albums.error.code;
	let owned = albums.data.find((album) =>
		album.title.toLowerCase().includes(name.toLowerCase()),
	);
	if (owned === undefined) return "not-found";
	let played = await music.player.play([owned]);
	return isFailure(played)
		? played.error.code
		: `${owned.title} by ${owned.artist}`;
}
```

## Pattern: Stream the player's state to the page

Send each player change to the page as a server-sent event, and stop watching when the page goes
away.

```typescript {% title="app/http/controllers/music/events.ts" %}
import * as music from "@sdxc/desktop/macos/music";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.music.events, async (ctx) => {
	let watched = await music.player.watch({ signal: ctx.request.signal });
	if (isFailure(watched)) return new Response(watched.error.code, { status: 503 });
	let states = watched.data;
	let encoder = new TextEncoder();
	let body = new ReadableStream<Uint8Array>({
		async start(controller) {
			for await (let state of states) {
				let data = JSON.stringify({
					status: state.status,
					title: state.current?.title ?? null,
					artwork: state.current?.artworkURL ?? null,
					currentTime: state.currentTime,
					duration: state.duration,
				});
				controller.enqueue(encoder.encode(`data: ${data}\n\n`));
			}
			controller.close();
		},
	});
	return new Response(body, { headers: { "content-type": "text/event-stream" } });
});
```

## Where to go next

Recognize a song to play with [Shazam](/pkg/desktop/guides/macos/shazam), and show your own audio in Control
Center with [Now Playing](/pkg/desktop/guides/macos/now-playing). [Permissions and personal data](/pkg/desktop/guides/permissions-and-personal-data)
covers asking for Apple Music ahead of time.
