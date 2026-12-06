/**
 * Reads text aloud with the system voices, transcribes audio files and dictates from the
 * microphone. Each `say` settles once its text was spoken, so a route can await a whole
 * reading; text said while speaking waits its turn, and a `signal` drops one reading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { NativeError, call } from "./call.js";
import { on } from "./events.js";

declare module "./events.js" {
	interface DesktopEvents {
		/** How the reading being spoken is going: its start, each word, a pause and its end. */
		speech: SpeechEvent;
		/** What a `speech.listen` iterable heard so far, which it reads for you. */
		"speech-heard": SpeechHeard;
	}
}

/** An installed voice. */
export interface Voice {
	/** What `say` takes as `voice`. */
	id: string;
	name: string;
	/** A BCP 47 tag such as `"en-US"`. */
	language: string;
	/** `enhanced` and `premium` voices are larger downloads that sound more natural. */
	quality: "default" | "enhanced" | "premium";
	/** The voice `say` reads with when given neither `voice` nor `language`; one voice at most. */
	default: boolean;
}

/** Aborting ends the work on the Mac too, and the call fails with `cancelled`. */
interface Cancellable {
	signal?: AbortSignal;
}

/** How `say` reads. */
export interface SayOptions extends Cancellable {
	/** A voice id from `voices()`; fails with `not-found` for one that is not installed. */
	voice?: string;
	/** A BCP 47 tag picking the system's voice for that language, used without `voice`. */
	language?: string;
	/**
	 * Speed relative to normal speech, clamped to what the synthesizer allows.
	 * @default 1
	 */
	rate?: number;
	/**
	 * From 0.5 to 2.
	 * @default 1
	 */
	pitch?: number;
	/**
	 * From 0 to 1.
	 * @default 1
	 */
	volume?: number;
}

/**
 * One `speech` event. `start` carries the text about to be read, `word` the range of the word
 * being spoken in that text (UTF-16 offsets, as `String.prototype.slice` takes them), and
 * `end` or `cancel` closes every reading, so a page can highlight along.
 */
export type SpeechEvent =
	| { type: "start"; text: string }
	| { type: "word"; start: number; length: number }
	| { type: "pause" | "resume" | "end" | "cancel" };

/** One `speech-heard` event for the `listen` iterable `id`: the transcript so far, or why it ended. */
export type SpeechHeard =
	| { id: string; text: string; final: boolean }
	| { id: string; error: string };

/** The failure an already aborted signal answers, matching what Swift answers mid-call. */
function cancelled(): Result<never, NativeError> {
	return failure(new NativeError("cancelled", "The speech call was aborted."));
}

/** Runs `method` under its own id, so aborting `signal` cancels that one call on the Mac. */
async function cancellable<Value>(
	method: string,
	args: Record<string, unknown>,
	signal: AbortSignal | undefined,
): Promise<Result<Value, NativeError>> {
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let abort = () => void call("speech", "cancel", { id });
	signal?.addEventListener("abort", abort, { once: true });
	let answer = await call<Value>("speech", method, { ...args, id });
	signal?.removeEventListener("abort", abort);
	return answer;
}

/**
 * Speaks `text` after the readings already waiting, and settles once it was spoken through.
 * Aborting `signal` cuts it off, or drops it from the queue, and fails with `cancelled`.
 *
 * @example await speech.say(note.body, { signal: ctx.request.signal });
 */
export async function say(
	text: string,
	options: SayOptions = {},
): Promise<Result<void, NativeError>> {
	let { signal, ...rest } = options;
	return cancellable("say", { text, ...rest }, signal);
}

/** Pauses the reading at the end of the word being spoken; `resume` picks it up there. */
export async function pause(): Promise<Result<void, NativeError>> {
	return call("speech", "pause");
}

/** Continues a paused reading. */
export async function resume(): Promise<Result<void, NativeError>> {
	return call("speech", "resume");
}

/** Whether a `say` is being read right now, paused or not. */
export async function speaking(): Promise<Result<boolean, NativeError>> {
	return call<boolean>("speech", "speaking");
}

