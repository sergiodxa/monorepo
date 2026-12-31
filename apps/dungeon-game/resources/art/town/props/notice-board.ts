/**
 * The board where notices are pinned, with each number of papers it can have, and the one with a red roof where
 * company is hired.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Family } from "../../tileset";

import { Sketch, TILE } from "../../sketch";
import { drawn, familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";
import { ground, outline } from "../shapes";

/** Where the papers of the board of notices are and their size, in the order they are pinned up. */
const PAPERS = [
	[10, 19, 11, 14],
	[40, 20, 12, 15],
	[24, 18, 13, 10],
	[25, 30, 10, 10],
	[13, 35, 9, 6],
] as const;

/** The board of notices, two tiles by two, with some of its papers. */
function drawNoticeBoard(papers: number = PAPERS.length, roof = "βγε"): Sketch {
	let sketch = new Sketch(TILE * 2, TILE * 2);
	for (let x of [7, 53])
		sketch
			.fill(x, 12, 4, 49, "F")
			.fill(x, 12, 1, 49, "E")
			.fill(x + 3, 12, 1, 49, "H");
	sketch
		.fill(4, 13, 56, 32, "F")
		.fill(4, 13, 56, 2, "E")
		.fill(4, 43, 56, 2, "H")
		.fill(7, 17, 50, 25, "w");
	for (let [x, y, width, height] of PAPERS.slice(0, papers)) {
		sketch
			.fill(x + 1, y + 1, width, height, "H")
			.fill(x, y, width, height, "A")
			.fill(x, y + height - 1, width, 1, "C");
		for (let line = 3; line < height - 2; line += 2)
			sketch.fill(x + 2, y + line, width - 4 - (line % 3), 1, "D");
		sketch.fill(x + (width >> 1), y, 2, 2, "3");
	}
	let [light, plain, dark] = Array.from(roof) as [string, string, string];
	sketch.fill(2, 6, 60, 6, plain).fill(2, 6, 60, 2, light).fill(2, 11, 60, 2, dark);
	return ground(outline(sketch), 32, 60, 30, 4);
}

/** The most papers a board has while notices come and go. */
export const MOST_PAPERS = 4;

/** The colors of the roof of the board for company, as keys of the palette from light to dark. */
const HIRING_ROOF = "235";

/** A board with each number of papers, by that number. */
function papered(roof?: string): Record<string, Sketch> {
	let counts = Array.from({ length: MOST_PAPERS + 1 }, (_, papers) => papers);
	return Object.fromEntries(counts.map((papers) => [papers, drawNoticeBoard(papers, roof)]));
}

/** The board of the streets, with every paper it has room for. */
export const NOTICE_BOARD: Bitmap = drawn(drawNoticeBoard(), TOWN_PALETTE);

/** The board of notices with each number of papers. */
export const PINNED_BOARDS: Family = familyOf(papered(), TOWN_PALETTE);

/** The board for company with each number of papers. */
export const HIRING_BOARDS: Family = familyOf(papered(HIRING_ROOF), TOWN_PALETTE);
