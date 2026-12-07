/**
 * Apple Music through MusicKit in two parts: the music itself (catalog search, the user's
 * library, one item and its tracks) and `player`, the app's own player with its queue.
 * Needs `capabilities: ["musickit"]` and `permissions.appleMusic`; the first call asks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";
import { on } from "./events.js";

declare module "./events.js" {
	interface DesktopEvents {
		/** The app's music player changed; `player.watch()` reads these for you. */
		music: MusicPlayerState;
	}
}

/**
 * Why a music call failed: `denied` once the user refused Apple Music, `undeclared` without
 * the `musickit` capability or `permissions.appleMusic`, `subscription-required` to play the
 * catalog without a subscription, `not-found` for an id that names nothing, `offline`
 * without a network, and `invalid` for wrong arguments.
 */
export type MusicErrorCode =
	| "denied"
	| "undeclared"
	| "subscription-required"
	| "not-found"
	| "offline"
	| "invalid"
	| "unavailable"
	| "aborted"
	| "bridge"
	| "failed";

/** A failed music call, its `code` one of the codes this module answers. */
export interface MusicError extends NativeError {
	code: MusicErrorCode;
}

/** The kinds of music item. */
export type MusicKind = "song" | "album" | "artist" | "playlist";

/** Where an item lives: Apple Music's catalog, or the user's library with its own ids. */
export type MusicSource = "catalog" | "library";

/**
 * Names one item. Every item this module answers is one, and a catalog id from elsewhere
 * (`shazam`'s `appleMusicID`) becomes one as `{ kind: "song", id }`.
 */
export interface MusicItemRef<Kind extends MusicKind = MusicKind> {
	kind: Kind;
	id: string;
	/** @default "catalog" */
	source?: MusicSource;
}

/** What every item carries; artwork is an `https` URL, `null` for library art macOS keeps local. */
interface MusicItemBase {
	id: string;
	source: MusicSource;
	artworkURL: string | null;
	/** The item's page on music.apple.com. */
	url: string | null;
}

/** A song. */
export interface Song extends MusicItemBase {
	kind: "song";
	title: string;
	artist: string;
	album: string | null;
	/** Seconds. */
	duration: number | null;
	isrc: string | null;
}

/** An album. */
export interface Album extends MusicItemBase {
	kind: "album";
	title: string;
	artist: string;
	trackCount: number;
	/** `YYYY-MM-DD`. */
	releaseDate: string | null;
}

/** An artist. */
export interface Artist extends MusicItemBase {
	kind: "artist";
	name: string;
}

/** A playlist. */
export interface Playlist extends MusicItemBase {
	kind: "playlist";
	name: string;
	curator: string | null;
	description: string | null;
}

/** Any item, told apart by `kind`. */
export type MusicItem = Song | Album | Artist | Playlist;

/** The item of each kind. */
export interface MusicItems {
	song: Song;
	album: Album;
	artist: Artist;
	playlist: Playlist;
}

/** Items the player plays: a song, or every track of an album or playlist. */
export type PlayableRef = MusicItemRef<"song" | "album" | "playlist">;

/** What `search` found, by kind; a kind not asked for is empty. */
export interface MusicSearchResults {
	songs: Song[];
	albums: Album[];
	artists: Artist[];
	playlists: Playlist[];
}

/** How a call can be cancelled. */
export interface MusicCallOptions {
	/** Fails the call with `aborted`. */
	signal?: AbortSignal;
}

/** A page of a list: how many items, after how many. */
export interface PageOptions extends MusicCallOptions {
	/** @default 25 */
	limit?: number;
	/** @default 0 */
	offset?: number;
}

/** What `search` looks for. */
export interface SearchOptions extends PageOptions {
	/**
	 * At most 25, which is all the catalog answers per kind; more fails with `invalid`.
	 * @default 25
	 */
	limit?: number;
	/** @default ["song"] */
	kinds?: MusicKind[];
}

/** What the user's Apple Music account allows. */
export interface MusicSubscription {
	canPlayCatalogContent: boolean;
	canBecomeSubscriber: boolean;
	hasCloudLibraryEnabled: boolean;
}

/** One entry of the player's queue; `id` is the entry's own, so one song can be queued twice. */
export interface QueueEntry {
	id: string;
	title: string;
	subtitle: string | null;
	artworkURL: string | null;
	song: Song | null;
}

/** How the queue repeats. */
export type RepeatMode = "off" | "one" | "all";

