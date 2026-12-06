/**
 * Short sound cues: a named system sound (Glass, Ping, Submarine…) or one the app ships,
 * the confirmation Mac apps play when an action completes. Sounds overlap rather than
 * cutting each other off.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** How `play()` plays a sound. */
export interface PlayOptions {
	/**
	 * From 0, silent, to 1, the sound's own level.
	 * @default 1
	 */
	volume?: number;
}

/**
 * Plays the sound named `name`, looked up in the app bundle and then the user's, the
 * Mac's and the system's sound folders. Fails with `not-found` for an unknown name.
 *
 * @example await sound.play("Glass");
 */
export async function play(
	name: string,
	options: PlayOptions = {},
): Promise<Result<void, NativeError>> {
	return call("sound", "play", { name, ...options });
}

/** The names of the sounds installed on this Mac, which `play()` accepts, sorted. */
export async function names(): Promise<Result<string[], NativeError>> {
	return call<string[]>("sound", "names");
}
