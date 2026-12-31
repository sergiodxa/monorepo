/**
 * The window with a morning that is not there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";
import { outline } from "../../town/shapes";

import { WALL_COLORS } from "./colors";
import { PLANT } from "./window/plant";

/** What is seen through the window: a hill with a house on it, a cloud and the sun. */
function morningAt(x: number, y: number): string {
	if (Math.hypot(x - 41, y - 18) < 4.4) return Math.hypot(x - 40, y - 17) < 3 ? "n" : "N";
	let cloud = Math.min(
		Math.hypot(x - 23, (y - 21) * 1.5),
		Math.hypot(x - 28, (y - 19) * 1.3),
		Math.hypot(x - 32, (y - 21) * 1.6),
	);
	if (cloud < 3.8) return "m";
	if (x > 35 && x < 41 && y > 32 && y < 37) return x === 38 && y > 34 ? "W" : "e";
	if (y > 28 && y <= 32 && Math.abs(x - 38) < y - 28) return "r";
	let hill = 36 - Math.sin((x - 12) / 11) * 3;
	if (y > hill + 5) return "G";
	if (y > hill) return grain(x >> 1, y >> 1, 411) < 0.16 ? "n" : "g";
	return y > 25 ? "S" : "s";
}

/** A window with red curtains and a pot on its sill. */
export function drawWindow(): Bitmap {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	sketch.each((x, y) => {
		if (x < 11 || x > 52 || y < 8 || y > 47) return null;
		if (x < 15 || x > 48 || y < 12 || y > 43) return x < 13 || y < 10 ? "h" : "w";
		if (Math.abs(x - 31.5) < 1.5 || Math.abs(y - 27.5) < 1) return x === 30 ? "h" : "w";
		return morningAt(x, y);
	});
	sketch.each((x, y) => {
		if (y < 10 || y > 41) return null;
		let from = Math.min(x - 14, 49 - x);
		let width = y < 33 ? 11 - (y - 10) * 0.32 : 4 + (y - 33) * 0.35;
		if (from < 0 || from > width) return null;
		if (y === 33 || y === 34) return "y";
		if (from > width - 1) return "R";
		if ((x >> 1) % 3 === 0 && (y >> 1) % 3 === 0) return "k";
		return (x >> 1) % 3 === 0 ? "R" : "r";
	});
	sketch.fill(12, 7, 40, 2, "Y").fill(10, 6, 3, 4, "y").fill(51, 6, 3, 4, "y");
	sketch.fill(8, 47, 48, 3, "h").fill(8, 50, 48, 2, "W");
	sketch.fill(20, 41, 7, 6, "W").fill(20, 41, 5, 6, "w").fill(19, 40, 9, 2, "h");
	sketch.stamp(PLANT, 20, 36);
	outline(sketch);
	return drawn(
		sketch.each((x, y) => (y > 52 && y < 56 && x > 10 && x < 54 ? "_" : null)),
		WALL_COLORS,
	);
}
