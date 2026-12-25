/**
 * A free place on the floor of a quiet room, clear of its doors, of whatever is used there and of what
 * hurts, and joined to the doors by ground anybody can walk on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Room, Vector } from "../types";

import { GUILDMATES_AT } from "../balance";
import { standingOn } from "../movement";
import { SAFE_GROUND } from "../world/groups";

/** Whether feet stand well on a tile: open floor, dry and with nothing sharp. */
function isFree({ tiles, world }: Room, column: number, row: number): boolean {
	return tiles[row]?.[column] === "." && SAFE_GROUND.includes(world?.ground[row]?.[column] ?? ".");
}

/** The tiles around the feet that are free, as steps across and down. */
type Clearing = readonly (readonly [across: number, down: number])[];

/** Room for somebody lying down and their lamp, with nothing in front of either. */
const ROOMY: Clearing = [-1, 0, 1].flatMap((down) =>
	[-2, -1, 0, 1, 2].map((across) => [across, down] as const),
);

/** The least somebody lying down needs, for rooms full of pillars. */
const NARROW: Clearing = [
	[-1, 0],
	[1, 0],
];

/** The tiles that can be walked to from the middle of the rooms' doors, by free ground alone. */
function reachable(room: Room): Set<string> {
	let columns = room.tiles[0]!.length;
	let rows = room.tiles.length;
	let edge = {
		up: [columns / 2, 3],
		down: [columns / 2, rows - 2],
		left: [1, Math.floor(rows / 2)],
		right: [columns - 2, Math.floor(rows / 2)],
	} as const;
	let [side] = Object.keys(room.doors) as (keyof typeof edge)[];
	let seen = new Set<string>();
	let open: [number, number][] = side === undefined ? [] : [[...edge[side]]];
	while (open.length > 0) {
		let [column, row] = open.pop()!;
		let key = `${column}/${row}`;
		if (seen.has(key) || !isFree(room, column, row)) continue;
		seen.add(key);
		open.push([column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]);
	}
	return seen;
}

/** Such a place, with room all around where the room has one, or null in a room without any. */
export function findQuietSpot(room: Room, random: SeededRandom): Vector | null {
	let taken = [...room.fixtures, ...(room.world?.fixtures ?? [])];
	let columns = room.tiles[0]!.length;
	let rows = room.tiles.length;
	let tiles = random
		.shuffle([...reachable(room)].sort())
		.map((key) => key.split("/").map(Number) as [number, number])
		.filter(([column, row]) => {
			let isInside = column >= 3 && column < columns - 3 && row >= 5 && row < rows - 2;
			let isAside = Math.abs(column - (columns - 1) / 2) >= 2 && Math.abs(row - rows / 2) >= 1;
			let spot = standingOn(column, row);
			let isClear = taken.every(
				(one) => Math.hypot(one.x - spot.x, one.y - spot.y) > GUILDMATES_AT.clear,
			);
			return isInside && isAside && isClear;
		});
	let fits = (clearing: Clearing) =>
		tiles.find(([column, row]) =>
			clearing.every(([across, down]) => isFree(room, column + across, row + down)),
		);
	let found = fits(ROOMY) ?? fits(NARROW);
	return found === undefined ? null : standingOn(...found);
}
