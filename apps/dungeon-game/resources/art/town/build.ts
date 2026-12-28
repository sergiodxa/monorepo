/**
 * Puts buildings together from the tiles of the town for any size: walls, roofs, gables, doors and
 * chimneys. The town, the homes of every stage and the cities below are all built with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building, Vector } from "~/app/services/game/types";

import { TILE } from "~/app/services/game/floor";

import type { Placement } from "../layout";

import type { GableLine, WallKind } from "./buildings";
import type { RoofColor } from "./palette";

/** Something that stands in the town, which covers whoever is behind its foot. */
export interface Stand {
	/** The place on the map a figure has to be over to pass behind it. */
	foot: number;
	tiles: Placement[];
	/** The box of the map its tiles are in, to skip the ones out of sight. */
	from: Vector;
	to: Vector;
}

/** Collects the tiles of one thing that stands, by columns and rows of the map. */
export class Stack {
	#tiles: Placement[] = [];

	/** Starts something whose foot is at the bottom of a row. */
	constructor(readonly row: number) {}

	/** Puts a tile in a place, which may be between two columns or two rows. */
	put(tile: string, column: number, row: number): this {
		this.#tiles.push({ tile, x: column * TILE, y: row * TILE });
		return this;
	}

	/** Puts a piece of several tiles by its upper left one. */
	piece(name: string, column: number, row: number, columns: number, rows: number): this {
		for (let y = 0; y < rows; y++) {
			for (let x = 0; x < columns; x++) this.put(`${name}-${x}-${y}`, column + x, row + y);
		}
		return this;
	}

	/** Everything that was put, with its box. */
	stand(): Stand {
		let [xs, ys] = [this.#tiles.map(({ x }) => x), this.#tiles.map(({ y }) => y)];
		return {
			foot: (this.row + 1) * TILE - 2,
			tiles: this.#tiles,
			from: { x: Math.min(...xs), y: Math.min(...ys) },
			to: { x: Math.max(...xs) + TILE, y: Math.max(...ys) + TILE },
		};
	}
}

/** How each building looks: what it is made of, its color, and the way its roof faces. */
export interface Style {
	wall: WallKind;
	/** What its upper floors are made of, when it is another thing. */
	upper?: WallKind;
	roof: RoofColor;
	/** Whether the street sees the end of the roof, as a triangle, or one of its slopes. */
	front: "gable" | "slope";
	/** How many tiles high its front wall is. */
	height: number;
}

/** Which end of a row of tiles a place is, or its middle. */
function endOf(index: number, count: number): "w" | "m" | "e" {
	if (index === 0) return "w";
	return index === count - 1 ? "e" : "m";
}

/** A stretch of front wall: its left column, the row of its foot and its size. */
export interface Front {
	column: number;
	foot: number;
	columns: number;
	height: number;
}

/** Puts a front wall together. Under a gable nothing shades its top. */
export function layWall(
	stack: Stack,
	front: Front,
	style: Pick<Style, "upper" | "wall">,
	isShaded: boolean,
): void {
	for (let level = 0; level < front.height; level++) {
		let kind = level === 0 ? style.wall : (style.upper ?? style.wall);
		let place = level === front.height - 1 && isShaded ? "top" : "middle";
		for (let x = 0; x < front.columns; x++) {
			let name = `wall-${kind}-${level === 0 ? "base" : place}-${endOf(x, front.columns)}`;
			stack.put(name, front.column + x, front.foot - level);
		}
	}
}

/** Puts together a roof that slopes toward the street, from the row of its eaves up. */
export function laySlope(stack: Stack, front: Front, color: RoofColor, rows: number): void {
	for (let y = 0; y < rows; y++) {
		let level = y === 0 ? "eaves" : "field";
		if (y === rows - 1) level = "ridge";
		for (let x = 0; x < front.columns; x++) {
			let tile = `roof-${color}-${level}-${endOf(x, front.columns)}`;
			stack.put(tile, front.column + x, front.foot - front.height - y);
		}
	}
}

/**
 * Puts together the end of a roof as a triangle over a wall, with the roof going back behind it. Any
 * number of columns works: an odd one has its peak in the middle of a tile.
 */
export function layGable(stack: Stack, front: Front, style: Style, depth: number): void {
	let { column, columns, foot, height } = front;
	let kind = style.upper ?? style.wall;
	for (let x = 0; x < columns; x++) {
		let level = Math.min(x, columns - 1 - x);
		let line: GableLine = x < columns / 2 ? "rise" : "fall";
		if (columns % 2 === 1 && x === columns >> 1) line = "peak";
		let base = foot - height;
		let top = base - level;
		for (let y = base; y > top; y--) {
			let framed = y === base ? "gable-wall-low" : "gable-wall-high";
			stack.put(kind === "timber" ? framed : `wall-${kind}-fill`, column + x, y);
		}
		if (kind === "timber" && columns > 4) {
			if (x === 1) stack.put("brace-w", column + x, base);
			if (x === columns - 2) stack.put("brace-e", column + x, base);
		}
		let isLow = kind === "timber" && level === 0;
		let end = isLow ? `gable-low-${style.roof}-${line}` : `gable-${style.roof}-${kind}-${line}`;
		stack.put(end, column + x, top);
		stack.put(`lip-${style.roof}-${line}`, column + x, top + 1);
		let sides = { rise: "left", fall: "right", peak: "both" } as const;
		for (let y = 1; y < depth; y++) {
			stack.put(`roof-${style.roof}-${sides[line]}`, column + x, top - y);
		}
		stack.put(`back-${style.roof}-${line}`, column + x, top - depth);
		if (level > 0) continue;
		let side = x === 0 ? "w" : "e";
		for (let y = 0; y < depth; y++) stack.put(`roof-end-${side}`, column + x, top - y);
		stack.put(`roof-end-low-${side}`, column + x, top + 1);
	}
}

/** Puts a plain door, or its frame of stone. */
export function layDoor(
	stack: Stack,
	{ door }: Pick<Building, "door">,
	foot: number,
	wall: WallKind,
): void {
	let kind = wall === "timber" ? "timber" : "stone";
	stack.piece(`door-${kind}`, door, foot - 1, 1, 2);
}

/** Puts a chimney on a roof and says where its smoke comes out. */
export function layChimney(stack: Stack, column: number, row: number): Vector {
	stack.piece("chimney", column, row, 1, 2);
	return { x: (column + 0.5) * TILE, y: row * TILE + 4 };
}
