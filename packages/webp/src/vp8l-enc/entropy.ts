/**
 * Symbol statistics of a parsed VP8L image: the five histograms one prefix code group codes,
 * built from tokens, an estimate of the bits a group spends (entropy plus a header allowance),
 * and the clustering of per-block histograms into the groups an entropy image selects.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Refs } from "./backward-refs.js";

/** Literal symbols per channel. */
export const LITERALS = 256;

/** Length prefix symbols after the green literals. */
export const LENGTH_CODES = 24;

/** Distance prefix symbols. */
export const DISTANCE_CODES = 40;

/** `n * log2(n)` for small counts, the bulk of every entropy sum. */
export const SLOG2_SIZE = 4096;

/** Histogram pairs scored between yields while clustering, about 2 ms of work. */
const PAIRS_PER_STEP = 512;

/** The units one step of {@link PAIRS_PER_STEP} pairs reports, each pair weighed as 64 pixels. */
const PAIR_UNITS = PAIRS_PER_STEP * 64;

/** The `n * log2(n)` table. */
const SLOG2 = Float64Array.from({ length: SLOG2_SIZE }, (_, n) => (n > 0 ? n * Math.log2(n) : 0));

/** `n * log2(n)`, from the table when small. */
export function slog2(n: number): number {
	return n < SLOG2_SIZE ? (SLOG2[n] as number) : n * Math.log2(n);
}

/** The prefix symbol of a length or distance `value` of 1 or more. */
export function prefixSymbol(value: number): number {
	let d = value - 1;
	if (d < 4) return d;
	let high = 31 - Math.clz32(d);
	return 2 * high + ((d >>> (high - 1)) & 1);
}

/** How many extra bits follow prefix symbol `symbol`. */
export function prefixExtraBits(symbol: number): number {
	return symbol < 4 ? 0 : (symbol - 2) >> 1;
}

/** The extra bits' value for a length or distance `value` with prefix symbol `symbol`. */
export function prefixExtraValue(value: number, symbol: number): number {
	if (symbol < 4) return 0;
	let bits = (symbol - 2) >> 1;
	return (value - 1) & ((1 << bits) - 1);
}

/** The counts one group of five prefix codes is built from. */
export interface Histogram {
	green: Uint32Array;
	red: Uint32Array;
	blue: Uint32Array;
	alpha: Uint32Array;
	distance: Uint32Array;
}

/** An empty histogram for an image with a `cacheBits`-bit color cache. */
export function createHistogram(cacheBits: number): Histogram {
	return {
		green: new Uint32Array(LITERALS + LENGTH_CODES + (cacheBits > 0 ? 1 << cacheBits : 0)),
		red: new Uint32Array(LITERALS),
		blue: new Uint32Array(LITERALS),
		alpha: new Uint32Array(LITERALS),
		distance: new Uint32Array(DISTANCE_CODES),
	};
}

/** Counts token `index` of `refs` into `histogram`. */
export function addToken(histogram: Histogram, refs: Refs, index: number): void {
	let length = refs.lengths[index] as number;
	let value = refs.values[index] as number;
	if (length === 0) {
		let green = (value >>> 8) & 0xff;
		histogram.green[green] = (histogram.green[green] as number) + 1;
		let red = (value >>> 16) & 0xff;
		histogram.red[red] = (histogram.red[red] as number) + 1;
		let blue = value & 0xff;
		histogram.blue[blue] = (histogram.blue[blue] as number) + 1;
		let alpha = value >>> 24;
		histogram.alpha[alpha] = (histogram.alpha[alpha] as number) + 1;
	} else if (length < 0) {
		let symbol = LITERALS + LENGTH_CODES + value;
		histogram.green[symbol] = (histogram.green[symbol] as number) + 1;
	} else {
		let symbol = LITERALS + prefixSymbol(length);
		histogram.green[symbol] = (histogram.green[symbol] as number) + 1;
		let distance = prefixSymbol(value);
		histogram.distance[distance] = (histogram.distance[distance] as number) + 1;
	}
}

/** Adds `from` into `into`. */
export function mergeInto(into: Histogram, from: Histogram): void {
	addArray(into.green, from.green);
	addArray(into.red, from.red);
	addArray(into.blue, from.blue);
	addArray(into.alpha, from.alpha);
	addArray(into.distance, from.distance);
}

/** `into[i] += from[i]` for every symbol. */
function addArray(into: Uint32Array, from: Uint32Array): void {
	for (let index = 0; index < into.length; index++) {
		into[index] = (into[index] as number) + (from[index] as number);
	}
}

/**
 * Estimated bits for one alphabet: its entropy plus an allowance for storing its code, about
 * three bits per used symbol; one used symbol codes for free.
 */
function alphabetCost(counts: Uint32Array): number {
	let total = 0;
	let sum = 0;
	let used = 0;
	for (let index = 0; index < counts.length; index++) {
		let count = counts[index] as number;
		if (count === 0) continue;
		total += count;
		sum += slog2(count);
		used++;
	}
	if (used <= 1) return 6;
	return slog2(total) - sum + used * 3 + 12;
}

