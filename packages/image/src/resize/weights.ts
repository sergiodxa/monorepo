/**
 * The fixed-point weight tables one axis of a resize applies: for every output pixel, the first
 * source pixel it reads, how many it reads, and a 14-bit weight for each, summing to exactly
 * one. Built once per resize, so the inner loops only multiply and add integers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { FilterName } from "./filters.js";

import { KERNELS } from "./filters.js";

/** Fraction bits of a weight: one is `1 << 14`, leaving room for negative lobes in an `Int16`. */
export const WEIGHT_BITS = 14;

/** A weight of exactly one. */
export const WEIGHT_ONE = 1 << WEIGHT_BITS;

/**
 * One axis's tables. Output `i` reads source pixels `starts[i]` to `starts[i] + counts[i] - 1`
 * with weights from `weights[i * stride]`; window ends never move backwards as `i` grows, so
 * rows can be consumed top to bottom and dropped once passed.
 */
export interface Axis {
	starts: Int32Array;
	counts: Int32Array;
	weights: Int16Array;
	stride: number;
}

/**
 * The tables for scaling `span` source pixels from `offset` onto `length` output pixels. Taps
 * past either end of the source read its edge pixel, so edges keep their colour instead of
 * fading toward black, and windows are trimmed of weights that round to zero.
 *
 * @param sourceLength - The source's full width or height, which bounds every window
 * @param offset - Where the scaled span starts in the source, fractional for a centered crop
 */
export function axisWeights(
	sourceLength: number,
	length: number,
	offset: number,
	span: number,
	filter: FilterName,
): Axis {
	let windows: Array<{ start: number; values: Float64Array }> = [];
	let scale = span / length;
	for (let index = 0; index < length; index++) {
		let center = offset + (index + 0.5) * scale;
		windows.push(
			filter === "box"
				? boxWindow(sourceLength, center, scale)
				: sampledWindow(sourceLength, center, scale, filter),
		);
	}
	return quantize(windows, length);
}

/**
 * Raw weights of one output pixel: the kernel, widened by the scale when shrinking so it
 * averages every source pixel it covers, sampled at source pixel centers and folded onto the
 * edges.
 */
function sampledWindow(
	sourceLength: number,
	center: number,
	scale: number,
	filter: Exclude<FilterName, "box">,
): { start: number; values: Float64Array } {
	let kernel = KERNELS[filter];
	let stretch = Math.max(1, scale);
	let support = kernel.radius * stretch;
	let left = Math.floor(center - support);
	let right = Math.ceil(center + support);
	let start = Math.max(0, left);
	let end = Math.min(sourceLength, right);
	let values = new Float64Array(end - start);
	for (let source = left; source < right; source++) {
		let weight = kernel.weight((source + 0.5 - center) / stretch);
		let folded = Math.min(sourceLength - 1, Math.max(0, source));
		values[folded - start] = (values[folded - start] as number) + weight;
	}
	return { start, values };
}

/**
 * Raw weights of one output pixel under the box filter: how much of each source pixel the
 * output's footprint, `scale` source pixels wide around `center`, covers.
 */
function boxWindow(
	sourceLength: number,
	center: number,
	scale: number,
): { start: number; values: Float64Array } {
	let from = center - scale / 2;
	let to = center + scale / 2;
	let left = Math.floor(from);
	let right = Math.ceil(to);
	let start = Math.max(0, Math.min(sourceLength - 1, left));
	let end = Math.max(start + 1, Math.min(sourceLength, right));
	let values = new Float64Array(end - start);
	for (let source = left; source < right; source++) {
		let covered = Math.min(to, source + 1) - Math.max(from, source);
		if (covered <= 0) continue;
		let folded = Math.min(sourceLength - 1, Math.max(0, source));
		values[folded - start] = (values[folded - start] as number) + covered;
	}
	return { start, values };
}

/**
 * Normalizes each window to sum to one and rounds its running sum to {@link WEIGHT_BITS} bits,
 * so taps sum to exactly one and no prefix drifts by more than half a unit even when a huge
 * ratio makes every tap smaller than one; trims zero taps and keeps window ends monotonic.
 */
function quantize(windows: Array<{ start: number; values: Float64Array }>, length: number): Axis {
	let starts = new Int32Array(length);
	let ends = new Int32Array(length);
	let fixed: Int16Array[] = [];
	for (let index = 0; index < length; index++) {
		let { start, values } = windows[index] as { start: number; values: Float64Array };
		let total = 0;
		for (let value of values) total += value;
		let taps = new Int16Array(values.length);
		let cumulative = 0;
		let previous = 0;
		for (let tap = 0; tap < values.length; tap++) {
			cumulative += total === 0 ? Number(tap === 0) : (values[tap] as number) / total;
			let rounded = Math.round(cumulative * WEIGHT_ONE);
			taps[tap] = rounded - previous;
			previous = rounded;
		}
		let first = 0;
		let last = taps.length - 1;
		while (first < last && taps[first] === 0) first++;
		while (last > first && taps[last] === 0) last--;
		starts[index] = start + first;
		ends[index] = start + last + 1;
		fixed.push(taps.subarray(first, last + 1));
	}
	for (let index = 1; index < length; index++) {
		if ((ends[index] as number) < (ends[index - 1] as number))
			ends[index] = ends[index - 1] as number;
	}
	let counts = new Int32Array(length);
	let stride = 1;
	for (let index = 0; index < length; index++) {
		counts[index] = (ends[index] as number) - (starts[index] as number);
		stride = Math.max(stride, counts[index] as number);
	}
	let weights = new Int16Array(length * stride);
	for (let index = 0; index < length; index++) {
		weights.set(fixed[index] as Int16Array, index * stride);
	}
	return { starts, counts, weights, stride };
}
