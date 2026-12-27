/**
 * What makes each room of a home the one it is: a wardrobe and a night table for whoever sleeps there,
 * and a desk, a globe and a map for whoever studies. They share the wood of the rest of the furniture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TileSet } from "../tiles";

import { band, grain, Sketch, TILE } from "../sketch";
import { ground, outline } from "../town/props";

/** Fills a piece of wood, lit from its upper left corner. */
export function beam(sketch: Sketch, x: number, y: number, width: number, height: number): Sketch {
	return sketch.each((column, row) => {
		let [across, down] = [column - x, row - y];
		if (across < 0 || down < 0 || across >= width || down >= height) return null;
		if (across === 0 || down === 0) return "E";
		if (across === width - 1 || down === height - 1) return "G";
		return grain(column >> 3, row >> 1, 241) < 0.18 ? "G" : "F";
	});
}

/** A wardrobe two tiles wide, with a cornice, two doors with panels and knobs of brass. */
function drawWardrobe(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE * 2);
	beam(sketch, 5, 14, 54, 74);
	sketch
		.fill(2, 7, 60, 7, "F")
		.fill(2, 7, 60, 2, "e")
		.fill(2, 12, 60, 2, "G")
		.fill(6, 86, 8, 5, "G")
		.fill(50, 86, 8, 5, "G");
	for (let left of [8, 33]) {
		sketch.fill(left, 18, 23, 58, "G");
		beam(sketch, left + 1, 19, 21, 56);
		for (let [top, height] of [
			[23, 18],
			[46, 25],
		] as const) {
			sketch
				.fill(left + 4, top, 15, height, "H")
				.fill(left + 5, top + 1, 14, height - 1, "E")
				.fill(left + 5, top + 1, 13, height - 2, "F")
				.fill(left + 7, top + 3, 9, height - 6, "E")
				.fill(left + 7, top + 3, 9, 1, "e");
		}
	}
	sketch.fill(31, 18, 2, 58, "H");
	for (let x of [28, 34]) sketch.fill(x, 43, 2, 4, "v").fill(x, 43, 2, 1, "u");
	sketch.fill(7, 79, 50, 6, "G").fill(7, 79, 50, 1, "E").fill(29, 81, 6, 2, "v");
	return ground(outline(sketch), 32, 90, 29, 4);
}

/** A night table with a drawer, and on it a jug and a book left open face down. */
function drawNightTable(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	beam(sketch, 5, 34, 22, 22);
	sketch.fill(5, 55, 4, 5, "G").fill(23, 55, 4, 5, "G");
	sketch.fill(3, 27, 26, 8, "E").fill(3, 27, 26, 1, "e").fill(3, 34, 26, 1, "H");
	sketch
		.fill(8, 38, 16, 7, "H")
		.fill(9, 39, 15, 6, "E")
		.fill(9, 39, 14, 5, "F")
		.fill(14, 41, 4, 2, "v")
		.fill(8, 48, 16, 1, "H");
	sketch
		.fill(6, 18, 9, 12, "0")
		.fill(7, 17, 7, 12, "β")
		.fill(7, 19, 2, 9, "α")
		.fill(12, 18, 2, 11, "δ")
		.fill(8, 16, 5, 2, "δ")
		.fill(15, 20, 2, 5, "δ");
	sketch
		.fill(18, 26, 9, 5, "0")
		.fill(19, 25, 7, 4, "3")
		.fill(19, 25, 7, 1, "2")
		.fill(19, 29, 7, 1, "A");
	return ground(outline(sketch), 16, 60, 12, 4);
}

