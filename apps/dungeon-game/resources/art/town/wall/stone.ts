/**
 * The stone of the wall of the town: its courses, its paving and its battlements, for every piece of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Sketch, TILE, band, grain } from "../../sketch";

/** How many pixels a stretch of wall goes on for before it repeats. */
export const REPEAT = TILE * 4;

/** The keys of the stone from light to dark. */
const STONE = ["R", "U", "V", "W", "X", "Y", "T"] as const;

/** A key of the stone by how dark it is; what falls outside takes the nearest one. */
export function stone(shade: number): string {
	return STONE[Math.max(0, Math.min(STONE.length - 1, Math.round(shade)))]!;
}

/** Large worn stones in courses, by how dark they are around a middle tone, or null in a joint. */
export function blockAt(x: number, y: number, around: number, salt = 0): number | null {
	let course = Math.floor(y / 12);
	let line = y - course * 12;
	let shift = Math.floor(grain(course, 7, 161 + salt) * 8) * 4;
	let along = (((x + shift) % around) + around) % around;
	let start = 0;
	let index = 0;
	while (start < around) {
		let width = 20 + Math.floor(grain(index, course, 162 + salt) * 4) * 4;
		if (around - start - width < 18) width = around - start;
		if (along < start + width) {
			let left = along - start;
			let right = start + width - 1 - along;
			if (line === 11 || right === 0) return null;
			let isCorner = (left < 1 || right < 2) && (line < 1 || line > 9);
			if (isCorner && grain(index, course, 163) > 0.35) return null;
			let tone = band(
				grain(index, course, 164 + salt),
				[
					[0.28, "a"],
					[0.8, "b"],
				],
				"c",
			);
			let base = { a: 2.4, b: 3, c: 3.7 }[tone]!;
			if (line === 0 || left === 0) return base - 1;
			if (line === 10 || right === 1) return base + 1;
			return grain(x >> 1, y, 165) > 0.95 ? base + 1 : base;
		}
		start += width;
		index++;
	}
	return null;
}

/** The outer face of the wall at a pixel, with its slits, its moss and the damp at its foot. */
export function faceAt(x: number, y: number, foot: number): string {
	let block = blockAt(x, y, REPEAT);
	let toFoot = foot - y;
	let moss = toFoot - grain(x >> 2, 3, 166) * 5;
	if (moss < 0 && grain(x >> 1, y >> 1, 167) > 0.3) {
		return band(
			grain(x >> 1, y, 168),
			[
				[0.3, "K"],
				[0.75, "L"],
			],
			"M",
		);
	}
	if (block === null) return "T";
	return stone(block + (toFoot < 26 ? 0.8 : 0));
}

/** The paving of the way along the top of the wall. */
export function wayAt(x: number, y: number): string {
	let row = Math.floor(y / 11);
	let along = (x + row * 13) % 32;
	if (y % 11 === 0 || along === 0) return "W";
	if (y % 11 === 1 || along === 1) return "U";
	return grain(x >> 1, y >> 1, 169) > 0.93 ? "W" : "V";
}

/** A slit to shoot from, in a frame of lighter stones. */
export function carveSlit(sketch: Sketch, x: number, y: number): void {
	sketch
		.fill(x - 5, y - 3, 12, 28, "Y")
		.fill(x - 4, y - 2, 10, 26, "V")
		.fill(x - 4, y - 2, 10, 1, "U");
	sketch
		.fill(x - 1, y, 4, 22, "0")
		.fill(x - 3, y + 8, 8, 4, "0")
		.fill(x - 1, y, 1, 22, "Y");
}
