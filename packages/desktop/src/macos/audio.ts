/**
 * Microphone recordings to an M4A or WAV file, with level readings while they run as
 * `audio` events. Needs `permissions.microphone` in the config; the first recording asks
 * the user, and `speech.transcribe` turns the file into text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** How `record` records. */
export interface RecordOptions {
	/** Where to write the file; a new file in the app's caches folder when left out. */
	path?: string;
	/** @default "m4a" */
	format?: "m4a" | "wav";
	/** Stops on its own after this many seconds, ending with a `finished` event. */
	maxSeconds?: number;
	/** Sends `level` events four times a second while recording. */
	levels?: boolean;
}

/** A recording that started. */
export interface Recording {
	id: string;
	path: string;
}

/** A recording that ended, with its length in seconds. */
export interface FinishedRecording {
	id: string;
	path: string;
	duration: number;
	state: "finished" | "cancelled" | "failed";
}

/**
 * One `audio` event: a `level` from 0 (silence) to 1 while `levels` is on, and the end of
 * every recording, whichever of `stop`, `cancel`, `maxSeconds` or a failure ended it.
 */
export type AudioEvent =
	| { id: string; state: "level"; level: number; duration: number }
	| (FinishedRecording & { error?: string });

/**
 * Starts recording from the microphone. Fails with `undeclared` without
 * `permissions.microphone` and `denied` once the user refused.
 */
export async function record(options: RecordOptions = {}): Promise<Result<Recording, NativeError>> {
	return call<Recording>("audio", "record", { ...options });
}

/** Stops a recording and answers its file and length. Fails with `not-found` for an ended one. */
export async function stop(id: string): Promise<Result<FinishedRecording, NativeError>> {
	return call<FinishedRecording>("audio", "stop", { id });
}

/** Stops a recording and deletes its file. */
export async function cancel(id: string): Promise<Result<void, NativeError>> {
	return call("audio", "cancel", { id });
}

/** The recordings running now, with their length so far. */
export async function recordings(): Promise<
	Result<{ id: string; path: string; duration: number }[], NativeError>
> {
	return call<{ id: string; path: string; duration: number }[]>("audio", "recordings");
}
