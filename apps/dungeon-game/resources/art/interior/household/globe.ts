/**
 * The globe of a study.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { ground, outline } from "../../town/shapes";

/** A globe on a stand of three legs, with a ring of brass around it. */
function drawGlobe(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch
		.fill(14, 40, 4, 12, "F")
		.fill(14, 40, 1, 12, "E")
		.fill(8, 52, 16, 3, "F")
		.fill(8, 52, 16, 1, "E")
		.fill(7, 55, 4, 4, "G")
		.fill(21, 55, 4, 4, "G");
	sketch.each((x, y) => {
		let [across, down] = [x - 15.5, y - 26.5];
		let far = Math.hypot(across, down);
		if (far > 14) return null;
		if (far > 12) return across + down < 0 ? "u" : "w";
		let isLand =
			Math.hypot((across + 4) / 5, (down + 3) / 6) < 1 ||
			Math.hypot((across - 6) / 4, (down - 5) / 5) < 1 ||
			Math.hypot((across + 1) / 4, (down - 8) / 2.5) < 1;
		let tones = isLand ? ["J", "K", "L"] : ["α", "β", "δ"];
		return band(
			(across + down) / 12,
			[
				[-0.5, tones[0]!],
				[0.6, tones[1]!],
			],
			tones[2]!,
		);
	});
	return ground(outline(sketch), 16, 58, 11, 4);
}

/** The globe on its stand. */
export const GLOBE: Bitmap = drawn(drawGlobe(), TOWN_PALETTE);
