/**
 * The window of the first home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch } from "../sketch";
import { drawn } from "../tileset";

import { WOOD } from "./wood";

/** The sky over the city's roofs through one side of the window. */
function drawView(
	sketch: Sketch,
	left: number,
	clouds: readonly string[],
	roofs: readonly string[],
): void {
	sketch.fill(left, 4, 15, 22, "s").fill(left, 4, 15, 4, "S").fill(left, 14, 15, 5, "t");
	sketch.stamp(clouds, left, 6).stamp(roofs, left, 17);
	sketch.fill(left, 4, 15, 1, "Q").fill(left, 4, 1, 22, "Q");
	for (let step = 0; step < 6; step++) sketch.fill(left + 11 - step, 5 + step, 2, 1, "v");
}

/** The window, with the sky and the roofs of the city. */
function drawWindow(): Sketch {
	let sketch = new Sketch(30, 40)
		.fill(0, 0, 40, 30, "o")
		.fill(1, 1, 38, 25, "k")
		.fill(1, 1, 38, 1, "h")
		.fill(1, 1, 1, 25, "h")
		.fill(38, 2, 1, 24, "D")
		.fill(3, 3, 34, 24, "o");
	drawView(
		sketch,
		4,
		["...............", "......www......", "....wwwwww.....", "..wwwwwwwww....", "...ccccccc....."],
		[
			"....y..........",
			"....R.....y....",
			"...rrR...rRR...",
			"..rrrRR.rrRRR..",
			".rrrrRRRrrrRRR.",
			"pppyppRpppyppRP",
			"pppppPPppppPPPP",
			"pypppPPpyppPPPP",
			"pppppPPppppPPPP",
		],
	);
	drawView(
		sketch,
		21,
		["..........ww...", ".........wwwww.", "..ww....wwwwwww", ".wwwww....ccccc", "..ccc.........."],
		[
			"...........y...",
			"...........R...",
			"....R.....rrR..",
			"...rrR...rrrRR.",
			"..rrrRR.rrrrRRR",
			".rrrrRRRppyppPP",
			"ppyppPPPpppppPP",
			"pppppPPPpyppyPP",
			"ppyppPPPpppppPP",
		],
	);
	sketch
		.fill(19, 3, 2, 24, "k")
		.fill(19, 3, 1, 24, "h")
		.fill(3, 13, 34, 1, "h")
		.fill(3, 14, 34, 1, "K");
	sketch.fill(18, 4, 1, 22, "o").fill(21, 4, 1, 9, "o").fill(21, 15, 1, 11, "o");
	return sketch
		.fill(0, 26, 40, 1, "h")
		.fill(0, 27, 40, 2, "K")
		.fill(0, 27, 1, 2, "o")
		.fill(39, 26, 1, 3, "o")
		.fill(0, 29, 40, 1, "o");
}

/** The window. */
export const WINDOW: Bitmap = drawn(drawWindow(), {
	...WOOD,
	S: "#74bce8",
	s: "#8ed0f2",
	t: "#b8e4f4",
	Q: "#4f86b4",
	v: "#c4ecfa",
	w: "#ffffff",
	c: "#d2e6f4",
	y: "#ffe08a",
	r: "#d8745a",
	R: "#a84c40",
	p: "#c8a88c",
	P: "#94765f",
});
