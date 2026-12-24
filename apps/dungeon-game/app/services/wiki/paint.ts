/**
 * Turns drawings written as grids of keys into the pixels of an image: cut to what is drawn, and enlarged by
 * whole pixels so the art stays sharp at the size a page shows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "~/resources/art/item";
import type { Pixels } from "~/resources/art/sprite";

/** A drawing and the place of its upper left corner. */
export interface Layer extends Drawing {
	x: number;
	y: number;
}

/** The longest side a picture can have, in pixels, which fits the box beside an article. */
export const LONGEST = 264;

/** The four bytes of a color written as `#rrggbb` or `#rrggbbaa`. */
function bytesOf(color: string): number[] {
	let value = Number.parseInt(color.slice(1).padEnd(8, "f"), 16);
	return [value >>> 24, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
}

/** Every pixel the layers cover by its place, the later layers over the earlier. */
function pixelsOf(layers: ReadonlyArray<Layer>): Array<{ x: number; y: number; color: number[] }> {
	let placed = new Map<string, { x: number; y: number; color: number[] }>();
	for (let { grid, palette, x: left, y: top } of layers) {
		let colors = new Map(Object.entries(palette).map(([key, color]) => [key, bytesOf(color)]));
		for (let [row, keys] of grid.entries()) {
			for (let [column, key] of Array.from(keys).entries()) {
				let color = colors.get(key);
				let [x, y] = [left + column, top + row];
				if (color !== undefined) placed.set(`${x},${y}`, { x, y, color });
			}
		}
	}
	return [...placed.values()];
}

/** Paints layers over each other, as large as whole pixels let them be within {@link LONGEST}. */
export function paintLayers(layers: ReadonlyArray<Layer>): Pixels {
	let pixels = pixelsOf(layers);
	let left = Math.min(...pixels.map(({ x }) => x));
	let top = Math.min(...pixels.map(({ y }) => y));
	let columns = Math.max(...pixels.map(({ x }) => x)) - left + 1;
	let rows = Math.max(...pixels.map(({ y }) => y)) - top + 1;
	let size = Math.max(1, Math.floor(LONGEST / Math.max(columns, rows)));
	let [width, height] = [columns * size, rows * size];
	let data = new Uint8ClampedArray(width * height * 4);
	for (let { color, x, y } of pixels) {
		for (let down = 0; down < size; down++) {
			for (let across = 0; across < size; across++) {
				let column = (x - left) * size + across;
				data.set(color, (((y - top) * size + down) * width + column) * 4);
			}
		}
	}
	return { width, height, data };
}
