/**
 * The puffballs of the marsh: where the groups of them grow in a room, and what each one lets out when it bursts.
 * They stand close enough for one to set off the next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/**
 * The puffballs: the share of rooms with some, the seconds between the touch and the burst for one that is hit and
 * for one stepped on, how close a foot has to be, how far its spores reach, how hard they hit, the share of it a foe
 * takes, and the seconds of poison they leave.
 */
export const PUFFS = {
	chance: 0.85,
	hit: 0.35,
	step: 0.6,
	foot: 9,
	radius: 30,
	power: 0.8,
	foes: 1,
	poison: 3,
} as const;

/** How many groups grow in a room, how many puffballs each has, and the tiles between two groups. */
const GROUPS = { fewest: 2, most: 3, apart: 4 } as const;

/** Where the others of a group grow, in tiles from the first. */
const BESIDE = [
	[2, 0],
	[-1, 1],
	[0, 2],
	[1, -1],
	[-2, 0],
	[1, 1],
] as const;

/** The puffballs of a room, by the place each one grows on. Their numbers are what the room keeps of the burst ones. */
export interface Puffs {
	things: ReadonlyArray<Vector>;
}

/** The middle of a tile, a little low, where something that grows on it stands. */
function middleOf(column: number, row: number): Vector {
	return { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE + 2 };
}

/** Grows some groups of puffballs over the free floor of a room, away from whatever would hide them. */
export function growPuffs({ free, ground, tiles }: Laying, random: SeededRandom): Puffs | null {
	if (!random.bool(PUFFS.chance)) return null;
	let isFree = (column: number, row: number) =>
		free[row]?.[column] === "." &&
		ground[row]?.[column] === "." &&
		tiles[row + 1]?.[column] !== "o";
	let places = free.flatMap((line, row) =>
		Array.from(line).flatMap((_tile, column) => (isFree(column, row) ? [{ column, row }] : [])),
	);
	let groups: { column: number; row: number }[] = [];
	let count = random.int(GROUPS.fewest, GROUPS.most);
	for (let tile of random.shuffle(places)) {
		if (groups.length >= count) break;
		let isApart = groups.every(
			({ column, row }) => Math.hypot(column - tile.column, row - tile.row) >= GROUPS.apart,
		);
		if (isApart) groups.push(tile);
	}
	let things = groups.flatMap(({ column, row }) => {
		let beside = random
			.shuffle(BESIDE)
			.filter(([x, y]) => isFree(column + x, row + y))
			.slice(0, random.int(1, 2));
		return [middleOf(column, row), ...beside.map(([x, y]) => middleOf(column + x, row + y))];
	});
	things = things.filter(({ x, y }, index) => {
		return things.findIndex((one) => one.x === x && one.y === y) === index;
	});
	return things.length === 0 ? null : { things };
}
