/**
 * The floodgate of the temple: which tiles its water takes, and which of them are under it at each moment. The
 * clock of the room opens it, so whoever watches it learns when the next one comes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The floodgate: the seconds between one flood and the next, how long it warns before each, how fast the water runs
 * in tiles each second, how long it stays whole, and what the first gush does to whoever stands before the gate.
 */
export const FLOOD = {
	every: 16,
	first: 4.5,
	warning: 2,
	runs: 7,
	stays: 6,
	power: 0.8,
	push: 30,
	chance: 0.8,
} as const;

/** The size of a basin in tiles: how far it goes to each side of its gate and down, and the least it can be. */
const BASIN = { aside: 3, deep: 6, least: 16 } as const;

/** A tile of the basin, and how many tiles away from the gate the water has to run to reach it. */
export interface BasinTile {
	column: number;
	row: number;
	far: number;
}

/** The floodgate of a room and the floor its water covers. */
export interface Basin {
	/** The column of the left half of the gate, and the first row of floor under it. */
	gate: { column: number; row: number };
	/** Its tiles, from the nearest to the gate to the farthest. */
	tiles: ReadonlyArray<BasinTile>;
}

/** What the water is doing: gone, about to come, coming in, whole or draining. */
export type FloodState =
	| { kind: "dry" }
	/** How much of the warning is over, from 0 to 1. */
	| { kind: "coming"; share: number }
	/** How far from the gate it reaches, in tiles, and which flood it is. */
	| { kind: "filling" | "full" | "draining"; reach: number; pass: number };

/** The tiles a gate can flood: every free one joined to it, inside of the basin's size. */
function basinOf({ free, ground }: Laying, gate: Basin["gate"]): BasinTile[] {
	let isOpen = (column: number, row: number) =>
		free[row]?.[column] === "." &&
		ground[row]?.[column] === "." &&
		column >= gate.column - BASIN.aside &&
		column <= gate.column + 1 + BASIN.aside &&
		row < gate.row + BASIN.deep;
	let known = new Set<string>();
	let tiles: BasinTile[] = [];
	let add = (column: number, row: number, far: number): void => {
		let name = `${column},${row}`;
		if (known.has(name) || !isOpen(column, row)) return;
		known.add(name);
		tiles.push({ column, row, far });
	};
	add(gate.column, gate.row, 0);
	add(gate.column + 1, gate.row, 0);
	for (let { column, far, row } of tiles) {
		add(column, row + 1, far + 1);
		add(column - 1, row, far + 1);
		add(column + 1, row, far + 1);
		add(column, row - 1, far + 1);
	}
	return tiles;
}

/** Puts a floodgate in the far wall of a room where there is dry floor enough under it for its water. */
export function layBasin(room: Laying, random: SeededRandom): Basin | null {
	if (!random.bool(FLOOD.chance)) return null;
	let { free, tiles } = room;
	let row = tiles.findIndex(
		(line) => line.includes(".") && line.lastIndexOf(".") > line.indexOf(".") + 2,
	);
	if (row < 2) return null;
	let basins = Array.from(tiles[0]!).flatMap((_, column): Basin[] => {
		let isUnderWall = [column, column + 1].every(
			(one) =>
				free[row]?.[one] === "." && tiles[row - 1]?.[one] === "#" && tiles[row - 2]?.[one] === "#",
		);
		if (!isUnderWall) return [];
		let gate = { column, row };
		let basin = basinOf(room, gate);
		return basin.length < BASIN.least ? [] : [{ gate, tiles: basin }];
	});
	return basins.length === 0 ? null : random.pick(basins);
}

/** What the water of a basin is doing some seconds after the character came into the room. */
export function floodAt({ tiles }: Basin, time: number): FloodState {
	let pass = Math.floor((time - FLOOD.first + FLOOD.warning) / FLOOD.every);
	if (pass < 0) return { kind: "dry" };
	let since = time - FLOOD.first - pass * FLOOD.every;
	if (since < 0) return { kind: "coming", share: 1 + since / FLOOD.warning };
	let whole = tiles.at(-1)!.far + 1;
	let takes = whole / FLOOD.runs;
	if (since < takes) return { kind: "filling", reach: since * FLOOD.runs, pass };
	if (since < takes + FLOOD.stays) return { kind: "full", reach: whole, pass };
	let left = whole - (since - takes - FLOOD.stays) * FLOOD.runs;
	return left > 0 ? { kind: "draining", reach: left, pass } : { kind: "dry" };
}

/** How many tiles of a basin are under water, counted from the gate. */
export function wetTiles({ tiles }: Basin, state: FloodState): number {
	if (!("reach" in state)) return 0;
	return tiles.filter(({ far }) => far < state.reach).length;
}

/** The point of the floor in the middle of the gate, at its foot. */
export function mouthOf({ gate }: Basin): Vector {
	return { x: (gate.column + 1) * TILE, y: gate.row * TILE };
}