/** Every installed voice. */
export async function voices(): Promise<Result<Voice[], NativeError>> {
	return call<Voice[]>("speech", "voices");
}

/** A recognized word with its start and length in seconds. */
export interface TranscriptSegment {
	text: string;
	start: number;
	duration: number;
	/** From 0 to 1. */
	confidence: number;
}

/** A transcript of an audio file. */
export interface Transcript {
	text: string;
	segments: TranscriptSegment[];
	/** The BCP 47 tag the audio was recognized in. */
	language: string;
	/** Whether recognition ran on the Mac; `false` means Apple's servers heard the audio. */
	onDevice: boolean;
}

/** Which language recognition listens for, and where it runs. */
interface RecognitionOptions extends Cancellable {
	/** A BCP 47 tag such as `"es-ES"`; the user's current locale when left out. */
	language?: string;
	/**
	 * Recognizes on the Mac when it has the language's model, and on Apple's servers otherwise;
	 * `false` sends the audio to Apple's servers.
	 * @default true
	 */
	preferOnDevice?: boolean;
}

/** How `transcribe` listens. */
export interface TranscribeOptions extends RecognitionOptions {}

/**
 * The words in the audio file at `path`, such as one `audio.stop()` answered. Needs
 * `permissions.speechRecognition` (`undeclared` without it) and asks the user the first time.
 *
 * @example let memo = await speech.transcribe(recording.path, { signal: ctx.request.signal });
 */
export async function transcribe(
	path: string,
	options: TranscribeOptions = {},
): Promise<Result<Transcript, NativeError>> {
	let { signal, ...rest } = options;
	return cancellable<Transcript>("transcribe", { path, ...rest }, signal);
}

/** How `listen` dictates. */
export interface ListenOptions extends RecognitionOptions {}

/**
 * What `listen` heard so far: each value holds the whole transcript, revised as the user
 * speaks, and `final` marks the last one.
 */
export interface Dictation {
	text: string;
	final: boolean;
}

/** Transcripts heard and not yet read, and how a waiting reader is woken. */
interface Inbox {
	heard: Dictation[];
	ended: boolean;
	wake: (() => void) | null;
}

/**
 * Dictates from the microphone, answering the transcript each time recognition revises it,
 * until `signal` aborts, the loop breaks or a `final` transcript arrives. Needs
 * `permissions.microphone` and `permissions.speechRecognition`; fails to start with `undeclared`,
 * `denied`, `unsupported` or `cancelled`.
 *
 * @example for await (let heard of dictation.data) input.value = heard.text;
 */
export async function listen(
	options: ListenOptions = {},
): Promise<Result<AsyncIterable<Dictation>, NativeError>> {
	let { signal, ...rest } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let inbox: Inbox = { heard: [], ended: false, wake: null };
	let close = () => {
		inbox.ended = true;
		inbox.wake?.();
	};
	let off = on("speech-heard", (event) => {
		if (event.id !== id) return;
		if ("text" in event) inbox.heard.push({ text: event.text, final: event.final });
		if (!("text" in event) || event.final) close();
		else inbox.wake?.();
	});
	let stopped = false;
	let stop = () => {
		if (stopped) return;
		stopped = true;
		off();
		signal?.removeEventListener("abort", stop);
		close();
		void call("speech", "cancel", { id });
	};
	signal?.addEventListener("abort", stop, { once: true });
	let started = await call("speech", "listen", { ...rest, id });
	if (isFailure(started)) {
		off();
		signal?.removeEventListener("abort", stop);
		return started;
	}
	if (signal?.aborted) stop();
	return success(drain(inbox, stop));
}

/**
 * Yields each transcript in `inbox` as it arrives and ends once it is closed; leaving the
 * loop early runs `stop`, so the microphone closes with it.
 *
 * @yields The transcript heard so far.
 */
async function* drain(inbox: Inbox, stop: () => void): AsyncGenerator<Dictation, void> {
	try {
		for (;;) {
			let heard = inbox.heard.shift();
			if (heard !== undefined) yield heard;
			else if (inbox.ended) return;
			else await new Promise<void>((resolve) => (inbox.wake = resolve));
		}
	} finally {
		stop();
	}
}
