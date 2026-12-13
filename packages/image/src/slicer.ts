/**
 * The slicer every codec asks after each unit of work whether to yield, so a decode or encode
 * shares the thread with a page or a Worker's other requests and stops when its signal aborts.
 * It counts pixels beside the clock because workerd freezes `performance.now()` while code runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { ImageCodec } from "./image.js";

import { ImageError } from "./image.js";

/**
 * Pixels a codec is assumed to finish per millisecond when the clock cannot tell. Kept below
 * the slowest measured codec (a 2400 × 1029 WebP at about 35 000 per ms), so a slice on a
 * frozen clock ends at or before its budget.
 */
const DEFAULT_PIXELS_PER_MS = 20_000;

/** Milliseconds of work between yields: half a 60 Hz frame, leaving the rest to the page. */
const DEFAULT_BUDGET_MS = 8;

/** The one `MessageChannel` every slicer posts through, and the yields waiting on it. */
const CHANNEL: { channel?: MessageChannel; waiting: Array<() => void> } = { waiting: [] };

/** Decides when a codec's loop yields to the event loop, and yields. */
export interface Slicer {
	/**
	 * Called after each unit with the pixels it covered; true once the budget is spent by the
	 * clock or by the pixel count, or the signal aborted. Allocates nothing.
	 */
	due(pixels: number): boolean;
	/**
	 * Yields to the event loop and starts a new slice; a failure with code `"aborted"` once the
	 * signal aborts, checked before and after yielding.
	 */
	yield(): Promise<Result<void, ImageError>>;
}

/** The types {@link createSlicer} takes. */
export namespace Slicer {
	/** The run options, plus the codec's speed for runtimes whose clock stands still. */
	export interface Options extends ImageCodec.RunOptions {
		/**
		 * Pixels the codec finishes per millisecond; with `budget`, the pixel count that ends a
		 * slice when the clock has not moved.
		 *
		 * @default 20000
		 */
		pixelsPerMs?: number;
	}
}

/**
 * A slicer for one decode or encode. `budget: Infinity` never yields, though an aborted
 * signal still ends the work at the next unit.
 *
 * @param format - The codec's `format`, which an `"aborted"` error reports
 * @example let slicer = createSlicer("jpeg", { signal, budget: 8 });
 * @example if (slicer.due(width * 16)) { let resumed = await slicer.yield(); if (isFailure(resumed)) return resumed; }
 */
export function createSlicer(format: string, options: Slicer.Options = {}): Slicer {
	let signal = options.signal;
	let budget = options.budget ?? DEFAULT_BUDGET_MS;
	let limit = budget * (options.pixelsPerMs ?? DEFAULT_PIXELS_PER_MS);
	let unbounded = budget === Infinity;
	let start = performance.now();
	let pixels = 0;

	/** The failure for an aborted signal, carrying its reason as `cause`. */
	function aborted(): Result<void, ImageError> {
		return failure(
			new ImageError(format, "aborted", `The ${format} work was aborted`, {
				cause: signal?.reason,
			}),
		);
	}

	return {
		due(covered) {
			if (signal?.aborted) return true;
			if (unbounded) return false;
			pixels += covered;
			if (pixels >= limit) return true;
			return performance.now() - start >= budget;
		},
		async yield() {
			if (signal?.aborted) return aborted();
			await tick();
			if (signal?.aborted) return aborted();
			start = performance.now();
			pixels = 0;
			return success(undefined);
		},
	};
}

/**
 * One turn of the event loop: `scheduler.yield()` where the runtime has it, a `MessageChannel`
 * message otherwise, which no runtime clamps the way browsers clamp nested `setTimeout`.
 */
function tick(): Promise<void> {
	let scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
	if (typeof scheduler?.yield === "function") return scheduler.yield();
	if (typeof MessageChannel === "function") return post();
	return new Promise((resolve) => setTimeout(resolve, 0));
}

/**
 * Resolves on the shared channel's next message. The port holds a process open only while a
 * yield waits on it, so a Node script ends once its decode does.
 */
function post(): Promise<void> {
	let channel = CHANNEL.channel ?? open();
	return new Promise((resolve) => {
		if (CHANNEL.waiting.length === 0) ref(channel.port1, true);
		CHANNEL.waiting.push(resolve);
		channel.port2.postMessage(null);
	});
}

/** Creates the shared channel; each message resolves the oldest waiting yield. */
function open(): MessageChannel {
	let channel = new MessageChannel();
	channel.port1.onmessage = () => {
		CHANNEL.waiting.shift()?.();
		if (CHANNEL.waiting.length === 0) ref(channel.port1, false);
	};
	ref(channel.port1, false);
	ref(channel.port2, false);
	CHANNEL.channel = channel;
	return channel;
}

/** Node's `ref`/`unref` on a port, where the runtime has them. */
function ref(port: MessagePort, held: boolean): void {
	let handle = port as MessagePort & { ref?: () => void; unref?: () => void };
	if (held) handle.ref?.();
	else handle.unref?.();
}
