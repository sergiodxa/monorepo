/**
 * Recognizes songs against the Shazam catalog, from the microphone, an audio file or audio
 * bytes, once or as an async iterable, and saves them to the user's Shazam library. Needs
 * `capabilities: ["shazamkit"]`, and the microphone calls also `permissions.microphone`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { bytesToBase64 } from "../base64.js";

import { NativeError, call } from "./call.js";
import { on } from "./events.js";

/** A recognized song; a field the catalog lacks is `null`. */
export interface Song {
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
	/** The id `addToLibrary` saves the song by. */
	shazamID: string | null;
	explicit: boolean;
	/** Seconds into the song where the recognized audio starts. */
	matchOffset: number;
}

/** One `shazam` event: a song recognized by the `listen` iterable `id`, which reads these for you. */
export interface ShazamEvent {
	id: string;
	song: Song;
}

/** Aborting closes the microphone or stops reading the audio, and the call fails with `cancelled`. */
interface Cancellable {
	signal?: AbortSignal;
}

/** Recognizes what the microphone hears. */
export interface MicrophoneSource extends Cancellable {
	/**
	 * Seconds to listen before answering `null`.
	 * @default 15
	 */
	seconds?: number;
	file?: never;
	audio?: never;
}

/** Recognizes the audio file at `file`, a path that may start with `~`. */
export interface FileSource extends Cancellable {
	file: string;
	seconds?: never;
	audio?: never;
}

/** Recognizes encoded audio bytes (M4A, MP3, WAV, AIFF, CAF or FLAC), such as a recording a page uploaded. */
export interface AudioSource extends Cancellable {
	audio: Uint8Array;
	seconds?: never;
	file?: never;
}

/** Where `recognize` takes the audio from: the microphone unless `file` or `audio` is given. */
export type RecognizeOptions = MicrophoneSource | FileSource | AudioSource;

/** Ends a `listen` iterable when aborted, after the songs already recognized. */
export interface ListenOptions extends Cancellable {}

/** The failure an already aborted signal answers, matching what Swift answers mid-call. */
function cancelled(): Result<never, NativeError> {
	return failure(new NativeError("cancelled", "The recognition was aborted."));
}

/**
 * The first song recognized, or `null` when none matched: in `seconds` on the microphone,
 * or anywhere in the file or bytes. Fails with `undeclared` without `permissions.microphone`,
 * `denied` once refused, `not-found` and `unreadable` for audio, `cancelled`, or `failed`.
 *
 * @example let heard = await shazam.recognize({ seconds: 10, signal: ctx.request.signal });
 * @example let clip = await shazam.recognize({ file: "~/Music/clip.m4a" });
 */
export async function recognize(
	options: RecognizeOptions = {},
): Promise<Result<Song | null, NativeError>> {
	let { signal, file, audio, seconds } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let abort = () => void call("shazam", "cancel", { id });
	signal?.addEventListener("abort", abort, { once: true });
	let source = sourceArgs(file, audio, seconds);
	let song = await call<Song | null>("shazam", "recognize", { id, ...source });
	signal?.removeEventListener("abort", abort);
	return song;
}

/** The arguments Swift reads for each source; bytes cross as base64. */
function sourceArgs(
	file: string | undefined,
	audio: Uint8Array | undefined,
	seconds: number | undefined,
): Record<string, unknown> {
	if (file !== undefined) return { path: file };
	if (audio !== undefined) return { audio: bytesToBase64(audio) };
	return seconds === undefined ? {} : { seconds };
}

/** Songs recognized and not yet read, and how a waiting reader is woken. */
interface Inbox {
	songs: Song[];
	ended: boolean;
	wake: (() => void) | null;
}

/**
 * Listens on the microphone with a session of its own and answers every song it recognizes,
 * until `signal` aborts or the loop breaks; either closes the microphone. Audio that matches
 * nothing is skipped. Fails to start with `undeclared`, `denied` or `cancelled`.
 *
 * @example for await (let song of songs.data) log(song.title);
 */
export async function listen(
	options: ListenOptions = {},
): Promise<Result<AsyncIterable<Song>, NativeError>> {
	let { signal } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let inbox: Inbox = { songs: [], ended: false, wake: null };
	let off = on("shazam", (event) => {
		if (event.id !== id) return;
		inbox.songs.push(event.song);
		inbox.wake?.();
	});
	let stopped = false;
	let stop = () => {
		if (stopped) return;
		stopped = true;
		off();
		signal?.removeEventListener("abort", stop);
		inbox.ended = true;
		inbox.wake?.();
		void call("shazam", "cancel", { id });
	};
	signal?.addEventListener("abort", stop, { once: true });
	let started = await call("shazam", "listen", { id });
	if (isFailure(started)) {
		off();
		signal?.removeEventListener("abort", stop);
		return started;
	}
	if (signal?.aborted) stop();
	return success(drain(inbox, stop));
}

/**
 * Yields each song in `inbox` as it arrives and ends once it is closed; leaving the loop
 * early runs `stop`, so the microphone closes with it.
 *
 * @yields The next recognized song.
 */
async function* drain(inbox: Inbox, stop: () => void): AsyncGenerator<Song, void> {
	try {
		for (;;) {
			let song = inbox.songs.shift();
			if (song !== undefined) yield song;
			else if (inbox.ended) return;
			else await new Promise<void>((resolve) => (inbox.wake = resolve));
		}
	} finally {
		stop();
	}
}

/**
 * Saves `song` to the user's Shazam library, where the Shazam app and Control Center list it.
 * Fails with `invalid` for a song without a `shazamID`, or `failed`.
 */
export async function addToLibrary(song: Song): Promise<Result<void, NativeError>> {
	if (song.shazamID === null) {
		return failure(new NativeError("invalid", "Only a song with a shazamID can be saved."));
	}
	return call("shazam", "addToLibrary", { song });
}
