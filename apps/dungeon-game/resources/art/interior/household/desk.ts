/**
 * The desk of a study.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { Sketch, TILE } from "../../sketch";
import { drawn } from "../../tileset";
import { TOWN_PALETTE } from "../../town/palette";
import { ground, outline } from "../../town/shapes";

import { beam } from "./beam";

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

/** The desk with its candle lit. */
export const DESK: Bitmap = drawn(drawDesk(), TOWN_PALETTE);
