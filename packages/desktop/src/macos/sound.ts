/**
 * Short sound cues: the user's alert sound, a named system sound (Glass, Ping, Submarine…)
 * or one the app ships, the confirmation Mac apps play when an action completes. Sounds
 * overlap rather than cutting each other off, and a signal stops one early.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { NativeError, call } from "./call.js";

/** How `play()` plays a sound. */
export interface PlayOptions {
	/**
	 * From 0, silent, to 1, the sound's own level.
	 * @default 1
	 */
	volume?: number;
	/** Stops the sound when aborted, at any point while it plays. */
	signal?: AbortSignal;
}

/**
 * Starts the sound named `name`, looked up in the app bundle and then the user's, the
 * Mac's and the system's sound folders, and resolves once it plays. Fails with `not-found`
 * for an unknown name, `failed` when it cannot start, and `aborted` for an aborted signal.
 *
 * @example await sound.play("Glass");
 * @example await sound.play("Submarine", { signal: request.signal });
 */
export async function play(
	name: string,
	options: PlayOptions = {},
): Promise<Result<void, NativeError>> {
	let { signal, ...args } = options;
	if (signal === undefined) return call("sound", "play", { name, ...args });
	if (signal.aborted) return failure(new NativeError("aborted", "The sound was aborted."));
	let id = generateUUID();
	signal.addEventListener("abort", () => void call("sound", "stop", { id }), { once: true });
	return call("sound", "play", { name, ...args, id });
}

/** Plays the alert sound the user picked in System Settings, the cue for a refused action. */
export async function beep(): Promise<Result<void, NativeError>> {
	return call("sound", "beep");
}

/**
 * The names of the sounds `play()` accepts: those the app bundle ships and those installed
 * in the user's, the Mac's and the system's sound folders, sorted and unique.
 */
export async function names(): Promise<Result<string[], NativeError>> {
	return call<string[]>("sound", "names");
}
