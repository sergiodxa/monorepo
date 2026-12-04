/**
 * The outside shelves rooms show beside the author's own posts: the AniList and Apple Music
 * snapshots, read together from `CACHE`. A provider that is not configured or never synced
 * reads as `null`, and a room simply leaves its shelf out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WorkerKVCache } from "@sdxc/cache/worker-kv";

import type { AniList, AppleMusic } from "~/app/services/integrations";
import type { IntegrationName, RoomDefinition } from "~/config/rooms";

import { getEnv } from "~/app/http/middleware/env";
import { readAniList, readAppleMusic } from "~/app/services/integrations";

/** Every outside shelf, each `null` while its provider has nothing stored. */
export interface Shelves {
	anilist: AniList.Snapshots | null;
	appleMusic: AppleMusic.Snapshots | null;
}

/**
 * Reads both providers' snapshots for the current request; a read that fails for any reason
 * leaves that shelf out rather than failing the page.
 */
export async function readShelves(): Promise<Shelves> {
	let cache = new WorkerKVCache(getEnv("CACHE"), { waitUntil: getEnv("waitUntil") });
	let [anilist, appleMusic] = await Promise.all([
		readAniList(cache).catch(() => null),
		readAppleMusic(cache).catch(() => null),
	]);
	return { anilist, appleMusic };
}

/**
 * The list entry for one AniList title of `medium`, wherever the author has it: watching,
 * watched, planned, reading or finished. `null` when no shelf holds it.
 */
export function findTitle(
	shelves: Shelves,
	medium: AniList.MediaType,
	id: number,
): AniList.Entry | null {
	let snapshot = shelves.anilist;
	if (snapshot === null) return null;
	let lists = [
		snapshot.watching,
		snapshot.completed,
		snapshot.planning,
		snapshot.reading,
		snapshot.mangaCompleted,
	];
	for (let list of lists) {
		let entry = list.find((item) => item.type === medium && item.id === id);
		if (entry) return entry;
	}
	return null;
}

/** Whether a provider's snapshot holds anything a shelf would show. */
export function hasShelf(shelves: Shelves, name: IntegrationName): boolean {
	if (name === "anilist") {
		let snapshot = shelves.anilist;
		return (
			snapshot !== null &&
			[snapshot.watching, snapshot.completed, snapshot.reading, snapshot.activity].some(
				(list) => list.length > 0,
			)
		);
	}
	let snapshot = shelves.appleMusic;
	return (
		snapshot !== null &&
		[snapshot.playlists, snapshot.recentlyPlayed, snapshot.heavyRotation].some(
			(list) => list.length > 0,
		)
	);
}

/** Whether any outside source of a room has something to show. */
export function roomHasShelves(shelves: Shelves, room: RoomDefinition): boolean {
	return room.integrations.some((name) => hasShelf(shelves, name));
}
