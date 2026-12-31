/**
 * The old guards of the entrance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, band, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** An old statue on its base, two tiles wide and three high: a hooded guard with a sword. */
export function drawStatue(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	let shade = (share: number, dark: string) =>
		band(
			share,
			[
				[-0.35, "U"],
				[0.2, "V"],
				[0.65, "W"],
			],
			dark,
		);
	sketch.each((x, y) => {
		let across = x - 31.5;
		let hood = Math.hypot(across, (y - 20) * 0.9);
		if (y < 30 && hood < 10.5) {
			if (Math.hypot(across, (y - 22) * 0.85) < 6.2) return y < 20 || hood > 6.5 ? "9" : "Y";
			return shade(across / 10, "X");
		}
		let half = y < 36 ? 9 + (y - 26) * 0.7 : 16 - (y - 36) * 0.09;
		if (y < 28 || y > 70 || Math.abs(across) > half) return null;
		let fold = Math.sin(x * 0.75 + (y > 48 ? 0.6 : 0)) > 0.72 && y > 40;
		if (fold) return "Y";
		return shade(across / half, "X");
	});
	sketch
		.fill(29, 34, 5, 38, "0")
		.fill(30, 41, 3, 31, "U")
		.fill(32, 41, 1, 31, "W")
		.fill(24, 39, 15, 4, "0")
		.fill(25, 40, 13, 2, "V")
		.fill(30, 34, 3, 6, "W")
		.fill(26, 43, 5, 5, "V")
		.fill(33, 43, 5, 5, "W")
		.fill(26, 47, 12, 1, "Y");
	for (let [x, y] of [
		[28, 23],
		[34, 23],
	] as const)
		sketch.fill(x, y, 2, 2, "!");
	sketch
		.fill(9, 70, 46, 6, "V")
		.fill(9, 70, 46, 2, "U")
		.fill(9, 75, 46, 1, "Y")
		.fill(12, 76, 40, 13, "W")
		.fill(12, 76, 3, 13, "V")
		.fill(47, 76, 5, 13, "X")
		.fill(9, 88, 46, 4, "X")
		.fill(9, 88, 46, 1, "V");
	for (let x = 20; x < 44; x += 5) sketch.fill(x, 80, 3, 1, "Y").fill(x, 82, 2, 3, "Y");
	sketch.each((x, y) =>
		y > 60 && y < 90 && x < 24 && grain(x >> 1, y >> 1, 143) > 0.82 && x > 11 ? "K" : null,
	);
	return ground(outline(sketch), 32, 91, 30, 4);
}

/** The guard on its base. */
export const STATUE: Bitmap = drawn(drawStatue(), TOWN_PALETTE);
