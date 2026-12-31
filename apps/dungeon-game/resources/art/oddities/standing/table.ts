/**
 * The table set for two in the middle of a room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { ground, outline } from "../../town/shapes";

import { STANDING_COLORS } from "./colors";

/** A bowl of soup with its spoon. */
const BOWL = [
	"..eeeeeee...",
	".eoooggooe.M",
	"eooyoooooe.M",
	".eooogooe..M",
	"..EEEEEEE...",
	"...EEEEE....",
] as const;

/** The steam of a bowl, which says somebody was here a moment ago. */
const STEAM = ["..V..V", ".V..V.", ".v..v.", "..v..v", "..v..v", ".v..v."] as const;

/** A table with a checked cloth, two bowls, bread and a candle, and a stool on each side. */
export function drawTable(): Bitmap {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	for (let left of [1, 53]) {
		sketch.fill(left, 46, 10, 4, "h").fill(left, 50, 10, 2, "w");
		sketch.fill(left + 1, 52, 2, 9, "W").fill(left + 7, 52, 2, 9, "W");
	}
	sketch.fill(13, 52, 3, 11, "W").fill(48, 52, 3, 11, "W");
	sketch.each((x, y) => {
		if (x < 9 || x > 54 || y < 28) return null;
		let hem = 53 + Math.round(Math.sin(x / 2.6) * 1.2);
		if (y > hem) return null;
		let isTop = y < 46;
		let isRed = ((x >> 2) + (y >> 2)) % 2 === 0;
		if (y === 46) return "R";
		if (isRed) return isTop ? "r" : "R";
		return isTop ? "e" : "E";
	});
	sketch.stamp(BOWL, 11, 33).stamp(BOWL, 41, 33);
	sketch.stamp(["..hhhh..", ".hYhYhh.", "hhhhhhhw", ".wwwwww."], 28, 40);
	sketch.fill(31, 27, 3, 9, "m").fill(33, 27, 1, 9, "s").fill(29, 36, 7, 2, "Y");
	sketch.stamp([".y.", "yyY", "yoY", ".o."], 31, 22);
	outline(sketch);
	sketch.stamp(STEAM, 13, 21).stamp(STEAM, 43, 21);
	return drawn(ground(sketch, 31.5, 60, 31, 4), STANDING_COLORS);
}