/** The player at one moment, the way an `<audio>` element reads. */
export interface MusicPlayerState {
	status: "playing" | "paused" | "stopped" | "interrupted" | "seeking";
	/** Seconds into the current entry. */
	currentTime: number;
	/** Seconds the current entry lasts, `null` without one. */
	duration: number | null;
	/** `1` is normal speed. */
	rate: number;
	shuffle: boolean;
	repeat: RepeatMode;
	current: QueueEntry | null;
}

/** Player settings `set` changes; a key left out keeps its value. */
export interface PlayerSettings {
	shuffle?: boolean;
	repeat?: RepeatMode;
	/** From `0.5` to `2`. */
	rate?: number;
}

/** Where `queue.add` puts items. */
export interface QueueAddOptions {
	/**
	 * `next` plays them after the current entry, `last` after everything queued.
	 * @default "last"
	 */
	position?: "next" | "last";
}

/** The player's queue: the entries it plays, in order. */
export interface MusicQueue {
	/** The entries, the current one included. */
	entries(): Promise<Result<QueueEntry[], MusicError>>;
	/** Queues `items` without stopping what plays; on an empty queue, they wait for `resume`. */
	add(items: readonly PlayableRef[], options?: QueueAddOptions): Promise<Result<void, MusicError>>;
	/** Takes entry `id` out; removing the current one moves to the next. Fails with `not-found`. */
	remove(id: string): Promise<Result<void, MusicError>>;
	/** Jumps to entry `id`, keeping the queue. Fails with `not-found`. */
	skipTo(id: string): Promise<Result<void, MusicError>>;
	/** Empties the queue and stops. */
	clear(): Promise<Result<void, MusicError>>;
}

/**
 * The app's own player, separate from the Music app's. Calls answer once the player acted,
 * and `watch` follows it as `<audio>` events do.
 */
export interface MusicPlayer {
	/**
	 * Replaces the queue with `items`, in order, and plays from the first. Fails with
	 * `not-found` naming ids that match nothing, and `subscription-required` for catalog items.
	 */
	play(items: readonly PlayableRef[]): Promise<Result<void, MusicError>>;
	/** Plays the queue from where it paused or stopped. */
	resume(): Promise<Result<void, MusicError>>;
	pause(): Promise<Result<void, MusicError>>;
	/** Stops and rewinds the current entry, keeping the queue. */
	stop(): Promise<Result<void, MusicError>>;
	/** Moves to `seconds` into the current entry. */
	seek(seconds: number): Promise<Result<void, MusicError>>;
	next(): Promise<Result<void, MusicError>>;
	/** Goes back to the previous entry, or to the start of this one once it played a while. */
	previous(): Promise<Result<void, MusicError>>;
	/** Changes shuffle, repeat or speed. */
	set(settings: PlayerSettings): Promise<Result<void, MusicError>>;
	state(): Promise<Result<MusicPlayerState, MusicError>>;
	/**
	 * Yields the state now and again on each change of status, entry, queue or setting;
	 * `currentTime` advances between them without an event. Ends when `signal` aborts.
	 *
	 * @example for await (let state of watched.data) render(state);
	 */
	watch(options?: MusicCallOptions): Promise<Result<AsyncIterable<MusicPlayerState>, MusicError>>;
	readonly queue: MusicQueue;
}

/**
 * Searches the Apple Music catalog in the user's storefront.
 *
 * @example let found = await music.search("debussy", { kinds: ["song", "album"], limit: 5 });
 */
export async function search(
	term: string,
	options: SearchOptions = {},
): Promise<Result<MusicSearchResults, MusicError>> {
	let { signal, ...rest } = options;
	return native<MusicSearchResults>("search", { term, ...rest }, signal);
}

/**
 * Items of `kind` in the user's library, a page at a time; their ids are library ids.
 *
 * @example let playlists = await music.library("playlist", { limit: 50 });
 */
export async function library<Kind extends MusicKind>(
	kind: Kind,
	options: PageOptions = {},
): Promise<Result<MusicItems[Kind][], MusicError>> {
	let { signal, ...rest } = options;
	return native<MusicItems[Kind][]>("library", { kind, ...rest }, signal);
}

/** The item `ref` names, from the catalog or the library. Fails with `not-found`. */
export async function get<Kind extends MusicKind>(
	ref: MusicItemRef<Kind>,
	options: MusicCallOptions = {},
): Promise<Result<MusicItems[Kind], MusicError>> {
	return native<MusicItems[Kind]>("get", { item: refArgs(ref) }, options.signal);
}

