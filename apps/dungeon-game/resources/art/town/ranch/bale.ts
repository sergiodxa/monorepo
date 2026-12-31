/**
 * The hay of the ranch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** A bale of hay, tied twice. */
function drawBale(): Sketch {
	let sketch = new Sketch().each((x, y) => {
		if (x < 2 || x > 29 || y < 7 || y > 27) return null;
		if (x === 10 || x === 21) return "i";
		let stalk = grain((x + y) >> 1, y, 371);
		if (stalk > 0.86) return "A";
		if (stalk < 0.14) return "h";
		return y < 12 ? "u" : "e";
	});
	return ground(outline(sketch), 16, 28, 15, 3);
}

/** The bale, tied. */
export const BALE: Bitmap = drawn(drawBale(), TOWN_PALETTE);
