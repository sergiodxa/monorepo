/**
 * What the app is playing, shown in Control Center's Now Playing and answered by the media
 * keys. `set` describes the item, `enableCommands` picks the controls macOS offers, and each
 * one chosen arrives as a `media-command` event.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A control Now Playing and the media keys offer. */
export type MediaCommand =
	| "play"
	| "pause"
	| "toggle"
	| "next"
	| "previous"
	| "seek"
	| "skip-forward"
	| "skip-backward";

/** A control the user chose; `seek` carries the position in seconds they moved to. */
export interface MediaCommandEvent {
	command: MediaCommand;
	position?: number;
}

/** The item Now Playing shows. */
export interface NowPlayingInfo {
	title: string;
	artist?: string;
	album?: string;
	/** Seconds. */
	duration?: number;
	/** Seconds played, from which macOS advances the progress bar at `rate`. */
	elapsed?: number;
	/**
	 * `1` reads as playing, `0` as paused.
	 * @default 1
	 */
	rate?: number;
	/** A base64-encoded PNG or JPEG. */
	artwork?: string;
}

/** Replaces what Now Playing shows, making the app the target of the media keys. */
export async function set(info: NowPlayingInfo): Promise<Result<void, NativeError>> {
	return call("nowPlaying", "set", { ...info });
}

/** Removes the app from Now Playing. */
export async function clear(): Promise<Result<void, NativeError>> {
	return call("nowPlaying", "clear");
}

/**
 * Offers exactly `commands` in Now Playing and on the media keys, each emitting a
 * `media-command` event; the rest are turned off. Fails with `invalid` for an unknown name.
 */
export async function enableCommands(
	commands: readonly MediaCommand[],
): Promise<Result<void, NativeError>> {
	return call("nowPlaying", "enableCommands", { commands: [...commands] });
}
