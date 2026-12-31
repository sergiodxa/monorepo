/**
 * The surfaces of the ground, each one a rule for every pixel, so their tiles and their edges join without a seam.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { TILE, band, grain } from "../../sketch";

/** The key of a surface at a pixel, the same in every tile, so its tiles join without a seam. */
export type Surface = (x: number, y: number) => string;

/** Plain grass: flat, with short strokes of a lighter and a darker green. */
export function grassAt(x: number, y: number): string {
	return band(
		grain(x >> 1, y, 3),
		[
			[0.035, "b"],
			[0.075, "d"],
		],
		"c",
	);
}

/** Trodden earth, with its grain along the way. */
export function dirtAt(x: number, y: number): string {
	return band(
		grain(x >> 2, y, 5),
		[
			[0.05, "e"],
			[0.11, "h"],
		],
		"f",
	);
}

/** The width of each stone in the four rows of cobbles, and how far each row is moved. */
const COURSES = [
	{ from: 0, widths: [9, 7, 9, 7] },
	{ from: 5, widths: [8, 9, 6, 9] },
	{ from: 2, widths: [7, 9, 9, 7] },
	{ from: 7, widths: [9, 6, 9, 8] },
] as const;

/** Rounded stones in rows; a salt changes which ones are lighter or darker. */
export function cobbleAt(x: number, y: number, salt = 0): string {
	let row = Math.floor(y / 8) % 4;
	let course = COURSES[row]!;
	let along = (x - course.from + TILE) % TILE;
	let stone = 0;
	while (along >= course.widths[stone]!) along -= course.widths[stone++]!;
	let last = course.widths[stone]! - 1;
	let line = y % 8;
	if (line === 7 || along === last) return "o";
	let isCorner = (along === 0 || along === last - 1) && (line === 0 || line === 6);
	if (isCorner) return "o";
	if (line === 6) return "n";
	let tone = grain(stone, row, 31 + salt);
	if (line === 0) return tone > 0.3 ? "k" : "l";
	if (grain(x, y, 33) > 0.95) return "n";
	return band(
		tone,
		[
			[0.22, "m"],
			[0.84, "l"],
		],
		"k",
	);
}

/** Still water, lighter in short waves. */
export function waterAt(x: number, y: number): string {
	let wave = Math.sin((x / TILE) * Math.PI * 4 + (y >> 2)) * 0.5 + 0.5;
	return y % 8 === 3 && wave > 0.72 ? "q" : band(grain(x >> 2, y >> 1, 41), [[0.12, "s"]], "r");
}

/** Dressed stone in rows of eight pixels, the blocks of each row over the joints of the one below. */
export function ashlarAt(x: number, y: number, salt = 0): string {
	let row = Math.floor(y / 8);
	let along = (x + (row % 2) * 8) % 16;
	let line = y % 8;
	if (line === 7 || along === 15) return "Y";
	let block = grain(Math.floor((x + (row % 2) * 8) / 16) % 2, row % 4, 61 + salt);
	if (line === 0 || along === 0) return block > 0.5 ? "U" : "V";
	if (line === 6) return "X";
	if (grain(x, y, 62) > 0.96) return "X";
	return block > 0.68 ? "V" : "W";
}
