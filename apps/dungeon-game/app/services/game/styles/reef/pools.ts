/**
 * The poisoned pools of the nest: where each one lies, always in patches small enough to walk around, and how to
 * tell whether somebody stands in one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The pools: the chance a room has them, how many, the least and the most tiles of each, and the seconds of poison
 * they leave on whoever steps in one. A foe keeps less of it, since poison takes its life.
 */
export const POOLS = {
	chance: 0.85,
	few: 2,
	many: 3,
	least: 4,
	most: 9,
	poison: 2.5,
	foes: 1.2,
} as const;

/** The size a pool is never past, in tiles, and the dry ones around it. */
const SPREAD = { wide: 4, tall: 3, apart: 2 } as const;

/** One poisoned tile. */
export interface PoolTile {
	column: number;
	row: number;
}

/** The poisoned floor of a room, by tile. */
export interface Pools {
	tiles: ReadonlyArray<PoolTile>;
}

/** Grows one pool from a tile over the free floor around it. */
function growPool(
	seed: PoolTile,
	size: number,
	isOpen: (tile: PoolTile) => boolean,
	random: SeededRandom,
): PoolTile[] {
	let pool = [seed];
	while (pool.length < size) {
		let columns = pool.map(({ column }) => column);
		let rows = pool.map(({ row }) => row);
		let fits = ({ column, row }: PoolTile) =>
			Math.max(...columns, column) - Math.min(...columns, column) < SPREAD.wide &&
			Math.max(...rows, row) - Math.min(...rows, row) < SPREAD.tall;
		let next = pool
			.flatMap(({ column, row }) => [
				{ column: column + 1, row },
				{ column: column - 1, row },
				{ column, row: row + 1 },
				{ column, row: row - 1 },
			])
			.filter(
				(tile) =>
					isOpen(tile) &&
					fits(tile) &&
					!pool.some(({ column, row }) => column === tile.column && row === tile.row),
			);
		if (next.length === 0) break;
		pool.push(random.pick(next));
	}
	return pool;
}

/** Leaves some poisoned pools on the free floor of a room, each with dry floor around it. */
export function layPools({ free, ground }: Laying, random: SeededRandom): Pools | null {
	if (!random.bool(POOLS.chance)) return null;
	let tiles: PoolTile[] = [];
	let isOpen = ({ column, row }: PoolTile) =>
		free[row]?.[column] === "." &&
		ground[row]?.[column] === "." &&
		tiles.every(
			(other) =>
				Math.max(Math.abs(other.column - column), Math.abs(other.row - row)) > SPREAD.apart,
		);
	let count = random.int(POOLS.few, POOLS.many);
	for (let index = 0; index < count; index++) {
		let open = free
			.flatMap((line, row) => Array.from(line, (_, column) => ({ column, row })))
			.filter(isOpen);
		if (open.length === 0) break;
		let pool = growPool(random.pick(open), random.int(POOLS.least, POOLS.most), isOpen, random);
		if (pool.length >= POOLS.least) tiles.push(...pool);
	}
	return tiles.length === 0 ? null : { tiles };
}

/** Whether a point of the floor is in one of the pools. */
export function isPoisoned({ tiles }: Pools, { x, y }: Vector): boolean {
	let [column, row] = [Math.floor(x / TILE), Math.floor(y / TILE)];
	return tiles.some((tile) => tile.column === column && tile.row === row);
}