/** A desk three tiles wide with an open book, a candle, an inkwell with its quill, and rolls of paper. */
function drawDesk(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 3);
	for (let left of [7, 65]) {
		beam(sketch, left, 34, 24, 25);
		for (let top of [38, 48]) {
			sketch
				.fill(left + 3, top, 18, 8, "H")
				.fill(left + 4, top + 1, 17, 7, "E")
				.fill(left + 4, top + 1, 16, 6, "F")
				.fill(left + 10, top + 3, 4, 2, "v");
		}
	}
	sketch.fill(31, 34, 34, 15, "H").fill(31, 34, 34, 3, "0");
	beam(sketch, 3, 16, 90, 16);
	sketch.fill(3, 31, 90, 5, "G").fill(3, 31, 90, 1, "e").fill(3, 35, 90, 1, "H");
	sketch.fill(25, 17, 45, 13, "K").fill(25, 17, 45, 1, "L").fill(26, 18, 43, 11, "K");
	for (let [left, tone] of [
		[34, "A"],
		[47, "B"],
	] as const) {
		sketch.fill(left, 16, 13, 12, tone).fill(left, 27, 13, 1, "D");
		for (let y of [18, 20, 22, 24]) sketch.fill(left + 2, y, 9 - (y % 3), 1, "D");
	}
	sketch.fill(46, 16, 1, 12, "D").fill(33, 17, 1, 12, "3").fill(60, 17, 1, 12, "3");
	sketch
		.fill(74, 18, 8, 8, "0")
		.fill(75, 19, 6, 6, "ε")
		.fill(75, 19, 2, 5, "γ")
		.stamp([".....gg", "....gg.", "...gU..", "..gU...", "..U....", ".W.....", ".W....."], 77, 9);
	sketch
		.fill(10, 23, 11, 4, "w")
		.fill(10, 23, 11, 2, "v")
		.fill(13, 11, 5, 13, "A")
		.fill(16, 11, 2, 13, "C");
	for (let [x, y] of [
		[82, 22],
		[84, 26],
	] as const)
		sketch
			.fill(x, y, 8, 4, "B")
			.fill(x, y, 8, 1, "A")
			.fill(x, y + 3, 8, 1, "D");
	return ground(outline(sketch), 48, 60, 44, 4);
}

/** A globe on a stand of three legs, with a ring of brass around it. */
function drawGlobe(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE);
	sketch
		.fill(14, 40, 4, 12, "F")
		.fill(14, 40, 1, 12, "E")
		.fill(8, 52, 16, 3, "F")
		.fill(8, 52, 16, 1, "E")
		.fill(7, 55, 4, 4, "G")
		.fill(21, 55, 4, 4, "G");
	sketch.each((x, y) => {
		let [across, down] = [x - 15.5, y - 26.5];
		let far = Math.hypot(across, down);
		if (far > 14) return null;
		if (far > 12) return across + down < 0 ? "u" : "w";
		let isLand =
			Math.hypot((across + 4) / 5, (down + 3) / 6) < 1 ||
			Math.hypot((across - 6) / 4, (down - 5) / 5) < 1 ||
			Math.hypot((across + 1) / 4, (down - 8) / 2.5) < 1;
		let tones = isLand ? ["J", "K", "L"] : ["α", "β", "δ"];
		return band(
			(across + down) / 12,
			[
				[-0.5, tones[0]!],
				[0.6, tones[1]!],
			],
			tones[2]!,
		);
	});
	return ground(outline(sketch), 16, 58, 11, 4);
}

/** A map of the coast in a frame, for a wall. */
function drawMap(): Sketch {
	return new Sketch(TILE * 2, TILE * 2).each((x, y) => {
		if (y < 6 || y > 47) return null;
		let inset = Math.min(x, 63 - x, y - 6, 47 - y);
		if (inset === 0) return "0";
		if (inset < 4) return x < 4 || y < 10 ? "E" : "G";
		if (inset === 4) return "0";
		let coast = 30 + Math.sin(x * 0.21) * 6 + Math.sin(x * 0.53 + 1) * 3;
		let island = Math.hypot((x - 46) / 7, (y - 17) / 4.5);
		if (Math.abs(island - 1) < 0.16 || Math.abs(y - coast) < 0.8) return "h";
		if (island < 1 || y > coast) return grain(x >> 1, y >> 1, 251) < 0.12 ? "f" : "C";
		let isRoute = Math.abs(y - (26 - x * 0.18)) < 0.7 && x > 14 && x < 40 && x % 5 < 3;
		if (isRoute) return "3";
		return y % 6 === 0 && (x + y) % 9 < 3 ? "C" : "B";
	});
}

/** What the rooms of a home are furnished with besides what every building has. */
export const HOUSEHOLD_TILES: TileSet = {
	...drawWardrobe().cut("wardrobe"),
	...drawNightTable().cut("night-table"),
	...drawDesk().cut("desk"),
	...drawGlobe().cut("globe"),
	...drawMap().cut("map"),
};
