/**
 * How `sdxc-bench compare` decides a measurement has enough calls: after a short warmup it times
 * calls until the median settles, so a call of a few milliseconds finishes in a fraction of a
 * second while a slow or drifting one still runs to the ceiling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { SampleOptions } from "./suite.js";

/**
 * When a measurement may stop early. `timeMs` is the ceiling and `minSamples` the calls timed
 * even past it, which a native harness receives as its fixed window.
 */
export interface AdaptiveOptions extends SampleOptions {
	/** Calls timed before the median is first checked. */
	settleSamples: number;
	/** Milliseconds of timed calls before the median is first checked. */
	settleMs: number;
	/** How far (as a fraction) the median may move between half and all of the calls. */
	tolerance: number;
	/** Calls kept per measurement, so a sub-microsecond call stops growing the sample array. */
	maxSamples: number;
}

/** The sampling every published measurement uses. */
export const SAMPLING: AdaptiveOptions = {
	warmupMs: 200,
	timeMs: 2_500,
	minSamples: 10,
	settleSamples: 30,
	settleMs: 300,
	tolerance: 0.01,
	maxSamples: 5_000,
};

/** The median of `samples`, without reordering them. */
function median(samples: number[]): number {
	let sorted = [...samples].sort((a, b) => a - b);
	let middle = sorted.length >> 1;
	return sorted.length % 2 === 1
		? (sorted[middle] ?? Number.NaN)
		: ((sorted[middle - 1] ?? Number.NaN) + (sorted[middle] ?? Number.NaN)) / 2;
}

/**
 * Whether the median of all `samples` lies within `tolerance` of the median of their first half:
 * a warmup still running, or a machine growing busier, moves the later calls away from the
 * earlier ones and keeps the measurement going.
 */
export function settled(samples: number[], tolerance: number): boolean {
	let all = median(samples);
	let firstHalf = median(samples.slice(0, samples.length >> 1));
	return Math.abs(all - firstHalf) <= tolerance * all;
}

/**
 * Times `call` after a warmup of at least 3 calls, until the median settles once
 * `settleSamples` calls and `settleMs` passed, or until `timeMs` passed and `minSamples` calls
 * were timed, whichever comes first; never more than `maxSamples` calls.
 *
 * @param call - One call of the work, resolving to its own duration in milliseconds.
 * @param now - The clock the windows are read from, in milliseconds.
 * @returns Each timed call's duration, in the order they ran.
 */
export async function sample(
	call: () => number | Promise<number>,
	options: AdaptiveOptions,
	now: () => number = () => performance.now(),
): Promise<number[]> {
	let start = now();
	for (let calls = 0; calls < 3 || now() - start < options.warmupMs; calls++) await call();
	let samples: number[] = [];
	let nextCheck = options.settleSamples;
	start = now();
	while (samples.length < options.maxSamples) {
		samples.push(await call());
		let elapsed = now() - start;
		if (elapsed >= options.timeMs && samples.length >= options.minSamples) break;
		if (samples.length < nextCheck || elapsed < options.settleMs) continue;
		if (settled(samples, options.tolerance)) break;
		nextCheck = Math.max(samples.length + 1, Math.floor(samples.length * 1.1));
	}
	return samples;
}
