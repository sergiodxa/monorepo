/**
 * The banner that hangs on both sides of the way into the Guild.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

/** A long banner of the Guild, one tile wide and two high: a sword on blue. */
export function drawBanner(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch.each((x, y) => {
		if (x < 6 || x > 25 || y < 6) return null;
		let end = 58 - Math.abs(x - 15.5) * 0.8;
		if (y > end + 1) return null;
		if (x === 6 || x === 25 || y > end) return "0";
		if (x < 9 || x > 22 || y > end - 3) return x < 16 ? "u" : "v";
		return band((x + 2) % 7, [[2, "δ"]], "γ");
	});
	sketch.fill(3, 4, 26, 4, "0").fill(4, 5, 24, 2, "v").fill(4, 5, 24, 1, "u");
	sketch.stamp(
		[
			"...00...",
			"..0gg0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"..0gV0..",
			"00000000",
			"0uuuuvv0",
			"00000000",
			"..0ww0..",
			"..0ww0..",
			"..0uv0..",
			"...00...",
		],
		12,
		20,
	);
	return sketch;
}

/** The banner of the front. */
export const BANNER: Bitmap = drawn(drawBanner(), TOWN_PALETTE);
