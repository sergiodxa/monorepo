/**
 * The door somebody drew on a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";

import { loop, scrawl } from "./chalk";
import { WALL_COLORS } from "./colors";

/** A flower in a pot, in chalk. */
const CHALK_FLOWER: Grid = [
	"...cc...",
	".cc..cc.",
	".c.cc.c.",
	".cc..cc.",
	"...cc...",
	"...c....",
	"...c.cc.",
	"...cc...",
	".cc.c...",
	"...c....",
	"cccccccc",
	"cc....cc",
	".c....c.",
	".c....c.",
	".c....c.",
	".cccccc.",
];

/** A door in chalk with its panels, its knob and a flower in a pot, and on the floor what was left of the chalk. */
export function drawChalkDoor(): Bitmap {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	sketch.each((x, y) => {
		let isInside = x > 19 && x < 45 && y > 14 && y < 62;
		return isInside && grain(x + y, (x - y) >> 2, 404) < 0.13 ? "d" : null;
	});
	let keys = ["c", "C"] as const;
	let lines: (readonly [number, number, number, number])[] = [
		[17, 62, 18, 11],
		[18, 11, 46, 12],
		[46, 12, 46, 62],
		[23, 18, 41, 18],
		[41, 18, 41, 33],
		[41, 33, 23, 33],
		[23, 33, 23, 18],
		[23, 40, 41, 40],
		[41, 40, 41, 56],
		[41, 56, 23, 56],
		[23, 56, 23, 40],
	];
	for (let [salt, line] of lines.entries()) scrawl(sketch, line, { keys, salt });
	loop(sketch, [37, 37, 1.6], "c");
	sketch.stamp(CHALK_FLOWER, 51, 42);
	sketch.fill(50, 71, 7, 3, "e").fill(50, 74, 7, 1, "E").fill(49, 75, 9, 1, "_");
	return drawn(
		sketch.each((x, y) => {
			if (y < 67 || Math.hypot((x - 44) / 14, (y - 73) / 5) > 1) return null;
			return grain(x, y, 405) < 0.16 && sketch.grid()[y]![x] === "." ? "C" : null;
		}),
		WALL_COLORS,
	);
}
