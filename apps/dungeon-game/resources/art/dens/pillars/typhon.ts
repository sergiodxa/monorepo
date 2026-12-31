/**
 * The pillar of the den of Typhon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";

/** The pillar of the den: a post of black stone with the end of a chain still around it. */
function drawPost(): string[] {
	let sketch = new Sketch(TILE * 2);
	sketch.each((x, y) => {
		let half = 9 + (y > 52 ? 3 : 0) - (y < 8 ? Math.round((8 - y) * 0.7) : 0);
		let across = x - 15.5;
		if (y < 2 || y > 61 || Math.abs(across) > half) return null;
		if (Math.abs(across) > half - 1 || y > 60 || y === 2) return "0";
		let isChain = (y > 24 && y < 32) || (y > 38 && y < 46);
		if (isChain) {
			let link = (x + (y > 36 ? 4 : 0)) % 8;
			if (y === 25 || y === 31 || y === 39 || y === 45 || link === 0) return "0";
			return link < 4 ? "l" : "m";
		}
		if (Math.abs(across + 2 + Math.sin(y * 0.5) * 2) < 0.8 && y > 46) return "r";
		if (across < -4) return "a";
		return across < 3 ? "b" : "c";
	});
	return sketch.grid();
}

/** The pillar, a tile wide and two tall. */
export const TYPHON_PILLAR: Bitmap = drawn(drawPost(), {
	0: "#120c1c",
	a: "#6c5c7c",
	b: "#4a3e5c",
	c: "#302842",
	l: "#b8a8b4",
	m: "#786880",
	r: "#d85030",
});
