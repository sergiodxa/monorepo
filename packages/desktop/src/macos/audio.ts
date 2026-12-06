/**
 * Microphone recordings to an M4A or WAV file, with level readings while they run as
 * `audio` events. Needs `permissions.microphone` in the config; the first recording asks
 * the user, and `speech.transcribe` turns the file into text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationInput } from "@sdxc/duration";
import type { Result } from "@sdxc/result";

import { toMs } from "@sdxc/duration";
import { isFailure, success } from "@sdxc/result";

import type { NativeError, NativeErrorCode } from "./call.js";

import { call } from "./call.js";
import { on } from "./events.js";

/** How `record` records. */
export interface RecordOptions {
	/** Where to write the file; a new file in the app's caches folder when left out. */
	path?: string;
	/**
	 * Replaces a file already at `path`; without it such a file fails the call with `exists`.
	 * @default false
	 */
	overwrite?: boolean;
	/** @default "m4a" */
	format?: "m4a" | "wav";
	/** Stops on its own after this long, ending with a `finished` event. */
	maxDuration?: DurationInput;
	/** Sends `level` events four times a second while recording. */
	levels?: boolean;
	/**
	 * Aborting ends the recording and deletes its file, with an `aborted` event; an
	 * already aborted signal fails with `aborted` before the microphone is touched.
	 */
	signal?: AbortSignal;
}

/**
 * A recording at one moment: `record` answers it `recording`, `recordings` lists the
 * running ones, and `stop` and the `audio` end event answer how it ended. `duration` is in
 * seconds; an `aborted` recording has no file, and a `failed` one carries the `error`.
 */
export interface Recording {
	id: string;
	path: string;
	duration: number;
	state: "recording" | "finished" | "aborted" | "failed";
	error?: { code: NativeErrorCode; message: string };
}

/** A recording `record` started, which `stop` ends. */
export interface ActiveRecording extends Recording {
	/**
	 * Stops the recording and answers how it ended. Fails with `not-found` once it ended
	 * another way: `maxDuration`, its signal, or a failure.
	 */
	stop(): Promise<Result<Recording, NativeError>>;
}

/**
 * One `audio` event: a `level` from 0 (silence) to 1 while `levels` is on, and the end of
 * every recording, whichever of `stop`, its signal, `maxDuration` or a failure ended it.
 */
export type AudioEvent =
	| { id: string; state: "level"; level: number; duration: number }
	| (Recording & { state: "finished" | "aborted" | "failed" });

/**
 * Starts recording from the microphone. Fails with `undeclared` without
 * `permissions.microphone`, `denied` once the user refused, `exists` for a taken `path`
 * without `overwrite`, and `aborted` when `signal` aborts before it starts.
 *
 * @example let recording = await audio.record({ maxDuration: "2 minutes", signal });
 */
export async function record(
	options: RecordOptions = {},
): Promise<Result<ActiveRecording, NativeError>> {
	let { signal, maxDuration, ...rest } = options;
	let args: Record<string, unknown> = { ...rest };
	if (maxDuration !== undefined) args.maxSeconds = toMs(maxDuration) / 1000;
	let ended = new AbortController();
	let started = await call<Recording>("audio", "record", args, {
		signal: signal === undefined ? ended.signal : AbortSignal.any([signal, ended.signal]),
		ongoing: true,
	});
	if (isFailure(started)) return started;
	let recording = started.data;
	on(
		"audio",
		(event) => {
			if (event.id === recording.id && event.state !== "level") ended.abort();
		},
		{ signal: ended.signal },
	);
	return success({
		...recording,
		async stop() {
			let result = await call<Recording>("audio", "stop", { id: recording.id });
			ended.abort();
			return result;
		},
	});
}

/** The recordings running now, each `recording` with its length so far. */
export async function recordings(): Promise<Result<Recording[], NativeError>> {
	return call<Recording[]>("audio", "recordings");
}
