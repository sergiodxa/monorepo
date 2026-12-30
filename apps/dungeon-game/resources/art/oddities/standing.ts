/**
 * The details that stand and stop steps and arrows, on the solid floor of a safe zone or in the place of a
 * pillar: a table set for two with its soup still warm, and a snowman where nobody could make one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";

import { grain, Sketch, TILE } from "../sketch";
import { ground, outline } from "../town/props";

/** The colors of what stands. */
export const STANDING_COLORS: Palette = {
	0: "#14101c",
	_: "#0a081877",
	w: "#a8744a",
	W: "#744a34",
	h: "#cf9a64",
	m: "#ffffff",
	M: "#dce4f4",
	s: "#b4c4e4",
	r: "#d84848",
	R: "#a02c3c",
	e: "#f4ecdc",
	E: "#ccb8a8",
	o: "#f0883c",
	O: "#b85828",
	y: "#ffd868",
	Y: "#e8a848",
	g: "#6cb458",
	b: "#5488d8",
	B: "#345c9c",
	v: "#ffffffa0",
	V: "#ffffff58",
};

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
export function drawTable(): Sketch {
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
	return ground(sketch, 31.5, 60, 31, 4);
}

/** A snowman with sunglasses, a carrot, a scarf and a cold drink. */
export function drawSnowman(): Sketch {
	let sketch = new Sketch(TILE * 2);
	let ball = (cx: number, cy: number, radius: number, salt: number) => {
		sketch.each((x, y) => {
			let [across, down] = [x - cx, y - cy];
			if (Math.hypot(across, down) > radius) return null;
			let light = (across + down * 1.4) / radius + (grain(x >> 1, y >> 1, salt) - 0.5) * 0.3;
			if (light > 1.05) return "s";
			return light > 0.35 ? "M" : "m";
		});
	};
	ball(15, 50, 12, 441);
	ball(15, 30, 9, 442);
	sketch.fill(7, 27, 17, 2, "0").fill(8, 29, 6, 3, "0").fill(16, 29, 6, 3, "0");
	sketch.fill(9, 28, 2, 1, "b").fill(17, 28, 2, 1, "b");
	sketch.stamp(["oooo..", "ooooOO", "OO...."], 14, 32);
	sketch.stamp(["0...0", ".000."], 12, 36);
	sketch.fill(7, 38, 17, 3, "r").fill(7, 40, 17, 1, "R");
	sketch.fill(19, 41, 4, 8, "r").fill(22, 41, 1, 8, "R").fill(19, 48, 4, 1, "y");
	for (let y of [44, 49, 54]) sketch.fill(13, y, 2, 2, "0");
	sketch.stamp(["W.....", ".WW...", "...WW.", ".....W"], 0, 41);
	sketch.stamp(["....r.", "...r..", "yyyyy.", "yYyyY.", ".yyY..", ".yyY.."], 25, 37);
	sketch.fill(25, 43, 4, 2, "W");
	outline(sketch);
	return ground(sketch, 15, 60, 14, 3.6);
}
