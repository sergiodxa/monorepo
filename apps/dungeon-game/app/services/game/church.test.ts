/**
 * Checks the inside of the church: an altar for each god, never two within reach at once, and all of
 * them reached on foot from the door along a clear aisle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createChurch, HOME_DOOR, isSolid, ROOM, TILE } from "./floor";
import { GODS } from "./types";

/** How far the character reaches a fixture from, in pixels. */
const REACH = 28;

/** The middle of every open tile that can be walked to from the door, one side at a time. */
function walkable(room: ReturnType<typeof createChurch>): { x: number; y: number }[] {
	let found = [{ x: HOME_DOOR.x + 8, y: HOME_DOOR.y - 8 }];
	for (let { x, y } of found) {
		for (let [across, down] of [
			[TILE, 0],
			[-TILE, 0],
			[0, TILE],
			[0, -TILE],
		] as const) {
			let next = { x: x + across, y: y + down };
			if (isSolid(room, next.x, next.y)) continue;
			if (!found.some((spot) => spot.x === next.x && spot.y === next.y)) found.push(next);
		}
	}
	return found;
}

test("the church is one screen with an altar for each god and its door", () => {
	let { fixtures, tiles } = createChurch();

	expect(tiles.map((row) => row.length)).toEqual(Array(ROOM.rows).fill(ROOM.columns));
	expect(fixtures.flatMap(({ god }) => god ?? [])).toEqual([...GODS]);
	expect(fixtures).toContainEqual({ kind: "door", building: "church", ...HOME_DOOR });
});

test("only one altar is ever within reach", () => {
	let altars = createChurch().fixtures.filter(({ kind }) => kind === "altar");

	for (let one of altars) {
		for (let other of altars) {
			if (one === other) continue;
			expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(REACH * 2);
		}
	}
});

test("every altar is reached on foot from the door", () => {
	let room = createChurch();
	let spots = walkable(room);

	for (let { god, kind, x, y } of room.fixtures) {
		if (kind !== "altar") continue;
		let near = spots.some((spot) => Math.hypot(spot.x - x, spot.y - y) < REACH);
		expect(near, god).toBe(true);
	}
});

test("nothing stands on the aisle between the door and the altar in the middle", () => {
	let room = createChurch();

	for (let y = HOME_DOOR.y - 2; y > 5 * TILE; y -= 4) {
		for (let x of [HOME_DOOR.x - TILE, HOME_DOOR.x, HOME_DOOR.x + TILE - 1]) {
			expect(isSolid(room, x, y), `${x},${y}`).toBe(false);
		}
	}
});
