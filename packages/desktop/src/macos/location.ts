/**
 * The Mac's position from Core Location: one fix with `current`, or every new one through the
 * async iterable `watch` answers until its signal aborts. The first call asks the user when the
 * config declares `permissions.location`; a refusal fails with `denied`, Location Services off with `disabled`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { NativeError, call } from "./call.js";
import { on } from "./events.js";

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
	/** Degrees clockwise from true north the Mac is moving toward. */
	heading: number | null;
	/** `true` when the user granted only approximate location, which blurs the fix to a few kilometers. */
	approximate: boolean;
	/** When the fix was taken, in whole milliseconds since the epoch. */
	timestamp: number;
}

/** One `location` event: a position for the `watch` iterable `id`, or the failure that ended it. */
export type LocationEvent =
	| { id: string; position: Position }
	| { id: string; error: { code: string; message: string } };

/** Aborting ends the call on the Swift side too, and a pending call fails with `cancelled`. */
interface Cancellable {
	signal?: AbortSignal;
}

/** What `current` takes. */
export interface CurrentOptions extends Cancellable {
	/** @default "high" */
	accuracy?: LocationAccuracy;
	/**
	 * Milliseconds to wait for a fix before failing with `timeout`.
	 * @default 30000
	 */
	timeout?: number;
	/**
	 * Milliseconds old a fix Core Location already holds may be to answer at once.
	 * @default 0
	 */
	maximumAge?: number;
}

/** What `watch` takes; each watch keeps its own accuracy and distance. */
export interface WatchOptions extends Cancellable {
	/** @default "high" */
	accuracy?: LocationAccuracy;
	/** Meters the Mac must move before the next position; every update arrives without it. */
	distance?: number;
}

/** The failure an already aborted signal answers, matching what Swift answers mid-call. */
function cancelled(): Result<never, NativeError> {
	return failure(new NativeError("cancelled", "The location request was aborted."));
}

/**
 * One fix at the asked accuracy, or a held one within `maximumAge`. Fails with `undeclared`,
 * `disabled`, `denied`, `timeout`, `cancelled` or `failed`.
 *
 * @example let here = await location.current({ accuracy: "medium", signal: ctx.request.signal });
 */
export async function current(
	options: CurrentOptions = {},
): Promise<Result<Position, NativeError>> {
	let { signal, ...rest } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let abort = () => void call("location", "cancel", { id });
	signal?.addEventListener("abort", abort, { once: true });
	let position = await call<Position>("location", "current", { ...rest, id });
	signal?.removeEventListener("abort", abort);
	return position;
}

/** Positions received and not yet read, how a waiting reader is woken, and why the watch ended. */
interface Inbox {
	positions: Position[];
	ended: boolean;
	error: NativeError | null;
	wake: (() => void) | null;
}

/**
 * Answers every new position until `signal` aborts or the loop breaks; either stops this watch
 * alone. Fails to start with `undeclared`, `disabled`, `denied` or `cancelled`; losing permission
 * mid-watch makes the loop throw a `NativeError` with `denied`.
 *
 * @example for await (let position of positions.data) track(position.latitude, position.longitude);
 */
export async function watch(
	options: WatchOptions = {},
): Promise<Result<AsyncIterable<Position>, NativeError>> {
	let { signal, ...rest } = options;
	if (signal?.aborted) return cancelled();
	let id = generateUUID();
	let inbox: Inbox = { positions: [], ended: false, error: null, wake: null };
	let off = on("location", (event) => {
		if (event.id !== id) return;
		if ("position" in event) inbox.positions.push(event.position);
		else {
			inbox.error = new NativeError(event.error.code, event.error.message);
			inbox.ended = true;
		}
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
		void call("location", "cancel", { id });
	};
	signal?.addEventListener("abort", stop, { once: true });
	let started = await call("location", "watch", { ...rest, id });
	if (isFailure(started)) {
		off();
		signal?.removeEventListener("abort", stop);
		return started;
	}
	if (signal?.aborted) stop();
	return success(drain(inbox, stop));
}

/**
 * Yields each position in `inbox` as it arrives, ends once it is closed and throws the failure
 * that closed it; leaving the loop early runs `stop`, so the watch ends with it.
 *
 * @yields The next position.
 */
async function* drain(inbox: Inbox, stop: () => void): AsyncGenerator<Position, void> {
	try {
		for (;;) {
			let position = inbox.positions.shift();
			if (position !== undefined) yield position;
			else if (inbox.error !== null) throw inbox.error;
			else if (inbox.ended) return;
			else await new Promise<void>((resolve) => (inbox.wake = resolve));
		}
	} finally {
		stop();
	}
}
