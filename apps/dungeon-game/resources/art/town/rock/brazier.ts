/**
 * The braziers of the entrance, and the flame that moves over them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Family } from "../../tileset";

import { Sketch, TILE, band } from "../../sketch";
import { drawn, familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** How many frames the flame of a brazier has. */
export const FLAMES = 4;

/** A bronze brazier on a stone foot, one tile wide and three high. Its flame is apart, as it moves. */
function drawBrazier(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE);
	sketch.fill(12, 62, 8, 22, "W").fill(12, 62, 2, 22, "V").fill(18, 62, 2, 22, "X");
	for (let y of [66, 76]) sketch.fill(12, y, 8, 1, "Y");
	sketch.fill(7, 83, 18, 8, "V").fill(7, 83, 18, 2, "U").fill(7, 89, 18, 2, "X");
	sketch.each((x, y) => {
		let across = x - 15.5;
		let half = 14 * Math.sqrt(Math.max(0, 1 - ((y - 50) / 13) ** 2));
		if (y < 50 || y > 62 || Math.abs(across) > half) return null;
		if (y < 53) return y === 50 ? "u" : "v";
		if (y === 56 && x % 4 !== 0) return "H";
		return band(
			across,
			[
				[-6, "v"],
				[5, "w"],
			],
			"G",
		);
	});
	sketch.fill(3, 48, 26, 2, "H").fill(5, 48, 22, 1, "y");
	return ground(outline(sketch), 16, 91, 15, 4);
}

/** The flame of a brazier, one tile, in a frame of its movement. */
export function drawFlame(frame: number): string[] {
	let sketch = new Sketch().each((x, y) => {
		let up = (TILE - 1 - y) / 30;
		let sway = Math.sin(up * 5 + frame * 2.1) * 3 * up;
		let half = 12 * (1 - up) ** 0.75 * (0.85 + Math.sin(up * 9 - frame * 2.1) * 0.18);
		let share = Math.abs(x - 15.5 - sway) / Math.max(0.1, half);
		if (share > 1 || up > 0.97 - (frame % 2) * 0.08) return null;
		return band(
			share + up * 0.75,
			[
				[0.42, "A"],
				[0.72, "u"],
				[1, "x"],
			],
			"y",
		);
	});
	return sketch.tile();
}

/** The brazier without its flame, which moves apart. */
export const BRAZIER: Bitmap = drawn(drawBrazier(), TOWN_PALETTE);

/** The flame, by its frame. */
export const BRAZIER_FLAMES: Family = familyOf(
	Object.fromEntries(Array.from({ length: FLAMES }, (_, frame) => [frame, drawFlame(frame)])),
	TOWN_PALETTE,
);
