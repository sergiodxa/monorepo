/**
 * Writes the drawings of the game straight into numbers, one color for each key. They are flat pixels with
 * nothing to blend, so any thread paints hundreds of them in the time a frame leaves free.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { color } from "@sdxc/raster";

import type { Drawing } from "./item";
import type { Palette, Pixels } from "./sprite";

/** The color of each key code as one number, in the order a picture keeps its four bytes. */
const INKS = new WeakMap<Palette, Map<number, number>>();

/** The colors of a palette, worked out the first time it is used. */
function inksOf(palette: Palette): Map<number, number> {
	let known = INKS.get(palette);
	if (known !== undefined) return known;
	let inks = new Map<number, number>();
	for (let [key, paint] of Object.entries<string | undefined>(palette)) {
		if (paint === undefined) continue;
		let { a, b, g, r } = color(paint);
		let bytes = Uint8Array.from([r, g, b, a], (part) => Math.round(part * 255));
		inks.set(key.charCodeAt(0), new Uint32Array(bytes.buffer)[0]!);
	}
	INKS.set(palette, inks);
	return inks;
}

/** Clear pixels of a size. */
export function clearPixels(width: number, height: number): Pixels {
	return { data: new Uint8ClampedArray(width * height * 4), width, height };
}

/** Writes drawings at places of a picture; a key without a color leaves what was there. */
export function imprint(
	{ data, width }: Pixels,
	pieces: Iterable<Pick<Drawing, "grid" | "palette"> & { x: number; y: number }>,
): void {
	let words = new Uint32Array(data.buffer, data.byteOffset, data.byteLength / 4);
	for (let { grid, palette, x, y } of pieces) {
		let inks = inksOf(palette);
		for (let [line, row] of grid.entries()) {
			let start = (y + line) * width + x;
			for (let column = 0; column < row.length; column++) {
				let ink = inks.get(row.charCodeAt(column));
				if (ink !== undefined) words[start + column] = ink;
			}
		}
	}
}

/** Paints one drawing on pixels of its own size. */
export function paintGrid({ grid, palette }: Pick<Drawing, "grid" | "palette">): Pixels {
	let pixels = clearPixels(grid[0]!.length, grid.length);
	imprint(pixels, [{ grid, palette, x: 0, y: 0 }]);
	return pixels;
}
