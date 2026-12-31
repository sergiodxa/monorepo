/**
 * The Mimic as it waits: the same chest any room can hold, on the same shadow, with one tooth under its lid for
 * whoever looks at it twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "../../item";
import type { Grid } from "../../sprite";
import type { StyleEffects } from "../look";

import { CHESTS } from "../../loot";
import { asRows } from "../../rows";

/** The tooth, whose root is under the edge of the lid. */
const TOOTH: Grid = ["owwwo", "owwIo", ".owo.", "..o.."];

/** Where the tooth is on the chest, and the first line its shadow is seen on. */
const PLACE = { column: 9, line: 22 } as const;

/** The columns left free on both sides of the chest, and the lines under it, where its shadow shows. */
const AROUND = { sides: 2, under: 6 } as const;

/** Whether the shadow of a chest is at a pixel, counted from the middle of its foot. */
function isShaded(column: number, line: number): boolean {
	let across = Math.abs(column + 0.5);
	if (line >= -4 && line < 2) return across < 17;
	return line >= -6 && line < 4 && across < 13;
}

/** The chest with its tooth, over its shadow. */
function drawHidden(): Drawing {
	let { grid, palette } = asRows(CHESTS.closed);
	let [tall, wide] = [grid.length, grid[0]!.length];
	let rows = Array.from({ length: tall + AROUND.under }, (_line, line) =>
		Array.from({ length: wide + AROUND.sides * 2 }, (_column, place) => {
			let column = place - AROUND.sides;
			let tooth = TOOTH[line - PLACE.line]?.[column - PLACE.column] ?? ".";
			if (tooth !== ".") return tooth;
			let key = grid[line]?.[column] ?? ".";
			if (key !== ".") return key;
			return isShaded(column - wide / 2, line - tall) ? "_" : ".";
		}).join(""),
	);
	return {
		detail: 2,
		grid: rows,
		palette: { ...palette, w: "#fffaf0", I: "#d8ccb8", _: "#12101c88" },
	};
}

/** The effects of the Mimic. */
export const MIMIC_EFFECTS: StyleEffects = {
	/** By the middle of the foot of the chest, as every chest stands. */
	"wild/mimic-hidden": {
		width: 20,
		height: 22,
		anchor: [10, 19],
		frames: 1,
		rate: 1,
		loops: true,
		draw: drawHidden,
	},
};
