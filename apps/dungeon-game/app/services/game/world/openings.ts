/**
 * Where a door can still open in a room of a finished floor: what is added to a floor, as a hall or a sanctuary, hangs
 * from one of these, so the door never leads into rock, out over spikes or onto something the room already has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Side, Vector } from "../types";

import type { MaybeWorld } from "./geometry";
import type { RoomWorld } from "./types";

import { carveDoor, ROOM, spanOf, STEPS, TILE } from "./geometry";
import { isSound } from "./shapes";

/** The tiles in front of each door that have to be free for one to open there, by column and row. */
const STEPS_IN: Readonly<Record<Side, ReadonlyArray<readonly [number, number]>>> = {
	up: [
		[9, 3],
		[10, 3],
	],
	right: [
		[18, 6],
		[18, 7],
	],
	down: [
		[9, 10],
		[10, 10],
	],
	left: [
		[1, 6],
		[1, 7],
	],
};

/** How far anything used in a room stays from a door that opens there, in pixels. */
const CLEAR = 40;

/** The place of the grid of its floor past one side of a room of one screen. */
export function placeBeside({ at }: Pick<Room, "at">, side: Side): Vector {
	return { x: at.x + STEPS[side].x, y: at.y + STEPS[side].y };
}

/** Whether a room of the floor already stands on a place of its grid. */
export function isTaken(rooms: ReadonlyArray<Room>, { x, y }: Vector): boolean {
	return rooms.some((room) => {
		let { across, down } = spanOf(room);
		let { at } = room;
		return x >= at.x && x < at.x + across && y >= at.y && y < at.y + down;
	});
}

/**
 * Where the things of the detail of a room are, or null for one laid all along the floor, as rails are, which leaves no
 * wall that is surely free.
 */
function thingsOf({ detail }: RoomWorld): Vector[] | null {
	let things: unknown[] = Object.values(detail?.laid ?? {}).flat();
	let isSpot = (one: unknown): one is Vector =>
		typeof one === "object" && one !== null && "x" in one && "y" in one;
	return things.every(isSpot) ? things : null;
}

/** Whether opening a door takes more rock than its own wall, as in a room whose outline stays away from it. */
function isCut(carved: ReadonlyArray<string>, tiles: ReadonlyArray<string>): boolean {
	return carved.some((line, row) =>
		Array.from(line).some((sign, column) => {
			let isInside = row > 2 && row < ROOM.rows - 1 && column > 0 && column < ROOM.columns - 1;
			return isInside && sign !== tiles[row]![column];
		}),
	);
}

/** Whether a door can open in a wall of a room of one screen, with floor in front of it and nothing in its way. */
export function canOpen(room: MaybeWorld, side: Side): boolean {
	let { doors, fixtures, tiles, world } = room;
	if (world === undefined || doors[side] !== undefined) return false;
	let { across, down } = spanOf(room);
	if (across * down > 1) return false;
	let carved = carveDoor(tiles, side);
	if (isCut(carved, tiles) && !isSound(carved)) return false;
	let isFree = STEPS_IN[side].every(
		([column, row]) => carved[row]![column] === "." && !"^wl".includes(world.ground[row]![column]!),
	);
	let things = thingsOf(world);
	if (!isFree || things === null) return false;
	let [first, last] = [STEPS_IN[side][0]!, STEPS_IN[side][1]!];
	let step = { x: ((first[0] + last[0] + 1) * TILE) / 2, y: ((first[1] + last[1] + 1) * TILE) / 2 };
	let used = [...fixtures, ...world.fixtures, ...world.slits, ...things];
	return used.every(({ x, y }) => Math.hypot(x - step.x, y - step.y) > CLEAR);
}
