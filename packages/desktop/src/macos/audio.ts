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
 * A recording at one moment: `recording` or `paused` while it runs, then how it ended.
 * `duration` is the recorded time in seconds, pauses left out; an `aborted` recording has
 * no file, and a `failed` one carries the `error`.
 */
export interface Recording {
	id: string;
	path: string;
	duration: number;
	state: "recording" | "paused" | "finished" | "aborted" | "failed";
	error?: { code: NativeErrorCode; message: string };
}

/** A recording `record` started: `pause` and `resume` keep the same file, `stop` ends it. */
export interface ActiveRecording extends Recording {
	/**
	 * Pauses into the same file and answers it `paused`, with a `paused` event; pausing a
	 * paused recording answers it unchanged. Fails with `not-found` once it ended.
	 */
	pause(): Promise<Result<Recording, NativeError>>;
	/**
	 * Resumes a paused recording and answers it `recording`, with a `recording` event;
	 * resuming a running one answers it unchanged. Fails with `not-found` once it ended.
	 */
	resume(): Promise<Result<Recording, NativeError>>;
	/**
	 * Stops the recording and answers how it ended. Fails with `not-found` once it ended
	 * another way: `maxDuration`, its signal, or a failure.
	 */
	stop(): Promise<Result<Recording, NativeError>>;
}

/**
 * One `audio` event: a `level` from 0 (silence) to 1 while `levels` is on, a recording
 * that paused or resumed, and the end of every recording, whatever ended it.
 */
export type AudioEvent =
	| { id: string; state: "level"; level: number; duration: number }
	| Recording;

/** The states a recording ends in, after which its signal is released. */
const ENDED_STATES = new Set<AudioEvent["state"]>(["finished", "aborted", "failed"]);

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
	let ended = followSignal(signal);
	let started = await call<Recording>("audio", "record", args, {
		signal: ended.signal,
		ongoing: true,
	});
	if (isFailure(started)) return started;
	let recording = started.data;
	on(
		"audio",
		(event) => {
			if (event.id === recording.id && ENDED_STATES.has(event.state)) ended.abort();
		},
		{ signal: ended.signal },
	);
	return success({
		...recording,
		async pause() {
			return call<Recording>("audio", "pause", { id: recording.id });
		},
		async resume() {
			return call<Recording>("audio", "resume", { id: recording.id });
		},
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

/**
 * A controller that aborts with `signal`'s reason, or on its own when the recording ends,
 * built from listeners so it runs on the WebKit of every supported macOS.
 */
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
