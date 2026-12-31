/**
 * The barricade somebody built against what comes from below.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Family } from "../../tileset";

import { Sketch, TILE, band, grain } from "../../sketch";
import { familyOf } from "../../tileset";

import { COLORS } from "./colors";

/** One tile of a barricade, two high: beams tied together, and stakes that point down the floor. */
function drawBarricade(end: "w" | "m" | "e"): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	let [from, to] = [end === "w" ? 4 : 0, end === "e" ? TILE - 5 : TILE - 1];
	sketch.each((x, y) => (y > 55 && y < 62 && x >= from && x <= to ? "_" : null));
	let beam = (top: number, slope: number, salt: number) => {
		sketch.each((x, y) => {
			let line = y - top - Math.round(Math.sin((x / TILE) * Math.PI * 2) * slope);
			if (x < from || x > to || line < 0 || line > 8) return null;
			if (line === 0 || line === 8 || x === from - 1 || (end !== "m" && (x === from || x === to))) {
				if (line === 0 || line === 8 || (end === "w" && x === from)) return "0";
				if (end === "e" && x === to) return "0";
			}
			if (line === 1) return "h";
			if (line > 5) return "W";
			return grain(x >> 2, line, salt) < 0.2 ? "W" : "w";
		});
	};
	beam(18, 0, 222);
	beam(36, 0, 223);
	for (let [index, left] of [2, 12, 22].entries()) {
		if ((end === "w" && index === 0) || (end === "e" && index === 2)) continue;
		let [top, tip] = [8 + ((index * 5) % 7), 57 + ((index * 3) % 5)];
		sketch.each((x, y) => {
			let across = x - left;
			let half = y > tip - 9 ? Math.max(0, (tip - y) / 9) * 4 : 4;
			let off = Math.abs(across - 4);
			if (y < top || y > tip || off > half + 0.5) return null;
			if (off > half - 0.5 || y === top || y >= tip - 1) return "0";
			if (y < top + 4) return "h";
			if (y > tip - 9) return across < 4 ? "p" : "P";
			return band(
				across,
				[
					[2.5, "h"],
					[5, "w"],
				],
				"W",
			);
		});
		for (let y of [21, 24, 39, 42]) sketch.fill(left, y, 8, 1, "P").fill(left, y + 1, 8, 1, "q");
	}
	return sketch;
}

/** The barricade by the end of it each tile is, west, middle or east. */
export const BARRICADES: Family = familyOf(
	{ w: drawBarricade("w"), m: drawBarricade("m"), e: drawBarricade("e") },
	COLORS,
);
