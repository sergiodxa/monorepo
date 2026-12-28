/**
 * Every floor is walkable: the seed decides its rooms and the day who waits in them, all of its rooms
 * connect both ways, and its stairs, its passage and its foes stand where the character can reach them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { Fixture, Room, Side, Vector } from "./types";

import {
	BESIDE,
	BESIDE_END,
	createFloor,
	hasCamp,
	isClear,
	isSolid,
	OPPOSITE,
	PASSAGE_IN,
	STEPS,
	TILE,
} from "./floor";
import { furnishFloor } from "./floors";
import { fits } from "./movement";
import { isCity } from "./world/strata";

const SEEDS = Array.from({ length: 40 }, (_, index) => index + 1);

const FLOORS = Array.from({ length: 12 }, (_, index) => index + 1);

/** Whether a figure's feet are free of walls and pillars. */
function isFree(room: Room, { x, y }: Vector): boolean {
	return [x - 5, x + 5].every((side) => [y - 6, y].every((end) => !isSolid(room, side, end)));
}

/** Every tile the character can walk to from a point, as `column,row`. */
function walkable(room: Room, from: Vector): Set<string> {
	let start = [Math.floor(from.x / TILE), Math.floor(from.y / TILE)].join();
	let reached = new Set([start]);
	for (let tile of reached) {
		let [column, row] = tile.split(",").map(Number) as [number, number];
		for (let step of Object.values(STEPS)) {
			let next = [column + step.x, row + step.y] as const;
			if (room.tiles[next[1]]?.[next[0]] === ".") reached.add(next.join());
		}
	}
	return reached;
}

/** The kinds of things a room holds. */
function kindsIn(room: Room): Fixture["kind"][] {
	return room.fixtures.map((fixture) => fixture.kind);
}

/** What stays the same on every trip: everything but the foes. */
function layoutOf(rooms: Room[]): Room[] {
	return rooms.map((room) => ({ ...room, foes: [] }));
}

describe("createFloor", () => {
	test("the seed fixes the rooms and the day changes who waits in them", () => {
		let first = createFloor(7, { floor: 4, day: 1 });
		let later = createFloor(7, { floor: 4, day: 2 });

		expect(createFloor(7, { floor: 4, day: 1 })).toEqual(first);
		expect(layoutOf(later)).toEqual(layoutOf(first));
		expect(later.map((room) => room.foes)).not.toEqual(first.map((room) => room.foes));
		expect(layoutOf(createFloor(8, { floor: 4 }))).not.toEqual(layoutOf(first));
		expect(layoutOf(createFloor(7, { floor: 5 }))).not.toEqual(layoutOf(first));
	});

	test("deeper floors have more rooms, up to twelve", () => {
		let counts = FLOORS.map((floor) => createFloor(3, { floor }).length);

		expect(counts).toEqual([7, 8, 9, 10, 11, 12, 12, 12, 12, 12, 12, 12]);
	});

	test.each(FLOORS)("floor %i connects every room both ways", (floor) => {
		for (let seed of SEEDS) {
			let rooms = createFloor(seed, { floor });
			let reached = new Set([0]);
			for (let id of reached) {
				for (let [side, next] of Object.entries(rooms[id]!.doors) as [Side, number][]) {
					expect(rooms[next]!.doors[OPPOSITE[side]]).toBe(id);
					reached.add(next);
				}
			}

			expect(reached.size).toBe(rooms.length);
		}
	});

	test.each(FLOORS)("floor %i has one way up, one way down, and its passage by it", (floor) => {
		for (let seed of SEEDS) {
			let rooms = createFloor(seed, { floor });
			let furthest = Math.max(...rooms.map((room) => room.depth));
			let end = rooms.find((room) => kindsIn(room).includes("stairs-down"))!;

			expect(kindsIn(rooms[0]!)).toEqual(
				hasCamp(floor) ? ["stairs-up", "campfire"] : ["stairs-up"],
			);
			expect(end.depth).toBe(furthest);
			expect(kindsIn(end)).toEqual(["stairs-down", "passage"]);
			expect(rooms.flatMap(kindsIn)).toHaveLength(hasCamp(floor) ? 4 : 3);
		}
	});

	test.each(FLOORS)("floor %i keeps a free way between its doors, stairs and passage", (floor) => {
		for (let seed of SEEDS) {
			for (let room of createFloor(seed, { floor })) {
				let ways = walkable(room, { x: 160, y: 120 });
				let doors = { up: "9,0", down: "9,11", left: "0,6", right: "19,6" };
				for (let side of Object.keys(room.doors) as Side[]) expect(ways).toContain(doors[side]);
				for (let { kind, x, y } of room.fixtures) {
					if (kind === "campfire") continue;
					expect(ways).toContain([Math.floor(x / TILE), Math.floor(y / TILE)].join());
				}
				if (room.fixtures.length === 0) continue;
				for (let spot of Object.values(BESIDE)) expect(isFree(room, spot)).toBe(true);
			}
		}
	});

	test.each([...FLOORS, 15, 20, 33, 50, 65, 80, 97])(
		"floor %i has its passage in the far wall, with a clear way to both ends",
		(floor) => {
			for (let seed of SEEDS) {
				let rooms = furnishFloor(seed, { ...readyProgress(), passages: [floor] }, floor);
				let holes = rooms.flatMap((room) =>
					room.fixtures.filter(({ kind }) => kind === "passage").map((hole) => ({ hole, room })),
				);
				expect(holes).toHaveLength(isCity(floor) ? 0 : 2);
				for (let { hole, room } of holes) {
					let side = room.id === 0 ? PASSAGE_IN.landing : BESIDE_END.left;
					if (room.id === 0) expect(hole).toMatchObject(PASSAGE_IN.spot);
					expect(isSolid(room, hole.x, hole.y - TILE)).toBe(true);
					expect(fits(room, hole)).toBe(true);
					expect(isClear(room, side, hole)).toBe(true);
				}
			}
		},
	);

	test.each(FLOORS)("floor %i stands its foes on free ground, away from arrivals", (floor) => {
		for (let seed of SEEDS) {
			for (let day of [1, 2, 3]) {
				let rooms = createFloor(seed, { floor, day });
				expect(rooms[0]!.foes).toEqual([]);
				for (let room of rooms.slice(1)) {
					expect(room.foes.length).toBeGreaterThan(0);
					let arrivals = kindsIn(room).includes("stairs-down") ? Object.values(BESIDE) : [];
					for (let foe of room.foes) {
						expect(isFree(room, foe)).toBe(true);
						for (let spot of arrivals) {
							expect(Math.hypot(foe.x - spot.x, foe.y - spot.y)).toBeGreaterThan(30);
						}
					}
				}
			}
		}
	});

	test("bats arrive on floor 2 and guards on floor 3", () => {
		let met = (floor: number) =>
			new Set(
				SEEDS.flatMap((seed) =>
					createFloor(seed, { floor }).flatMap((room) => room.foes.map((foe) => foe.species)),
				),
			);

		expect([...met(1)].sort()).toEqual(["archer", "skeleton"]);
		expect(met(2)).toContain("bat");
		expect(met(2)).not.toContain("guard");
		expect(met(3)).toContain("guard");
	});
});
