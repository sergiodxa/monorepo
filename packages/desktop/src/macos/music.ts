/**
 * Apple Music through MusicKit: access, catalog search, the user's library, and playback
 * in the app's own player. Needs `capabilities: ["musickit"]`, `permissions.appleMusic`,
 * and `authorize()` once; catalog playback also needs an Apple Music subscription.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** Whether the user lets the app use Apple Music. */
export type MusicAuthorization = "authorized" | "denied" | "restricted" | "not-determined";

/** The kinds of catalog item `search` finds. */
export type MusicSearchType = "songs" | "albums" | "artists" | "playlists";

/** A catalog or library song; `id` is what `play` takes. */
export interface Song {
	id: string;
	title: string;
	artist: string;
	album: string | null;
	/** Seconds. */
	duration: number | null;
	isrc: string | null;
	artworkURL: string | null;
	/** The song's page on music.apple.com. */
	url: string | null;
}

/** A catalog album. */
export interface Album {
	id: string;
	title: string;
	artist: string;
	trackCount: number;
	artworkURL: string | null;
	url: string | null;
}

/** A catalog artist. */
export interface Artist {
	id: string;
	name: string;
	url: string | null;
}

/** A catalog or library playlist. */
export interface Playlist {
	id: string;
	name: string;
	curator: string | null;
	artworkURL: string | null;
	url: string | null;
}

/** What `search` found, by kind; a kind not asked for is empty. */
export interface MusicSearchResults {
	songs: Song[];
	albums: Album[];
	artists: Artist[];
	playlists: Playlist[];
}

/** What `search` looks for and how many of each. */
export interface SearchOptions {
	/** @default ["songs"] */
	types?: MusicSearchType[];
	/**
	 * Results per kind, at most 25.
	 * @default 10
	 */
	limit?: number;
}

/** How many library items to read, in the order MusicKit answers them. */
export interface LibraryOptions {
	/** @default 50 */
	limit?: number;
}

/** What the user's Apple Music account allows. */
export interface MusicSubscription {
	canPlayCatalogContent: boolean;
	canBecomeSubscriber: boolean;
	hasCloudLibraryEnabled: boolean;
}

/** The app player's state and the entry it is on. */
export interface MusicNowPlaying {
	state: "playing" | "paused" | "stopped" | "interrupted" | "seeking";
	/** Seconds into the current entry. */
	playbackTime: number;
	entry: {
		title: string;
		subtitle: string | null;
		artworkURL: string | null;
		song?: Song;
	} | null;
}

/** The current choice, without asking. */
export async function authorization(): Promise<Result<MusicAuthorization, NativeError>> {
	return call<MusicAuthorization>("music", "authorization");
}

/**
 * Asks the user once, showing `permissions.appleMusic`, and answers their choice; later
 * calls answer it without asking. Fails with `undeclared` without that reason.
 */
export async function authorize(): Promise<Result<MusicAuthorization, NativeError>> {
	return call<MusicAuthorization>("music", "authorize");
}

/** Whether the account can play the catalog. Every call below fails with `denied` before `authorize`. */
export async function subscription(): Promise<Result<MusicSubscription, NativeError>> {
	return call<MusicSubscription>("music", "subscription");
}

/** Searches the Apple Music catalog in the user's storefront. */
export async function search(
	query: string,
	options: SearchOptions = {},
): Promise<Result<MusicSearchResults, NativeError>> {
	return call<MusicSearchResults>("music", "search", { query, ...options });
}

/** Songs in the user's library. */
export async function librarySongs(
	options: LibraryOptions = {},
): Promise<Result<Song[], NativeError>> {
	return call<Song[]>("music", "librarySongs", { ...options });
}

/** Playlists in the user's library. */
export async function libraryPlaylists(
	options: LibraryOptions = {},
): Promise<Result<Playlist[], NativeError>> {
	return call<Playlist[]>("music", "libraryPlaylists", { ...options });
}

/**
 * Plays the catalog songs `ids` in order in the app's player, or resumes it without ids.
 * Fails with `not-found` when no id names a catalog song.
 */
export async function play(ids: readonly string[] = []): Promise<Result<void, NativeError>> {
	return call("music", "play", { ids: [...ids] });
}

/** Pauses the app's player; `play()` resumes it. */
export async function pause(): Promise<Result<void, NativeError>> {
	return call("music", "pause");
}

/** Skips to the next entry in the app's player queue. */
export async function next(): Promise<Result<void, NativeError>> {
	return call("music", "next");
}

/** Goes back to the previous entry in the app's player queue. */
export async function previous(): Promise<Result<void, NativeError>> {
	return call("music", "previous");
}

/** What the app's player is playing, which is separate from the Music app's queue. */
export async function nowPlaying(): Promise<Result<MusicNowPlaying, NativeError>> {
	return call<MusicNowPlaying>("music", "nowPlaying");
}
