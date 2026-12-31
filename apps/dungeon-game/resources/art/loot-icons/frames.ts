/**
 * The frame of each rank, which tells it by the number of its gems or by a mark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Plate } from "../bitmap";
import type { Grid } from "../sprite";

import { EDGE } from "../icon-lines";

import type { Rarity } from "./rarities";

import { RARITIES, RARITY_COLORS } from "./rarities";

/** The width and height of a frame, and where the icon goes in it from its corner. */
export const FRAME = { size: 22, inset: 3 } as const;

/** The first row of a mark, which lies over the lower edge of a frame. */
const MARK_ROW = 16;

/**
 * The marks of the two ranks that luck alone never finds, so each is told apart without its color: a pair of horns for
 * what a boss leaves, and three rings linked together for what goes with others.
 */
const MARKS: Readonly<Partial<Record<Rarity, Grid>>> = {
	trophy: [
		"oo.......oo",
		"owo.....owo",
		"owwooooowwo",
		"olwwwowwwlo",
		".olllolllo.",
		"..oolmloo..",
	],
	set: [
		"...............",
		"...............",
		"..ooo.ooo.ooo..",
		".owwwowwwowwwo.",
		"owooowooowooowo",
		".olllolllolllo.",
	],
};

/**
 * Draws the frame of a rank, with a gem on its lower edge for each rank over the common one, or the mark of the ones
 * that have it. Those and the two highest also have heavy corners, and the highest a second line.
 */
function frame(rarity: Rarity): Plate {
	let mark = MARKS[rarity];
	let rank = mark === undefined ? RARITIES.indexOf(rarity) : 0;
	let isHeavy = rank >= 4 || mark !== undefined;
	let last = FRAME.size - 1;
	let start = Math.floor((FRAME.size - rank * 3 + 1) / 2);
	let grid = Array.from({ length: FRAME.size }, (_row, y) =>
		Array.from({ length: FRAME.size }, (_key, x) => {
			let over = mark?.[y - MARK_ROW]?.[x - Math.floor((FRAME.size - mark[0]!.length) / 2)] ?? ".";
			if (over !== ".") return over;
			let along = x - start;
			let isGem = along >= 0 && along < rank * 3 - 1 && along % 3 < 2;
			if (y >= last - 2 && isGem) return y === last - 2 ? "w" : "l";
			if (y >= last - 2 && rank > 0 && along >= -1 && along < rank * 3) return "o";
			let depth = Math.min(x, y, last - x, last - y);
			let corner = Math.max(Math.min(x, last - x), Math.min(y, last - y));
			if (depth === 0) return corner === 0 ? "." : "o";
			if (depth === 1) return x === 1 || y === 1 ? "l" : "m";
			if (depth === 2) {
				if (isHeavy && corner < 6) return corner === 5 ? "o" : "l";
				return rank === 5 ? "d" : "o";
			}
			return "f";
		}).join(""),
	);
	let [l, m, d] = RARITY_COLORS[rarity];
	let palette = { o: EDGE, l, m, d, w: "#ffffff", f: "#1c1a34" };
	return { bitmap: Bitmap.parse(grid, { palettes: { default: palette } }) };
}

/** The frame of each rank, to draw under an icon. */
export const RARITY_FRAMES: Readonly<Record<Rarity, Plate>> = {
	common: frame("common"),
	uncommon: frame("uncommon"),
	rare: frame("rare"),
	epic: frame("epic"),
	legendary: frame("legendary"),
	mythic: frame("mythic"),
	trophy: frame("trophy"),
	set: frame("set"),
};
