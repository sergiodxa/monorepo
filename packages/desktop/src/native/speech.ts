/**
 * Reads text aloud with the system voices. `say` settles when the text was spoken or
 * `stop()` cut it off, so a route can await a whole reading; text said while speaking
 * waits its turn.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** An installed voice. */
export interface Voice {
	/** What `say` takes as `voice`. */
	id: string;
	name: string;
	/** A BCP 47 tag such as `"en-US"`. */
	language: string;
	/** `enhanced` and `premium` voices are larger downloads that sound more natural. */
	quality: "default" | "enhanced" | "premium";
}

/** How `say` reads. */
export interface SayOptions {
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

/** How a `say` ended: `finished: false` when `stop()` cut it off. */
export interface SayResult {
	finished: boolean;
}

/** Speaks `text` and settles once it was spoken through or stopped. */
export async function say(
	text: string,
	options: SayOptions = {},
): Promise<Result<SayResult, NativeError>> {
	return call<SayResult>("speech", "say", { text, ...options });
}

/** Stops speaking at once and drops the queued text; every pending `say` settles unfinished. */
export async function stop(): Promise<Result<void, NativeError>> {
	return call("speech", "stop");
}

/** Whether a `say` is being spoken right now. */
export async function speaking(): Promise<Result<boolean, NativeError>> {
	return call<boolean>("speech", "speaking");
}

/** Every installed voice. */
export async function voices(): Promise<Result<Voice[], NativeError>> {
	return call<Voice[]>("speech", "voices");
}
