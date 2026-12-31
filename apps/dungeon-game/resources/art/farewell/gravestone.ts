/**
 * The gravestone of the last screen of an only life: gray stone with a round top and three letters, on a step with moss,
 * with twice the detail of a figure as every place has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../sprite";

import { grain, Sketch } from "../sketch";

/** The letters carved on the stone, two pixels thick. */
const LETTERS: ReadonlyArray<Grid> = [
	["ddddd.", "dddddd", "dd..dd", "dd..dd", "ddddd.", "ddddd.", "dd.dd.", "dd..dd", "dd..dd"],
	["dd", "dd", "dd", "dd", "dd", "dd", "dd", "dd", "dd"],
	["ddddd.", "dddddd", "dd..dd", "dd..dd", "dddddd", "ddddd.", "dd....", "dd....", "dd...."],
];

/** The size of the gravestone, with the step it stands on. */
const STONE = { width: 46, height: 58, step: 8 } as const;

/** Stone lit from the left, with moss at its foot. */
const PALETTES = {
	default: {
		edge: "#14101c",
		shine: "#ccd2e2",
		light: "#a8aec4",
		stone: "#868ca6",
		shade: "#626884",
		letters: "#33374c",
		moss: "#4c7048",
		"dark moss": "#38543c",
	},
};

/** The key the stone is carved with for each color. */
const KEYS = {
	0: "edge",
	w: "shine",
	a: "light",
	b: "stone",
	c: "shade",
	d: "letters",
	m: "moss",
	M: "dark moss",
} as const;

/** The body of the stone, whose upper edge is round. */
function carveStone(sketch: Sketch): Sketch {
	let middle = (STONE.width - 1) / 2;
	let foot = STONE.height - STONE.step;
	return sketch.each((x, y) => {
		let across = Math.abs(x - middle);
		let top = across < 6 ? 0 : ((across - 6) / 3.4) ** 2.1;
		if (across > 18.5 || y < top || y >= foot) return null;
		if (across > 17.5 || y < top + 1.2) return "0";
		if (y < top + 2.6 || x < 7) return "w";
		if (x < 9) return "a";
		if (x > 37) return "c";
		let isRim = across > 13.4 || y < top + 5.6;
		let isGroove = !isRim && (across > 12.4 || y < top + 6.6);
		if (isGroove) return "c";
		if (y > foot - 7 - grain(x >> 1, 0, 411) * 6) return grain(x, y, 412) < 0.5 ? "m" : "M";
		return grain(x >> 1, y >> 1, 413) < 0.12 ? "c" : "b";
	});
}

/** The step under the stone, a little wider than it. */
function layStep(sketch: Sketch): Sketch {
	let top = STONE.height - STONE.step;
	return sketch.each((x, y) => {
		if (y < top) return null;
		if (y === top || y === STONE.height - 1 || x === 0 || x === STONE.width - 1) return "0";
		if (y === top + 1) return "w";
		if (y > top + 4) return "c";
		return grain(x >> 1, y, 414) < 0.2 ? "m" : "b";
	});
}

/** Draws the gravestone, with its letters lit along the edge the light reaches. */
function drawStone() {
	let sketch = layStep(carveStone(new Sketch(STONE.height, STONE.width)));
	let x = 14;
	for (let letter of LETTERS) {
		let light = letter.map((row) => row.replaceAll("d", "a"));
		sketch.stamp(light, x + 1, 17).stamp(letter, x, 16);
		x += letter[0]!.length + 2;
	}
	sketch.fill(16, 29, 14, 1, "c").fill(16, 30, 14, 1, "a");
	return Bitmap.parse(sketch.grid(), { palettes: PALETTES, keys: KEYS });
}

/** The gravestone. */
export const GRAVESTONE = { bitmap: drawStone(), detail: 2 } as const;
