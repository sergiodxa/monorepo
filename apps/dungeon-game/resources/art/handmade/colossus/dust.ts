/**
 * What the colossus left on the floor as it fell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sculpture, isCracked } from "../sculpture";

import { MATERIALS, scatter } from "./parts";

/** Draws the dust and the small stones the floor got when it fell. */
export function drawDust(): Bitmap {
	let drawing = new Sculpture(4, 6, MATERIALS);
	scatter(drawing, [
		[30, 30, 6],
		[90, 22, 4],
		[104, 60, 5],
		[20, 150, 5],
		[74, 166, 7],
		[98, 150, 4],
		[46, 176, 4],
		[58, 14, 4],
	]);
	drawing.add(
		"carved",
		(x, y) => (isCracked(x, y, 7, 33) || isCracked(x, y - 96, 8, 41) ? 0.1 : null),
		false,
	);
	return drawing.bitmap();
}
