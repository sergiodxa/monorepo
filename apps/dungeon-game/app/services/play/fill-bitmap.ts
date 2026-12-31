/**
 * Draws a small bitmap straight on a canvas, for the few dozen pixels of a sign or of the status that change often
 * and would not be worth a picture of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { runsOf } from "~/resources/art/paths";

/** Where a bitmap goes and how. */
export interface Fill {
	/** Its upper left corner. */
	x: number;
	y: number;
	/**
	 * The size of each pixel.
	 * @default 1
	 */
	unit?: number;
	/** One color for all of it, in place of its own. */
	color?: string;
}

/** Fills the pixels of a bitmap in runs of one color, which are read once for each bitmap. */
export function fillBitmap(
	context: CanvasRenderingContext2D,
	bitmap: Bitmap<any, any>,
	{ color, unit = 1, x, y }: Fill,
): void {
	let { colors } = bitmap;
	for (let run of runsOf(bitmap)) {
		context.fillStyle = color ?? colors[run.color]!;
		context.fillRect(x + run.x * unit, y + run.y * unit, run.width * unit, unit);
	}
}
