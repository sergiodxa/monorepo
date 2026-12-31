/**
 * The mirror of the barber.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";

/** A mirror in a golden frame. */
function drawMirror(): Sketch {
	return new Sketch(TILE, TILE * 2).each((x, y) => {
		let [across, down] = [(x - 31.5) / 27, (y - 15.5) / 14];
		let far = Math.hypot(across, down);
		if (far > 1) return null;
		if (far > 0.95 || (far > 0.76 && far < 0.8)) return "0";
		if (far >= 0.8) return down < 0 ? "u" : "v";
		let glint = (x + y * 1.4) % 40;
		return glint < 5 || (glint > 9 && glint < 11) ? "g" : "α";
	});
}

/** The mirror in its frame. */
export const MIRROR: Bitmap = drawn(drawMirror(), TOWN_PALETTE);
