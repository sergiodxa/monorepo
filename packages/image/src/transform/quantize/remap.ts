/**
 * Maps an image's rows onto a palette, either to the nearest entry or with Floyd–Steinberg error
 * diffusion: serpentine rows, the error clamped so one bad match cannot streak, and diffused less
 * from pixels on hard edges, where dithering shows as noise and the edge hides the banding.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Image } from "../../image.js";

import type { Nearest } from "./nearest.js";

import { toOklab } from "./oklab.js";

/**
 * The largest error one pixel passes on, as a multiple of the palette's root-mean-square error:
 * a palette that fits closely needs little dithering, and more only adds noise.
 */
const ERROR_LIMIT = 1.5;

/** Bounds on that limit, as distances in the quantizer's space. */
const ERROR_RANGE = [0.01, 0.1] as const;

/** A pixel this close (squared) to the previous pixel's entry takes it and drops its error. */
const MATCH = 1e-6;

/** Edge strength, as the lightness difference across a pixel, below which it diffuses fully. */
const FLAT = 0.04;

/** How fast diffusion falls off as the edge strength rises past {@link FLAT}. */
const FALLOFF = 4;

/** The least share of its error a pixel on the hardest edge still diffuses. */
const MIN_STRENGTH = 0.3;

/** Where every fully transparent pixel lies in the quantizer's space. */
const TRANSPARENT = new Float32Array(4);

/** Entries in the color cache of an undithered remap. */
const CACHE_SIZE = 1 << 12;

/** The palette a remap writes: its RGBA bytes and its coordinates, four of each per entry. */
export interface MappedPalette {
	rgba: Uint8Array;
	lab: Float32Array;
	nearest: Nearest;
}

/** Writes the rows of `target` from the same rows of `source`, one call per row from the top. */
export class Remapper {
	#source: Image;
	#target: Uint8ClampedArray;
	#palette: MappedPalette;
	#dither: boolean;
	#guess = 0;
	#rows: Float32Array[] = [];
	#errors: Float32Array;
	#next: Float32Array;
	#cacheKeys = new Float64Array(CACHE_SIZE).fill(-1);
	#cacheEntries = new Uint16Array(CACHE_SIZE);
	#delta = new Float64Array(4);
	#query = new Float32Array(4);
	#limit: number;