/** The songs of an album or playlist, in order. Fails with `not-found`. */
export async function tracks(
	ref: MusicItemRef<"album" | "playlist">,
	options: MusicCallOptions = {},
): Promise<Result<Song[], MusicError>> {
	return native<Song[]>("tracks", { item: refArgs(ref) }, options.signal);
}

/** Whether the account can play the catalog, or could subscribe to. */
export async function subscription(
	options: MusicCallOptions = {},
): Promise<Result<MusicSubscription, MusicError>> {
	return native<MusicSubscription>("subscription", {}, options.signal);
}

/** The app's player; there is one per app. */
export const player: MusicPlayer = {
	play: (items) => native("play", { items: items.map(refArgs) }),
	resume: () => native("resume"),
	pause: () => native("pause"),
	stop: () => native("stop"),
	seek: (seconds) => native("seek", { seconds }),
	next: () => native("next"),
	previous: () => native("previous"),
	set: (settings) => native("set", { ...settings }),
	state: () => native<MusicPlayerState>("state"),
	watch,
	queue: {
		entries: () => native<QueueEntry[]>("queue"),
		add: (items, options = {}) =>
			native("enqueue", { items: items.map(refArgs), position: options.position ?? "last" }),
		remove: (id) => native("dequeue", { id }),
		skipTo: (id) => native("skipTo", { id }),
		clear: () => native("clear"),
	},
};

/** Follows the player: the state Swift answers, then each `music` event until the end. */
async function watch(
	options: MusicCallOptions = {},
): Promise<Result<AsyncIterable<MusicPlayerState>, MusicError>> {
	let ended = followSignal(options.signal);
	let pending: MusicPlayerState[] = [];
	let inbox: { wake: (() => void) | null } = { wake: null };
	on(
		"music",
		(state) => {
			pending.push(state);
			inbox.wake?.();
		},
		{ signal: ended.signal },
	);
	let started = musicResult(
		await call<MusicPlayerState>("music", "watch", {}, { signal: ended.signal, ongoing: true }),
	);
	if (isFailure(started)) {
		ended.abort();
		return started;
	}
	pending.length = 0;
	return success(states(started.data, pending, inbox, ended));
}

/**
 * Yields `initial`, then each queued state as it arrives, until `ended` aborts; leaving the
 * loop early aborts it, which ends the host's watch.
 *
 * @yields The state now, then each change.
 */
async function* states(
	initial: MusicPlayerState,
	pending: MusicPlayerState[],
	inbox: { wake: (() => void) | null },
	ended: AbortController,
): AsyncGenerator<MusicPlayerState, void> {
	let wake = () => inbox.wake?.();
	ended.signal.addEventListener("abort", wake, { once: true });
	try {
		yield initial;
		for (;;) {
			if (pending.length === 0 && !ended.signal.aborted) {
				await new Promise<void>((resolve) => (inbox.wake = resolve));
			}
			if (ended.signal.aborted) return;
			let next = pending.shift();
			if (next !== undefined) yield next;
		}
	} finally {
		ended.abort();
	}
}

/** A controller that aborts with `signal`, or on its own when the watch ends. */
function followSignal(signal: AbortSignal | undefined): AbortController {
	let controller = new AbortController();
	if (signal === undefined) return controller;
	if (signal.aborted) controller.abort(signal.reason);
	else {
		signal.addEventListener("abort", () => controller.abort(signal.reason), {
			once: true,
			signal: controller.signal,
		});
	}
	return controller;
}

/** The wire form of a ref: only its kind, id and source, with the catalog as the default. */
function refArgs(ref: MusicItemRef): Record<string, unknown> {
	return { kind: ref.kind, id: ref.id, source: ref.source ?? "catalog" };
}

/** Sends `method` to the host's music module, its failure typed with this module's codes. */
async function native<Value = void>(
	method: string,
	args: Record<string, unknown> = {},
	signal?: AbortSignal,
): Promise<Result<Value, MusicError>> {
	return musicResult(await call<Value>("music", method, args, { signal }));
}

/** `result` with its failure typed as a `MusicError`; the host answers only those codes. */
function musicResult<Value>(result: Result<Value, NativeError>): Result<Value, MusicError> {
	return result as Result<Value, MusicError>;
}
