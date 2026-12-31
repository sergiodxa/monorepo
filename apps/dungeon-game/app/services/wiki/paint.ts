/**
 * Turns drawings into the pixels of an image: cut to what is drawn, and enlarged by
 * whole pixels so the art stays sharp at the size a page shows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Art } from "~/resources/art/bitmap";
import type { Pixels } from "~/resources/art/sprite";

import { flatOf } from "~/resources/art/bitmap";

/** The longest side a picture can have, in pixels, which fits the box beside an article. */
export const LONGEST = 264;

/** A drawing and the place of its upper left corner. */
export type Layer = Art & { x: number; y: number };

/** The layers over each other, on pixels that go as far as the last of them. */
function pixelsOf(layers: ReadonlyArray<Layer>): Pixels {
	let pieces = layers.map(({ x, y, ...art }) => {
		let bitmap = flatOf(art);
		return { bitmap, x: x + bitmap.anchor.x, y: y + bitmap.anchor.y };
	});
	let width = Math.max(...pieces.map(({ bitmap, x }) => x - bitmap.anchor.x + bitmap.width));
	let height = Math.max(...pieces.map(({ bitmap, y }) => y - bitmap.anchor.y + bitmap.height));
	return Bitmap.compose({ width, height }, pieces);
}

/** The sides of what is drawn on some pixels. */
function boundsOf({ height, width }: Pixels, words: Uint32Array) {
	let [left, top, right, bottom] = [width, height, 0, 0];
	for (let [index, word] of words.entries()) {
		if (word === 0) continue;
		let [x, y] = [index % width, Math.floor(index / width)];
		left = Math.min(left, x);
		right = Math.max(right, x + 1);
		top = Math.min(top, y);
		bottom = y + 1;
	}
	return { left, top, columns: right - left, rows: bottom - top };
}

/** Paints layers over each other, as large as whole pixels let them be within {@link LONGEST}. */
export function paintLayers(layers: ReadonlyArray<Layer>): Pixels {
	let pixels = pixelsOf(layers);
	let words = new Uint32Array(pixels.data.buffer);
	let { columns, left, rows, top } = boundsOf(pixels, words);
	let size = Math.max(1, Math.floor(LONGEST / Math.max(columns, rows)));
	let [width, height] = [columns * size, rows * size];
	let data = new Uint32Array(width * height);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let from = (top + Math.floor(y / size)) * pixels.width + left + Math.floor(x / size);
			data[y * width + x] = words[from]!;
		}
	}
	return { width, height, data: new Uint8ClampedArray(data.buffer) };
}