/** The same as {@link alphabetCost} for the sum of two histograms, without forming it. */
function pairCost(a: Uint32Array, b: Uint32Array): number {
	let total = 0;
	let sum = 0;
	let used = 0;
	for (let index = 0; index < a.length; index++) {
		let count = (a[index] as number) + (b[index] as number);
		if (count === 0) continue;
		total += count;
		sum += slog2(count);
		used++;
	}
	if (used <= 1) return 6;
	return slog2(total) - sum + used * 3 + 12;
}

/** Estimated bits a group spends coding `histogram`, its codes included. */
export function histogramCost(histogram: Histogram): number {
	return (
		alphabetCost(histogram.green) +
		alphabetCost(histogram.red) +
		alphabetCost(histogram.blue) +
		alphabetCost(histogram.alpha) +
		alphabetCost(histogram.distance)
	);
}

/** Estimated bits one group spends coding `a` and `b` together. */
function mergedCost(a: Histogram, b: Histogram): number {
	return (
		pairCost(a.green, b.green) +
		pairCost(a.red, b.red) +
		pairCost(a.blue, b.blue) +
		pairCost(a.alpha, b.alpha) +
		pairCost(a.distance, b.distance)
	);
}

/**
 * Groups block histograms so that coding each group with its own codes costs the fewest bits
 * by the estimate: every pair whose merge saves the most is merged first until no merge saves
 * any, or `limit` groups remain. Empty blocks join group 0.
 *
 * @returns Each block's group, numbered from 0 in first-use order, and the groups' histograms
 * @yields Units of work, every {@link PAIRS_PER_STEP} pairs scored
 */
export function* clusterHistograms(
	blocks: Histogram[],
	limit: number,
): Generator<number, { assignment: Uint16Array; groups: Histogram[] }> {
	let clusters: Array<Histogram | undefined> = [];
	let members: number[][] = [];
	let costs: number[] = [];
	for (let index = 0; index < blocks.length; index++) {
		let block = blocks[index] as Histogram;
		if (isEmpty(block)) continue;
		clusters.push(block);
		members.push([index]);
		costs.push(histogramCost(block));
	}
	let count = clusters.length;
	let gains = new Float64Array(count * count);
	let scored = 0;
	for (let a = 0; a < count; a++) {
		for (let b = a + 1; b < count; b++) {
			gains[a * count + b] =
				(costs[a] as number) +
				(costs[b] as number) -
				mergedCost(clusters[a] as Histogram, clusters[b] as Histogram);
			if (++scored === PAIRS_PER_STEP) {
				scored = 0;
				yield PAIR_UNITS;
			}
		}
	}
	let alive = count;
	for (;;) {
		let bestGain = alive > limit ? -Infinity : 0;
		let bestA = -1;
		let bestB = -1;
		for (let a = 0; a < count; a++) {
			if (!clusters[a]) continue;
			for (let b = a + 1; b < count; b++) {
				if (!clusters[b]) continue;
				let gain = gains[a * count + b] as number;
				if (gain > bestGain) {
					bestGain = gain;
					bestA = a;
					bestB = b;
				}
			}
		}
		if (bestA < 0) break;
		let merged = clusters[bestA] as Histogram;
		if (members[bestA]?.length === 1) merged = cloneHistogram(merged);
		mergeInto(merged, clusters[bestB] as Histogram);
		clusters[bestA] = merged;
		clusters[bestB] = undefined;
		(members[bestA] as number[]).push(...(members[bestB] as number[]));
		costs[bestA] = histogramCost(merged);
		alive--;
		for (let other = 0; other < count; other++) {
			if (other === bestA || !clusters[other]) continue;
			let a = Math.min(other, bestA);
			let b = Math.max(other, bestA);
			gains[a * count + b] =
				(costs[a] as number) +
				(costs[b] as number) -
				mergedCost(clusters[a] as Histogram, clusters[b] as Histogram);
			if (++scored === PAIRS_PER_STEP) {
				scored = 0;
				yield PAIR_UNITS;
			}
		}
	}
	let assignment = new Uint16Array(blocks.length);
	let groups: Histogram[] = [];
	for (let index = 0; index < count; index++) {
		let cluster = clusters[index];
		if (!cluster) continue;
		for (let block of members[index] as number[]) assignment[block] = groups.length;
		groups.push(cluster);
	}
	if (groups.length === 0) groups.push(blocks[0] as Histogram);
	return { assignment, groups };
}

/** Whether `histogram` counts no token. */
function isEmpty(histogram: Histogram): boolean {
	for (let index = 0; index < histogram.green.length; index++) {
		if (histogram.green[index] !== 0) return false;
	}
	return true;
}

/** A copy of `histogram` that can be added to without changing it. */
function cloneHistogram(histogram: Histogram): Histogram {
	return {
		green: histogram.green.slice(),
		red: histogram.red.slice(),
		blue: histogram.blue.slice(),
		alpha: histogram.alpha.slice(),
		distance: histogram.distance.slice(),
	};
}
