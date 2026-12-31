/**
 * How hard a start is, as three steps that go up: as many of them are lit as the start is hard, and the lit
 * ones share a color, so it reads by its shape before its color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { StartLevel } from "~/app/services/game/gods";

import { LEVELS_OF_START } from "~/app/services/game/gods";

import type { Plate } from "./bitmap";

import { Sketch } from "./sketch";

/** The light, the middle and the dark of the lit steps of each level. */
const COLORS: Readonly<Record<StartLevel, readonly [string, string, string]>> = {
	easy: ["#d8ffb0", "#78cc58", "#3c8048"],
	normal: ["#fff4b8", "#f0b840", "#a86c2c"],
	hard: ["#ffb8a0", "#ec5040", "#982c3c"],
};

/** Draws the steps of a level. */
function drawSteps(level: StartLevel): Plate {
	let sketch = new Sketch(16, 16);
	let lit = LEVELS_OF_START.indexOf(level);
	for (let step of LEVELS_OF_START.keys()) {
		let [x, height] = [step * 5, 6 + step * 4];
		let y = 15 - height;
		sketch.fill(x, y, 6, height, "o");
		if (step > lit) sketch.fill(x + 1, y + 1, 4, height - 2, "e");
		else {
			sketch
				.fill(x + 1, y + 1, 4, height - 2, "m")
				.fill(x + 1, y + 1, 4, 1, "l")
				.fill(x + 4, y + 2, 1, height - 3, "d");
		}
	}
	let [l, m, d] = COLORS[level];
	let palettes = { default: { o: "#0a0818", e: "#262c5c", l, m, d } };
	return { bitmap: Bitmap.parse(sketch.grid(), { palettes }) };
}

/** The drawing of each level. */
export const START_LEVEL_ICONS: Readonly<Record<StartLevel, Plate>> = {
	easy: drawSteps("easy"),
	normal: drawSteps("normal"),
	hard: drawSteps("hard"),
};
