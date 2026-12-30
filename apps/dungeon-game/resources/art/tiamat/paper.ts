/**
 * A drawing made one pixel at a time with any color, for what of the lair is drawn by its shape and has too many
 * colors for a grid of keys.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pixels } from "../sprite";

import { clearPixels } from "../imprint";

import { partsOf } from "./colors";

/** A drawing in progress, empty at first. */
export class Paper {
	readonly pixels: Pixels;
	#words: Uint32Array;
	#inks = new Map<string, number>();

	/** Starts empty. */
	constructor(
		readonly width: number,
		readonly height: number,
	) {
		this.pixels = clearPixels(width, height);
		this.#words = new Uint32Array(this.pixels.data.buffer);
	}

	/** Leaves a color on a pixel, as strong as told; past the edges it does nothing. */
	put(x: number, y: number, color: string, strength = 1): void {
		if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
		let ink = this.#inkOf(color);
		let alpha = Math.round(strength * 255);
		this.#words[y * this.width + x] = ((alpha << 24) | ink) >>> 0;
	}

	/** Asks for the color of every pixel of a box; null leaves the one there. */
	each(
		{ from, to }: { from: readonly [x: number, y: number]; to: readonly [x: number, y: number] },
		pick: (x: number, y: number) => string | null,
	): void {
		for (let y = from[1]; y < to[1]; y++) {
			for (let x = from[0]; x < to[0]; x++) {
				let color = pick(x, y);
				if (color !== null) this.put(x, y, color);
			}
		}
	}

	/** A color without its strength, in the order a picture keeps its bytes. */
	#inkOf(color: string): number {
		let known = this.#inks.get(color);
		if (known !== undefined) return known;
		let [red, green, blue] = partsOf(color);
		let ink = (blue << 16) | (green << 8) | red;
		this.#inks.set(color, ink);
		return ink;
	}
}
