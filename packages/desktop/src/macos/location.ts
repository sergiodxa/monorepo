/**
 * The Mac's position from Core Location: once with `current`, or as `location` events
 * between `watch` and `unwatch`. The first call asks the user when the config declares
 * `permissions.location`; a refusal fails with `denied` and Location Services off with `disabled`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** How close a fix must be: `best` takes longest, `low` (about a kilometer) is quickest. */
export type LocationAccuracy = "best" | "high" | "medium" | "low";

/** A position, with each reading Core Location could not take as `null`. */
export interface Position {
	latitude: number;
	longitude: number;
	/** The radius in meters the true position lies within. */
	accuracy: number;
	/** Meters above sea level. */
	altitude: number | null;
	altitudeAccuracy: number | null;
	/** Meters per second. */
	speed: number | null;
	/** Degrees clockwise from true north. */
	course: number | null;
	/** When the fix was taken, in milliseconds since the epoch. */
	timestamp: number;
}

/** What `current` takes. */
export interface CurrentOptions {
	/** @default "high" */
	accuracy?: LocationAccuracy;
	/**
	 * Seconds to wait for a fix before failing with `timeout`.
	 * @default 30
	 */
	timeout?: number;
}

/** What `watch` takes. */
export interface WatchOptions {
	/** @default "high" */
	accuracy?: LocationAccuracy;
	/** Meters the Mac must move before the next event; every update arrives without it. */
	distance?: number;
}

/** One fix at the asked accuracy. */
export async function current(
	options: CurrentOptions = {},
): Promise<Result<Position, NativeError>> {
	return call<Position>("location", "current", { ...options });
}

/**
 * Starts sending a `location` event with each new position until `unwatch()`. A second
 * call changes the accuracy and distance of the one stream every listener shares.
 */
export async function watch(options: WatchOptions = {}): Promise<Result<void, NativeError>> {
	return call("location", "watch", { ...options });
}

/** Stops the `location` events `watch` started. */
export async function unwatch(): Promise<Result<void, NativeError>> {
	return call("location", "unwatch");
}
