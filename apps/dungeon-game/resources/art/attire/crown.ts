/**
 * What a crown, a helm or a hood is drawn from, and how it sits on the head: centered over the hair, with an outline
 * around it and a shadow under its band.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Palette } from "../sprite";

import type { HeadAttire } from "./attire";

import { TALL, tall, wornOf } from "./attire";

/** The row under the band of a crown, which only throws a shadow over the hair. */
const BELOW = 16;

/** What a crown is drawn from. Every drawing is centered over the head and its last row is the lower one of its band. */
export interface CrownShape {
	colors: Palette;
	front: Bitmap<any, any>;
	/** From the side, facing right; the front serves when all of its points are alike. */
	side?: Bitmap<any, any>;
	/** From behind; the front serves, with its gems hidden. */
	back?: Bitmap<any, any>;
	/** The colors of the gems on its front, with what is under each. */
	gems?: Readonly<Record<string, string>>;
	/** How many rows hang under the band. */
	hangs?: number;
}

/** A drawing in the tall frame, centered over the head, with an outline around it and its shadow under it. */
function headLayer(drawing: Bitmap<any, any>, hangs = 0): Bitmap<any, any> {
	let { height, width } = drawing;
	let layer = tall(drawing, (TALL.width - width) / 2, BELOW + hangs - height);
	let isHeld = Array.from({ length: TALL.width }, (_, x) => layer.get(x, BELOW - 1) !== null);
	layer.outline("o");
	for (let y = BELOW; y < TALL.height; y++) {
		for (let x = 0; x < TALL.width; x++) {
			if (layer.get(x, y) === "o") layer.set(x, y, y === BELOW && isHeld[x] ? "H" : null);
		}
	}
	return layer;
}

/** A drawing with some of its colors in place of others. */
export function without(
	drawing: Bitmap<any, any>,
	gems: Readonly<Record<string, string>>,
): Bitmap<any, any> {
	return drawing.clone().paint((_x, _y, color) => (color === null ? null : (gems[color] ?? color)));
}

/** What a crown looks like on the head from every side. */
export function crownOf({ back, front, gems = {}, hangs, side = front }: CrownShape): HeadAttire {
	return {
		front: wornOf({
			down: headLayer(front, hangs),
			side: headLayer(side, hangs),
			up: headLayer(back ?? without(front, gems), hangs),
		}),
	};
}
