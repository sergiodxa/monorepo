/**
 * The ranch of the town, by its tiles: a field with grass between the mountain and a fence, where the workshop
 * was. It is one open ground without pens, wide enough for all the animals to ride, and its gate is always open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Prop, Vector } from "./types";

import { TILE } from "./floor";

/** The ground inside of the fence, in tiles. */
export const FIELD = { column: 49, row: 3, columns: 9, rows: 8 } as const;

/** The way in, in the fence at the foot of the field, between the two posts of its gate. */
export const GATE = { column: 49, columns: 3, row: FIELD.row + FIELD.rows } as const;

/** The first row with a fence on the sides of the field; over it there is rock. */
const FENCED_FROM = 8;

/** What stands in the field, against its far side, so the middle is free. */
export const RANCH_PROPS: ReadonlyArray<Prop> = [
	{ kind: "hay", column: 49, row: 3 },
	{ kind: "hay", column: 50, row: 3 },
	{ kind: "trough", column: 55, row: 3 },
	{ kind: "hay", column: 57, row: 10 },
];

/** Where flowers grow in the field. */
const FLOWERS: ReadonlySet<string> = new Set(["52,4", "56,6", "50,7", "54,9", "53,6"]);

/** The tree by the fence that makes room for it. */
const FELLED = "57,13";

/** What the ranch puts at a place of the town, over the ground that was there. */
function groundOf(column: number, row: number, before: string): string {
	let { columns, column: left, row: top } = FIELD;
	let right = left + columns;
	if (`${column},${row}` === FELLED) return ",";
	if (row < top || row > GATE.row || column < left - 1 || column > right) return before;
	let isWay = column >= GATE.column && column < GATE.column + GATE.columns;
	if (row === GATE.row) return isWay ? ":" : "=";
	if (column === left - 1 || column === right) return row < FENCED_FROM ? "^" : "=";
	if (row === GATE.row - 1 && isWay) return ":";
	return FLOWERS.has(`${column},${row}`) ? "f" : ",";
}

/** The ground of the town with the ranch open. */
export function withRanch(ground: ReadonlyArray<string>): string[] {
	return ground.map((line, row) =>
		Array.from(line, (before, column) => groundOf(column, row, before)).join(""),
	);
}

/** Whether a point of the town is in the field or in its gate. */
export function isInField({ x, y }: Vector): boolean {
	let [column, row] = [x / TILE, y / TILE];
	let { columns, column: left, row: top } = FIELD;
	return column >= left - 1 && column <= left + columns + 1 && row >= top && row <= GATE.row + 1;
}
