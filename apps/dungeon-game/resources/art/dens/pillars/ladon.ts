/**
 * The pillar of the den of Ladon, and the apples of gold that also lie on its floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE, grain } from "../../sketch";
import { drawn } from "../../tileset";

/** An apple of gold, by keys of its colors. */
export const APPLE = [
	".....00.....",
	"....0s0gg...",
	"..000s0gg0..",
	".0aab0bbb0..",
	"0aaabbbbbc0.",
	"0ahabbbbcc0.",
	"0aabbbbbcc0.",
	"0abbbbbccc0.",
	".0bbbbccc0..",
	"..0bccc00...",
	"...0000.....",
];

export const GOLD = {
	0: "#2c1810",
	a: "#fff0a0",
	b: "#f4bc3c",
	c: "#b06c20",
	h: "#ffffff",
	s: "#6c4828",
	g: "#68b04c",
};

/** The pillar of the den: a young tree with an apple of gold. */
function drawTree(): string[] {
	let sketch = new Sketch(TILE * 2).each((x, y) => {
		let crown =
			Math.hypot((x - 15.5) / 14.5, (y - 18) / 16.5) + (grain(x >> 1, y >> 1, 31) - 0.5) * 0.12;
		if (crown <= 1) {
			if (crown > 0.9) return "0";
			let light = (15 - x) * 0.3 + (18 - y) + (grain(x >> 1, y >> 1, 32) - 0.5) * 12;
			if (light > 6) return "l";
			return light > -5 ? "m" : "n";
		}
		let half = 4 + (y > 52 ? (y - 52) * 0.55 : 0);
		let across = x - 15.5;
		if (y < 30 || y > 61 || Math.abs(across) > half) return null;
		if (Math.abs(across) > half - 1 || y === 61) return "0";
		return across < 0 ? "t" : "u";
	});
	let small = APPLE.slice(2).map((row) => row.replaceAll("s", "0").replaceAll("g", "l"));
	return sketch.stamp(small, 4, 18).stamp(small, 17, 9).grid();
}

/** The pillar, a tile wide and two tall. */
export const LADON_PILLAR: Bitmap = drawn(drawTree(), {
	...GOLD,
	0: "#10201a",
	l: "#7cc05c",
	m: "#3c8444",
	n: "#1f5434",
	t: "#94704c",
	u: "#5c3e2c",
});
