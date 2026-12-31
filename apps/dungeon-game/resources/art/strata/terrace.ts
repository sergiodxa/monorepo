/**
 * The flat tops of the buildings of a floor city: under a roof of rock it never rains, so each one ends in a
 * terrace of tiles in its own color behind a low wall of stone, and the Guild in battlements.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";
import type { RoofColor } from "../town/palette";

import { grain, Sketch, TILE } from "../sketch";
import { cut, drawn, join } from "../tileset";
import { ROOFS, TOWN_PALETTE } from "../town/palette";

/** What a terrace is like. */
interface Terrace {
	columns: number;
	rows: number;
	color: RoofColor;
	/** Whether its low wall has battlements. */
	isGrand: boolean;
}

/** The terrace of each building of a city. */
export const TERRACES = {
	guild: { columns: 10, rows: 2, color: "red", isGrand: true },
	store: { columns: 6, rows: 2, color: "green", isGrand: false },
	forge: { columns: 6, rows: 2, color: "slate", isGrand: false },
	inn: { columns: 6, rows: 2, color: "red", isGrand: false },
	bank: { columns: 6, rows: 2, color: "blue", isGrand: false },
} as const satisfies Record<string, Terrace>;

/** The size of the low wall around a terrace, in pixels: how wide it is from above, and its inner face. */
const LEDGE = { wide: 7, face: 6, inset: 2 } as const;

/** The battlements: how wide each one is, how far it is to the next, and how high. */
const MERLON = { wide: 14, every: 26.4, high: 11 } as const;

/** How wide the tiles of the ground of a terrace are, in pixels. */
const SLAB = 12;

/** The ground of a terrace at a point: square tiles in the color of the building, some of them worn. */
function groundAt([light, plain, dark, joint]: ReadonlyArray<string>, x: number, y: number) {
	let [across, down] = [x % SLAB, y % SLAB];
	if (across === 0 || down === 0) return joint!;
	if (across === 1 || down === 1) return light!;
	return grain(Math.floor(x / SLAB), Math.floor(y / SLAB), 241) < 0.3 ? dark! : plain!;
}

/** The top of the low wall at a point: long stones, lit from above. */
function ledgeAt(along: number, across: number): string {
	if (across === 0) return "U";
	if (across === LEDGE.wide - 1) return "Y";
	return along % 24 === 0 ? "X" : "V";
}

/** Draws a whole terrace, from the far side of its low wall to the edge over the street. */
function drawTerrace({ color, columns, isGrand, rows }: Terrace): Sketch {
	let [width, height] = [columns * TILE, rows * TILE];
	let ramp = Array.from(ROOFS[color]).slice(1);
	let { face, inset, wide } = LEDGE;
	let top = isGrand ? MERLON.high : 1;
	let left = inset + 1;
	let right = width - inset - 2;
	let front = height - wide - 1;
	let sketch = new Sketch(height, width).each((x, y) => {
		if (x < inset || x >= width - inset || y < top - 1) return null;
		if (x < left || x > right || y === top - 1 || y === height - 1) return "0";
		if (y < top + wide) return ledgeAt(x, y - top);
		if (y >= front) return ledgeAt(x + 9, y - front);
		if (y === front - 1) return "0";
		if (x < left + wide) return x === left + wide - 1 ? "0" : ledgeAt(y + 5, x - left);
		if (x > right - wide) return x === right - wide + 1 ? "0" : ledgeAt(y + 5, right - x);
		if (y < top + wide + face) return y === top + wide + face - 1 ? "0" : "X";
		if (y < top + wide + face + 4) return ramp[3]!;
		return groundAt(ramp, x - left - wide, y - top - wide - face);
	});
	if (!isGrand) return sketch;
	for (let base of [top, front]) {
		for (let index = 0; ; index++) {
			let from = Math.round(left + index * MERLON.every);
			if (from + MERLON.wide > right + 2) break;
			let up = base - MERLON.high + 1;
			sketch
				.fill(from - 1, up - 1, MERLON.wide + 2, MERLON.high + 4, "0")
				.fill(from, up, MERLON.wide, 5, "V")
				.fill(from, up, MERLON.wide, 1, "U")
				.fill(from, up + 5, MERLON.wide, MERLON.high - 2, "X")
				.fill(from, up + 5, MERLON.wide, 1, "W");
		}
	}
	return sketch;
}

/** The terraces, each as wide as its building, in one set of colors. */
export const TERRACE_TILES: Tiles = join(
	...Object.entries(TERRACES).map(([id, terrace]) =>
		cut(`terrace-${id}`, drawn(drawTerrace(terrace), TOWN_PALETTE)),
	),
);
