/**
 * Recognizes songs against the Shazam catalog: once from the microphone, continuously as
 * `shazam` events, or from an audio file. Needs `capabilities: ["shazamkit"]`, and the
 * microphone calls also `permissions.microphone`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A recognized song; a field the catalog lacks is `null`. */
export interface ShazamMatch {
	title: string | null;
	artist: string | null;
	album: string | null;
	genres: string[];
	artworkURL: string | null;
	appleMusicURL: string | null;
	/** The song's Apple Music catalog id, which `music.play` takes. */
	appleMusicID: string | null;
	webURL: string | null;
	isrc: string | null;
	shazamID: string | null;
	explicit: boolean;
	/** Seconds into the song where the recognized audio starts. */
	matchOffset: number;
}

/** How long `recognize` listens. */
export interface RecognizeOptions {
	/**
	 * Seconds to listen before answering `null`.
	 * @default 15
	 */
	seconds?: number;
}

/**
 * Listens on the microphone and answers the first song recognized, or `null` when none
 * was in time. Fails with `undeclared` without `permissions.microphone`, `denied` once refused.
 */
export async function recognize(
	options: RecognizeOptions = {},
): Promise<Result<ShazamMatch | null, NativeError>> {
	return call<ShazamMatch | null>("shazam", "recognize", { ...options });
}

/** Recognizes the song in the audio file at `path`, or answers `null`. */
export async function match(path: string): Promise<Result<ShazamMatch | null, NativeError>> {
	return call<ShazamMatch | null>("shazam", "match", { path });
}

/** Listens until `stop()`, emitting a `shazam` event for each song recognized. */
export async function listen(): Promise<Result<void, NativeError>> {
	return call("shazam", "listen");
}

/** Ends `listen()`; calling it while not listening succeeds too. */
export async function stop(): Promise<Result<void, NativeError>> {
	return call("shazam", "stop");
}
