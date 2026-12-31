/**
 * The cases against the walls, with books, papers or bottles on their boards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Fullness } from "../../home";
import type { Family } from "../../tileset";

import { FULLNESS } from "../../home";
import { Sketch, TILE, grain } from "../../sketch";
import { drawn, familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { outline } from "../../town/shapes";

import { woodAt } from "./wood";

/** What stands on a board of a case, from its lower left corner. */
type Goods = (sketch: Sketch, left: number, foot: number, width: number, salt: number) => void;

/** A case with three boards, as wide as asked and three tiles high. */
function drawCase(columns: number, goods: Goods, salt = 0): Sketch {
	let width = columns * TILE;
	let sketch = new Sketch(TILE * 3, width);
	sketch
		.each((x, y) => (x > 1 && x < width - 2 && y > 7 && y < 94 ? woodAt(y, x, 206) : null))
		.fill(0, 5, width, 5, "F")
		.fill(0, 5, width, 1, "e")
		.fill(0, 9, width, 1, "G");
	for (let [index, top] of [13, 38, 63].entries()) {
		sketch.fill(5, top, width - 10, 21, "H").fill(5, top, width - 10, 2, "0");
		sketch.fill(4, top + 21, width - 8, 3, "E").fill(4, top + 23, width - 8, 1, "G");
		goods(sketch, 7, top + 21, width - 14, index + salt);
	}
	sketch.fill(3, 88, width - 6, 6, "G").fill(3, 88, width - 6, 1, "0");
	return outline(sketch);
}

/** The colors a bottle comes in: its lit side, its liquid and its shade. */
const LIQUIDS = [
	["1", "2", "4"],
	["ζ", "η", "ι"],
	["O", "P", "t"],
	["u", "v", "w"],
	["Q", "3", "5"],
] as const;

/** A bottle, round or tall, by its lower left corner. */
export function drawBottle(sketch: Sketch, x: number, foot: number, index: number): void {
	let [light, paint, shade] = LIQUIDS[index % LIQUIDS.length]!;
	let isTall = index % 3 === 1;
	let [width, height] = isTall ? [7, 11] : [9, 8];
	let top = foot - height;
	let middle = x + (width >> 1);
	sketch
		.fill(x, top + 1, width, height - 1, "0")
		.fill(x + 1, top, width - 2, height, "0")
		.fill(x + 1, top + 1, width - 2, height - 2, paint)
		.fill(x + 1, top + 1, width - 2, 2, "N")
		.fill(x + 2, top + 3, 1, height - 5, light)
		.fill(x + width - 2, top + 3, 1, height - 4, shade)
		.fill(middle - 2, top - 4, 5, 5, "0")
		.fill(middle - 1, top - 3, 3, 4, "N")
		.fill(middle - 1, top - 5, 3, 2, "F");
}

/** Bottles side by side. */
export const bottles: Goods = (sketch, left, foot, width, salt) => {
	for (let x = left, index = salt * 2; x + 9 <= left + width; x += 11, index++) {
		if (grain(index, salt, 207) < 0.14) continue;
		drawBottle(sketch, x, foot, Math.floor(grain(index, salt, 208) * 15));
	}
};

/** Books and rolls of paper, the ones that are there once a case is this full; a full one has them all. */
const papersAt =
	(fullness: Fullness): Goods =>
	(sketch, left, foot, width, salt) => {
		let covers = ["3", "γ", "θ", "w", "ν"];
		for (let x = left, index = 0; x + 6 <= left + width; index++) {
			let isRolls = grain(index, salt, 209) < 0.25 && x + 13 <= left + width;
			if (fullness < 1 + ((index * 3 + salt) % 4)) {
				x += isRolls ? 13 : 6;
				continue;
			}
			if (isRolls) {
				for (let [across, up] of [
					[0, 6],
					[6, 6],
					[3, 12],
				] as const)
					sketch
						.fill(x + across, foot - up, 6, 6, "0")
						.fill(x + across + 1, foot - up + 1, 4, 4, "B")
						.fill(x + across + 2, foot - up + 2, 2, 2, "D");
				x += 13;
				continue;
			}
			let height = 13 + Math.floor(grain(index, salt, 210) * 5);
			let cover = covers[Math.floor(grain(index, salt, 211) * covers.length)]!;
			sketch
				.fill(x, foot - height, 6, height, "0")
				.fill(x + 1, foot - height + 1, 4, height - 1, cover)
				.fill(x + 1, foot - height + 3, 4, 1, "u")
				.fill(x + 1, foot - 4, 4, 1, "u");
			x += 6;
		}
	};

/** The case of the Guild, full of papers. */
export const PAPER_CASE: Bitmap = drawn(drawCase(2, papersAt(4)), TOWN_PALETTE);

/** The bookcase of a home at each fullness. */
export const BOOKCASES: Family = familyOf(
	Object.fromEntries(FULLNESS.map((fullness) => [fullness, drawCase(2, papersAt(fullness))])),
	TOWN_PALETTE,
);

/** The cases of the shop, which hold different bottles. */
export const BOTTLE_CASES: Family = familyOf(
	{ bottles: drawCase(3, bottles), flasks: drawCase(3, bottles, 3) },
	TOWN_PALETTE,
);
