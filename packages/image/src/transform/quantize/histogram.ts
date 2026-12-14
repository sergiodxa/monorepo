/**
 * The color histogram a palette is built from: one bucket per exact color until there are too
 * many, then buckets of 6 bits per channel, each keeping its pixel count and the sum of its exact
 * colors, so a photo's million colors become weighted points without moving any bucket's mean.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { toOklab } from "./oklab.js";

/** Buckets the table starts with room for; it doubles whenever it is half full. */
const INITIAL_SLOTS = 1 << 12;

/** Exact colors the histogram keeps one bucket each for before it groups them. */
const MAX_EXACT = 1 << 16;

/**
 * Accumulates pixels row by row and tracks whether the image holds at most `limit` exact colors,
 * in which case quantizing would change nothing.
 */
export class Histogram {
	/** Distinct buckets so far. */
	size = 0;
	#limit: number;
	#exact: Set<number> | undefined = new Set();
	#bits = 12;
	#coarse = false;
	#slots = new Int32Array(INITIAL_SLOTS);
	#keys = new Int32Array(INITIAL_SLOTS);
	#weights = new Float64Array(INITIAL_SLOTS >> 1);
	#sums = new Float64Array(INITIAL_SLOTS << 1);

	/** @param limit - The palette size; counting exact colors stops once the image exceeds it */
	constructor(limit: number) {
		this.#limit = limit;
	}

	/**
	 * The image's exact colors as RGBA words (`r | g << 8 | b << 16 | a << 24`, unsigned) when
	 * it has no more than `limit`, or `undefined` once it has more.
	 */
	get exact(): Set<number> | undefined {
		return this.#exact;
	}

	/** Adds the `count` pixels starting at byte `start` of `data`. */
	add(data: Uint8ClampedArray, start: number, count: number): void {
		let previous = -1;
		let slot = 0;
		for (let index = start, end = start + count * 4; index < end; index += 4) {
			let r = data[index] as number;
			let g = data[index + 1] as number;
			let b = data[index + 2] as number;
			let a = data[index + 3] as number;
			let word = (r | (g << 8) | (b << 16) | (a << 24)) >>> 0;
			if (word !== previous) {
				previous = word;
				if (this.#exact) this.#track(word);
				slot = this.#slot(this.#key(r, g, b, a));
				if (!this.#coarse && this.size > MAX_EXACT) {
					this.#coarsen();
					slot = this.#slot(this.#key(r, g, b, a));
				}
			}
			let at = slot * 4;
			this.#weights[slot] = (this.#weights[slot] as number) + 1;
			this.#sums[at] = (this.#sums[at] as number) + r;
			this.#sums[at + 1] = (this.#sums[at + 1] as number) + g;
			this.#sums[at + 2] = (this.#sums[at + 2] as number) + b;
			this.#sums[at + 3] = (this.#sums[at + 3] as number) + a;
		}
	}

	/**
	 * Each bucket's mean color in the quantizer's space, four values per bucket, and its pixel
	 * count; a transparent bucket sits at the origin.
	 */
	points(): { lab: Float32Array; weights: Float64Array } {
		let lab = new Float32Array(this.size * 4);
		for (let bucket = 0; bucket < this.size; bucket++) {
			let weight = this.#weights[bucket] as number;
			let at = bucket * 4;
			let mean = (offset: number) => Math.round((this.#sums[at + offset] as number) / weight);
			toOklab(mean(0), mean(1), mean(2), mean(3), lab, at);
		}
		return { lab, weights: this.#weights.slice(0, this.size) };
	}

	/**
	 * The bucket key of a color: 0 for every transparent color, the color itself while buckets
	 * are exact, and its top 6 bits per channel plus one once they are grouped.
	 */
	#key(r: number, g: number, b: number, a: number): number {
		if (a === 0) return 0;
		if (!this.#coarse) return r | (g << 8) | (b << 16) | (a << 24);
		return (((r >> 2) << 18) | ((g >> 2) << 12) | ((b >> 2) << 6) | (a >> 2)) + 1;
	}

	/**
	 * Regroups the exact buckets into 6-bit buckets, keeping every pixel count and sum; the
	 * bucket just created for the pixel being added is still empty and is dropped.
	 */
	#coarsen(): void {
		let size = this.size;
		let weights = this.#weights;
		let sums = this.#sums;
		this.#coarse = true;
		this.size = 0;
		this.#bits = 12;
		this.#slots = new Int32Array(INITIAL_SLOTS);
		this.#keys = new Int32Array(INITIAL_SLOTS);
		this.#weights = new Float64Array(INITIAL_SLOTS >> 1);
		this.#sums = new Float64Array(INITIAL_SLOTS << 1);
		for (let bucket = 0; bucket < size; bucket++) {
			let weight = weights[bucket] as number;
			if (weight === 0) continue;
			let at = bucket * 4;
			let mean = (offset: number) => Math.round((sums[at + offset] as number) / weight);
			let slot = this.#slot(this.#key(mean(0), mean(1), mean(2), mean(3)));
			this.#weights[slot] = (this.#weights[slot] as number) + weight;
			for (let offset = 0; offset < 4; offset++) {
				this.#sums[slot * 4 + offset] =
					(this.#sums[slot * 4 + offset] as number) + (sums[at + offset] as number);
			}
		}
	}

	/** Records an exact color, dropping the set once the image has more than `limit`. */
	#track(word: number): void {
		let exact = this.#exact as Set<number>;
		exact.add(word);
		if (exact.size > this.#limit) this.#exact = undefined;
	}

	/** The bucket for `key`, created when new. */
	#slot(key: number): number {
		let mask = this.#slots.length - 1;
		for (
			let probe = Math.imul(key, 0x9e3779b1) >>> (32 - this.#bits);
			;
			probe = (probe + 1) & mask
		) {
			let stored = this.#slots[probe] as number;
			if (stored === 0) return this.#insert(key, probe);
			if (this.#keys[probe] === key) return stored - 1;
		}
	}

	/** Creates the bucket for `key` in the empty slot `probe`, growing the table when half full. */
	#insert(key: number, probe: number): number {
		let bucket = this.size++;
		this.#slots[probe] = bucket + 1;
		this.#keys[probe] = key;
		if (bucket >= this.#weights.length) {
			let weights = new Float64Array(this.#weights.length * 2);
			weights.set(this.#weights);
			this.#weights = weights;
			let sums = new Float64Array(this.#sums.length * 2);
			sums.set(this.#sums);
			this.#sums = sums;
		}
		if (this.size * 2 > this.#slots.length) this.#grow();
		return bucket;
	}

	/** Doubles the table and reinserts every key. */
	#grow(): void {
		let slots = this.#slots;
		let keys = this.#keys;
		this.#bits++;
		this.#slots = new Int32Array(slots.length * 2);
		this.#keys = new Int32Array(slots.length * 2);
		let mask = this.#slots.length - 1;
		for (let old = 0; old < slots.length; old++) {
			let stored = slots[old] as number;
			if (stored === 0) continue;
			let key = keys[old] as number;
			let probe = Math.imul(key, 0x9e3779b1) >>> (32 - this.#bits);
			while (this.#slots[probe] !== 0) probe = (probe + 1) & mask;
			this.#slots[probe] = stored;
			this.#keys[probe] = key;
		}
	}
}
