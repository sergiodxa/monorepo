/**
 * The feast of the town: poles with strings of lanterns across the square, and long tables with what each
 * person the character helped brought to them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Townsperson } from "~/app/services/game/types";

import { FEAST_POLES, FEAST_TABLES } from "~/app/services/game/neighborhood/square";

import type { Grid } from "../sprite";
import type { TileSet } from "../tiles";

import { Sketch, TILE } from "../sketch";

import type { Stand } from "./build";

import { Stack } from "./build";
import { ground, outline } from "./props";

/** A pole with ribbons around it, one tile wide and three high. */
function drawPole(): Sketch {
	let sketch = new Sketch(TILE * 3, TILE);
	sketch.fill(14, 8, 4, 78, "F").fill(14, 8, 1, 78, "E").fill(17, 8, 1, 78, "G");
	for (let [index, key] of ["2", "v", "β", "J"].entries()) {
		for (let turn of [0, 1]) sketch.fill(13, 16 + index * 9 + turn * 36, 6, 3, key);
	}
	sketch.fill(13, 3, 6, 6, "v").fill(13, 3, 2, 2, "u").fill(10, 84, 12, 5, "8");
	return ground(outline(sketch), 16, 88, 11, 4);
}

/** A long table with a cloth, jugs and cups on it. Three tiles wide and two high. */
function drawTable(): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 3);
	for (let x of [8, 82]) sketch.fill(x, 44, 6, 18, "F").fill(x, 44, 2, 18, "E");
	sketch.fill(2, 20, 92, 20, "A").fill(2, 20, 92, 2, "R");
	sketch.each((x, y) => {
		if (x < 2 || x > 93 || y < 40) return null;
		let hem = 50 + Math.abs(((x - 2) % 12) - 6) * 0.7;
		if (y > hem) return null;
		if (y > hem - 2) return "3";
		return (x - 2) % 12 < 2 ? "D" : "C";
	});
	sketch.fill(2, 39, 92, 2, "2");
	for (let x of [5, 35, 65]) {
		sketch
			.fill(x, 33, 5, 6, "0")
			.fill(x + 1, 33, 3, 5, "E")
			.fill(x + 1, 33, 3, 1, "v");
	}
	for (let x of [27, 59]) {
		sketch
			.fill(x, 22, 9, 12, "0")
			.fill(x + 1, 23, 7, 10, "6")
			.fill(x + 1, 23, 2, 10, "I");
		sketch.fill(x + 1, 23, 7, 2, "v").fill(x + 9, 25, 2, 6, "0");
	}
	return ground(outline(sketch), 48, 60, 46, 4);
}

/** What people bring, each on a plate as wide as a tile. */
const DISHES: ReadonlyArray<Grid> = [
	[
		"......000000......",
		"....00vvvvvv00....",
		"...0vuvEvuvEvv0...",
		"..0vEvuvEvuvEvw0..",
		"..0wwwwwwwwwwww0..",
		".0URRRRRRRRRRRRV0.",
		"..00000000000000..",
	],
	[
		"......00..........",
		".....0J00.00......",
		"...0033300J00.....",
		"..0322330333300...",
		".03233330323330...",
		".033333332333340..",
		"0RRRRRRRRRRRRRRV0.",
		".0000000000000000.",
	],
	[
		"......0000........",
		"....00QQQQ00......",
		"...0QRQQQQRQ0.....",
		"..0AAAAAAAAAA0....",
		"..0vCvvCvvCvv0....",
		"..0BBBBBBBBBB0....",
		".0RRRRRRRRRRRR0...",
		"..000000000000....",
	],
	[
		"...000000000......",
		"..0666666666770...",
		".006IJxIJxIJ6700..",
		"070066666667700700",
		"000667777777780000",
		"..0677777777780...",
		"...08888888880....",
		"....000000000.....",
	],
	[
		"........000.......",
		"...00000qqq000.0..",
		"..0qrrrrrrrrrr00s0",
		".0q0rrpprrpprrsss0",
		"..0prrrrrrrrrr00s0",
		"...0000000000..0..",
		".0RRRRRRRRRRRRRV0.",
		"..000000000000000.",
	],
	[
		"....00....00......",
		"...0vu0..0vu0.....",
		"..0vvvw00vvvw0....",
		"..0vvww00vvww0....",
		"...000uv0000......",
		"..0E0vvvw0EEF0....",
		".0EEE0000EEEFF0...",
		"..00000000000.....",
	],
];

/** The tiles only a feast uses. */
export const FEAST_TILES: TileSet = {
	...drawPole().cut("feast-pole"),
	...drawTable().cut("feast-table"),
	...Object.fromEntries(
		DISHES.map((grid, index) => [`dish-${index}`, new Sketch().stamp(grid, 7, 18).tile()]),
	),
};

/** Which dish somebody brings, the same one at every feast. */
function dishOf(who: Townsperson): number {
	let [kind, number] = who.split("-");
	return (Number(number) + (kind === "neighbor" ? 0 : 2)) % DISHES.length;
}

/** How far down the middle of a string of lanterns hangs, in tiles. */
const SAG = 0.7;

/** The strings of lanterns from one pole to the next. */
function layStrings(): Stand[] {
	return FEAST_POLES.slice(1).map(({ column: to, row }, index) => {
		let from = FEAST_POLES[index]!.column;
		let stack = new Stack(row);
		for (let column = from + 0.5; column < to; column++) {
			let share = (column + 0.5 - from - 0.5) / (to - from);
			let lift = SAG * (1 - 4 * share * (1 - share));
			stack.put("lamp-garland", column, row - 1.9 - lift);
		}
		return stack.stand();
	});
}

/** Lays what a feast has besides its poles and tables: the lanterns, and a dish for each person who brought one. */
export function layFeast(hosts: ReadonlyArray<Townsperson>): Stand[] {
	let dishes = FEAST_TABLES.map(({ column, row }, table) => {
		let stack = new Stack(row);
		for (let [place, who] of hosts.filter((_, index) => index % 2 === table).entries()) {
			if (place < 3) stack.put(`dish-${dishOf(who)}`, column + place, row - 0.85);
		}
		return stack;
	});
	return [
		...layStrings(),
		...dishes.filter((_, table) => hosts.length > table).map((stack) => stack.stand()),
	];
}
