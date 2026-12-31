/**
 * The plant of the first home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, grain } from "../sketch";
import { drawn } from "../tileset";

/** The leaves of the plant, from the ones behind to the ones in front: center, half sizes and tone. */
const LEAVES: ReadonlyArray<readonly [x: number, y: number, rx: number, ry: number]> = [
	[8, 7, 5, 5],
	[19, 6, 5.5, 5],
	[14, 5, 4.5, 4.5],
	[5, 12, 4.5, 4],
	[23, 12, 4.5, 4.5],
	[10, 12, 5, 4.5],
	[18, 12, 5, 4.5],
	[14, 15, 6, 3.6],
];

/** The plant in the corner: round leaves over a clay pot. */
function drawPlant(): Sketch {
	let sketch = new Sketch(30, 28);
	let reach = (x: number, y: number, [cx, cy, rx, ry]: (typeof LEAVES)[number]) =>
		((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
	sketch.each((x, y) => (LEAVES.some((leaf) => reach(x, y, leaf) < 1.5) ? "o" : null));
	for (let leaf of LEAVES) {
		sketch.each((x, y) => {
			let far = reach(x, y, leaf);
			if (far > 1) return null;
			let light = (x - leaf[0]) / leaf[2] + (y - leaf[1]) / leaf[3];
			if (far > 0.78 && light > 0) return "F";
			if (light < -0.75) return "l";
			if (light > 0.55 || grain(x, y, 6) < 0.08) return "G";
			return grain(x, y, 7) > 0.92 ? "l" : "g";
		});
	}
	sketch
		.fill(5, 18, 18, 5, "o")
		.fill(6, 19, 16, 3, "r")
		.fill(6, 19, 16, 1, "R")
		.fill(18, 20, 4, 2, "q");
	for (let y = 23; y < 30; y++) {
		let inset = 7 + Math.floor((y - 22) / 3);
		sketch.fill(inset, y, 28 - inset * 2, 1, "o");
		if (y === 29) continue;
		sketch.fill(inset + 1, y, 26 - inset * 2, 1, y === 23 ? "q" : "r");
		sketch.fill(inset + 1, y, 2, 1, "R").fill(24 - inset, y, 3, 1, "q");
	}
	return sketch;
}

/** The plant. */
export const PLANT: Bitmap = drawn(drawPlant(), {
	o: "#28222c",
	l: "#a4dc6c",
	g: "#62b04e",
	G: "#3f8a44",
	F: "#2a6238",
	R: "#eca070",
	r: "#cc7448",
	q: "#904a34",
});