	/**
	 * @param dither - Whether to diffuse each pixel's error to the pixels after it
	 * @param error - The palette's mean squared error, which bounds the error a pixel passes on
	 */
	constructor(
		source: Image,
		target: Uint8ClampedArray,
		palette: MappedPalette,
		dither: boolean,
		error: number,
	) {
		this.#limit = Math.min(
			ERROR_RANGE[1],
			Math.max(ERROR_RANGE[0], ERROR_LIMIT * Math.sqrt(error)),
		);
		this.#source = source;
		this.#target = target;
		this.#palette = palette;
		this.#dither = dither;
		this.#errors = new Float32Array(dither ? (source.width + 2) * 4 : 0);
		this.#next = new Float32Array(this.#errors.length);
	}

	/** Writes row `y`; rows must come in order from 0. */
	row(y: number): void {
		if (this.#dither) this.#diffuse(y);
		else this.#closest(y);
	}

	/** Maps every pixel of row `y` to its nearest entry, caching each exact color's entry. */
	#closest(y: number): void {
		let { width, data } = this.#source;
		let { nearest } = this.#palette;
		let lab = new Float32Array(4);
		for (let x = 0, at = y * width * 4; x < width; x++, at += 4) {
			let r = data[at] as number;
			let g = data[at + 1] as number;
			let b = data[at + 2] as number;
			let a = data[at + 3] as number;
			let word = (r | (g << 8) | (b << 16) | (a << 24)) >>> 0;
			let slot = Math.imul(word, 0x9e3779b1) >>> 20;
			let entry: number;
			if (this.#cacheKeys[slot] === word) entry = this.#cacheEntries[slot] as number;
			else {
				toOklab(r, g, b, a, lab, 0);
				entry = nearest.find(lab, 0, this.#guess);
				this.#cacheKeys[slot] = word;
				this.#cacheEntries[slot] = entry;
			}
			this.#guess = entry;
			this.#write(at, entry);
		}
	}

	/**
	 * Dithers row `y`, left to right on even rows and right to left on odd ones, adding the
	 * error carried from earlier pixels before each match. Transparent pixels take the nearest
	 * entry to transparent and neither take nor pass on error.
	 */
	#diffuse(y: number): void {
		let { width, data } = this.#source;
		let { lab: colors, nearest } = this.#palette;
		let row = this.#lab(y);
		let above = y > 0 ? this.#lab(y - 1) : row;
		let below = y + 1 < this.#source.height ? this.#lab(y + 1) : row;
		let errors = this.#errors;
		let next = this.#next;
		next.fill(0);
		let forward = (y & 1) === 0;
		let step = forward ? 1 : -1;
		for (let count = 0, x = forward ? 0 : width - 1; count < width; count++, x += step) {
			let at = x * 4;
			let pixel = (y * width + x) * 4;
			if (data[pixel + 3] === 0) {
				this.#write(pixel, nearest.find(TRANSPARENT, 0, this.#guess));
				continue;
			}
			let e = (x + 1) * 4;
			if (matches(colors, this.#guess, row, at)) {
				this.#write(pixel, this.#guess);
				continue;
			}
			let v3 = Math.min(1, Math.max(0, (row[at + 3] as number) + (errors[e + 3] as number)));
			let v0 = Math.min(v3, Math.max(0, (row[at] as number) + (errors[e] as number)));
			let v1 = (row[at + 1] as number) + (errors[e + 1] as number);
			let v2 = (row[at + 2] as number) + (errors[e + 2] as number);
			let query = this.#query;
			query[0] = v0;
			query[1] = v1;
			query[2] = v2;
			query[3] = v3;
			let entry = nearest.find(query, 0, this.#guess);
			this.#guess = entry;
			this.#write(pixel, entry);
			let to = entry * 4;
			let d0 = v0 - (colors[to] as number);
			let d1 = v1 - (colors[to + 1] as number);
			let d2 = v2 - (colors[to + 2] as number);
			let d3 = v3 - (colors[to + 3] as number);
			let scale = strength(row, above, below, x, width);
			let size = Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3) * scale;
			if (size > this.#limit) scale *= this.#limit / size;
			let delta = this.#delta;
			delta[0] = d0 * scale;
			delta[1] = d1 * scale;
			delta[2] = d2 * scale;
			delta[3] = d3 * scale;
			spread(errors, next, e, step * 4, delta);
		}
		this.#errors = next;
		this.#next = errors;
	}

	/** Copies palette entry `entry`'s bytes to the target at byte `at`. */
	#write(at: number, entry: number): void {
		let rgba = this.#palette.rgba;
		let from = entry * 4;
		this.#target[at] = rgba[from] as number;
		this.#target[at + 1] = rgba[from + 1] as number;
		this.#target[at + 2] = rgba[from + 2] as number;
		this.#target[at + 3] = rgba[from + 3] as number;
	}

	/**
	 * Row `y` of the source in the quantizer's space, from a ring of three rows; rows are asked
	 * for in order, each at most one row ahead of the row being mapped.
	 */
	#lab(y: number): Float32Array {
		let slot = y % 3;
		let cached = this.#rows[slot];
		if (cached && cached[cached.length - 1] === y) return cached;
		let { width, data } = this.#source;
		let row = cached ?? new Float32Array(width * 4 + 1);
		for (let x = 0, at = y * width * 4; x < width; x++, at += 4) {
			toOklab(
				data[at] as number,
				data[at + 1] as number,
				data[at + 2] as number,
				data[at + 3] as number,
				row,
				x * 4,
			);
		}
		row[width * 4] = y;
		this.#rows[slot] = row;
		return row;
	}
}

/** Whether the pixel at `at` in `row` is, to rounding, palette entry `entry`. */
function matches(colors: Float32Array, entry: number, row: Float32Array, at: number): boolean {
	let to = entry * 4;
	let d0 = (colors[to] as number) - (row[at] as number);
	let d1 = (colors[to + 1] as number) - (row[at + 1] as number);
	let d2 = (colors[to + 2] as number) - (row[at + 2] as number);
	let d3 = (colors[to + 3] as number) - (row[at + 3] as number);
	return d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3 < MATCH;
}

/**
 * The share of its error the pixel at `x` diffuses: all of it where the lightness around it is
 * flat, falling to {@link MIN_STRENGTH} across a hard edge.
 */
function strength(
	row: Float32Array,
	above: Float32Array,
	below: Float32Array,
	x: number,
	width: number,
): number {
	let left = (x > 0 ? row[(x - 1) * 4] : row[x * 4]) as number;
	let right = (x + 1 < width ? row[(x + 1) * 4] : row[x * 4]) as number;
	let edge = Math.abs(left - right) + Math.abs((above[x * 4] as number) - (below[x * 4] as number));
	if (edge <= FLAT) return 1;
	return Math.max(MIN_STRENGTH, 1 - (edge - FLAT) * FALLOFF);
}

/**
 * Floyd–Steinberg weights: 7/16 to the next pixel in the scan, 3/16, 5/16 and 1/16 to the three
 * below it, behind, under and ahead. `e` is the pixel's offset in the padded error rows and
 * `ahead` the offset of one pixel in the scan direction; `delta` is the error to share.
 */
function spread(
	errors: Float32Array,
	next: Float32Array,
	e: number,
	ahead: number,
	delta: Float64Array,
): void {
	for (let axis = 0; axis < 4; axis++) {
		let value = delta[axis] as number;
		errors[e + ahead + axis] = (errors[e + ahead + axis] as number) + value * (7 / 16);
		next[e - ahead + axis] = (next[e - ahead + axis] as number) + value * (3 / 16);
		next[e + axis] = (next[e + axis] as number) + value * (5 / 16);
		next[e + ahead + axis] = (next[e + ahead + axis] as number) + value * (1 / 16);
	}
}
