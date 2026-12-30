/**
 * The trail of the prey can always be followed: in every room it goes from the door the character comes
 * in by to the one they have to take, over ground they can walk on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game as Engine } from "~/app/services/game/engine";

import { Game } from "~/app/services/game/engine";
import { doorAt, isSolid } from "~/app/services/game/floor";
import { goDown, readyProgress } from "~/app/test/game";

import { trailIn } from "./trail";

/** A hunt accepted from Neith, on its floor. */
function hunt(seed: number): Engine {
	let progress = { ...readyProgress(), god: "neith" as const, deepest: 4, visited: [4] };
	progress.growth.mission = { state: "taken", tries: 0, god: "neith", floor: 4 };
	let game = new Game(seed, progress);
	goDown(game);
	game.travelTo(4);
	return game;
}

describe.each([1, 2, 3, 5, 8, 13, 21, 34])("on seed %i", (seed) => {
	let { rooms, tracks } = hunt(seed);
	let den = rooms.findIndex(({ foes }) => foes.some(({ isMission }) => isMission));

	test("each room's prints end at the door that leads on, up to the prey", () => {
		let room = 0;
		for (let { leads } of tracks) {
			let last = trailIn(rooms, tracks, room).at(-1)!;
			let door = doorAt(rooms[room]!, leads);
			let { x, y } = {
				up: { x: 0, y: 16 },
				down: { x: 0, y: -10 },
				left: { x: 14, y: 4 },
				right: { x: -14, y: 4 },
			}[leads];
			expect(Math.hypot(last.x - door.x - x, last.y - door.y - y)).toBeLessThan(20);
			room = rooms[room]!.doors[leads]!;
		}
		expect(room).toBe(den);
		expect(trailIn(rooms, tracks, den).length).toBeGreaterThan(2);
	});

	test("every print is on ground to walk on, and rooms off the way have none", () => {
		let ways = new Set([den, ...tracks.map(({ room }) => room)]);
		for (let room of rooms) {
			let prints = trailIn(rooms, tracks, room.id);
			if (!ways.has(room.id)) expect(prints).toEqual([]);
			for (let { x, y } of prints) expect(isSolid(room, x, y), `${room.id}: ${x},${y}`).toBe(false);
		}
	});
});

test("without a hunt there is no trail", () => {
	expect(trailIn(hunt(1).rooms, [], 0)).toEqual([]);
});
