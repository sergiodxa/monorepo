/**
 * Paints drawings written as rows of keys into numbers through bitmaps. They are flat pixels with nothing to blend, so
 * any thread paints hundreds of them in the time a frame leaves free.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Plate } from "./bitmap";
import type { Drawing } from "./item";
import type { Pixels } from "./sprite";

import { bitmapOf } from "./bitmap";

/** Clear pixels of a size. */
export function clearPixels(width: number, height: number): Pixels {
	return { data: new Uint8ClampedArray(width * height * 4), width, height };
}

/** Paints drawings by their upper left corners on one picture, the later ones over the earlier; an empty pixel leaves what was there. */
export function imprint(
	size: { width: number; height: number },
	pieces: ReadonlyArray<
		(Pick<Drawing, "grid" | "palette"> | Pick<Plate, "bitmap">) & { x: number; y: number }
	>,
): Pixels {
	return Bitmap.compose(
		size,
		pieces.map(({ x, y, ...art }) => {
			let bitmap = "bitmap" in art ? art.bitmap : bitmapOf(art);
			return { bitmap, x: x + bitmap.anchor.x, y: y + bitmap.anchor.y };
		}),
	);
}

/** Paints one drawing on pixels of its own size. */
export function paintGrid(drawing: Pick<Drawing, "grid" | "palette">): Pixels {
	return bitmapOf(drawing).toImage();
}
