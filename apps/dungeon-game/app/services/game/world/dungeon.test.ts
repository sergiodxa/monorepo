/**
 * Every floor from 1 to 100 can be crossed, whatever the seed: its rooms connect, the way down is
 * reached on foot without stepping on a spike, and everything in it stands where it can be used. The
 * seed fixes it all but who waits there, and the floors charted as caves keep their old rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createHash } from "node:crypto";

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Side, Vector } from "../types";

import { TRAITS } from "../balance";

import type { MaybeWorld } from "./geometry";
import type { Cast, RoomKind, WorldProgress, WorldRoom } from "./types";

import { BOSS } from "./balance";
import { conditionsAt } from "./conditions";
import { arrivalOn, bossRuleOf, connect, createFloor, endOf, roomsOn } from "./dungeon";
import {
	BESIDE,
	CHEST_TILE,
	doorAt,
	isInSight,
	isShut,
	isSolid,
	isWall,
	OPPOSITE,
	sizeOf,
	TILE,
} from "./geometry";
import { newWorld, noteBoss, settleWorld, oldWorld } from "./memory";
import { isPlain } from "./outlines";
import {
	CITY_ARRIVALS,
	CITY_LAMPS,
	CITY_STATUE,
	createCity,
	furnishSafeZone,
	layOutSafeZone,
	safeZoneOn,
} from "./places";
import { beatGuardian } from "./story";
import { hasBoss, hasCamp, hasSafeZone, isCity } from "./strata";
import { STRATA } from "./types";

const SEEDS = Array.from({ length: 25 }, (_, index) => index * 977 + 1);

const FLOORS = Array.from({ length: 100 }, (_, index) => index + 1);

/** The memory of a new playthrough. */
function fresh(seed: number): WorldProgress {
	return newWorld({ seed, run: `run-${seed}` });
}

/** The same, once the door of the Abyss is open. */
function opened(seed: number): WorldProgress {
	return beatGuardian(fresh(seed), 9).world;
}

/** The memory of a playthrough saved before the strata, this deep. */
function charted(deepest: number): WorldProgress {
	return settleWorld(oldWorld(), deepest);
}

/** A floor with its world. */
function build(seed: number, floor: number, world = fresh(seed), day = 1): WorldRoom[] {
	return createFloor(seed, { day, floor, world }) as WorldRoom[];
}

/** The floors of every seed on the first day of a new playthrough, which the tests only read. */
const EVERY: ReadonlyArray<{ seed: number; floor: number; rooms: WorldRoom[] }> = SEEDS.flatMap(
	(seed) => FLOORS.map((floor) => ({ seed, floor, rooms: build(seed, floor) })),
);

/** The columns of the widest room, so a tile is one number: its row times this, and its column. */
const WIDE = 64;

/** The tile under a point. */
function tileOf({ x, y }: Vector): number {
	return Math.floor(y / TILE) * WIDE + Math.floor(x / TILE);
}

/** The tiles already walked in each room, from each tile it was asked from. */
const WALKED = new WeakMap<WorldRoom, Map<number, Set<number>>>();

/** Every tile reached on foot from a point, stepping on no spike. */
function walkable(room: WorldRoom, from: Vector): Set<number> {
	let start = tileOf(from);
	let known = WALKED.get(room) ?? new Map<number, Set<number>>();
	WALKED.set(room, known);
	for (let reached of known.values()) if (reached.has(start)) return reached;
	let reached = new Set([start]);
	for (let tile of reached) {
		for (let next of [tile - 1, tile + 1, tile - WIDE, tile + WIDE]) {
			let [column, row] = [next % WIDE, Math.floor(next / WIDE)];
			if (room.tiles[row]?.[column] !== "." || "^wl".includes(room.world.ground[row]![column]!))
				continue;
			reached.add(next);
		}
	}
	known.set(start, reached);
	return reached;
}

/** How far from the opening of each door the middle of a tile just inside its room is, in pixels. */
const INSIDE: Readonly<Record<Side, Vector>> = {
	up: { x: -8, y: TILE },
	down: { x: -8, y: -TILE },
	left: { x: TILE, y: -8 },
	right: { x: -TILE, y: -8 },
};

/** The middle of the tile of a door that is just inside its room. */
function insideDoor(room: WorldRoom, side: Side): Vector {
	let { x, y } = doorAt(room, side);
	return { x: x + INSIDE[side].x, y: y + INSIDE[side].y };
}

/** A point just inside one of the doors of a room, or beside its stairs when it has none. */
function insideOf(room: WorldRoom): Vector {
	let side = Object.keys(room.doors)[0] as Side | undefined;
	if (side !== undefined) return insideDoor(room, side);
	return room.world.kind === "city" ? CITY_ARRIVALS.trip : BESIDE.left;
}

/** Walks from the entrance to the way down, and answers whether it was reached. */
function cross(rooms: WorldRoom[]): boolean {
	let start = arrivalOn(rooms, "above");
	let goal = arrivalOn(rooms, "below");
	let seen = new Set([0]);
	let queue: { id: number; from: Vector }[] = [{ id: 0, from: start }];
	for (let { from, id } of queue) {
		let room = rooms[id]!;
		let reached = walkable(room, from);
		if (id === goal.room) return reached.has(tileOf(goal));
		for (let [side, next] of Object.entries(room.doors) as [Side, number][]) {
			if (seen.has(next) || !reached.has(tileOf(insideDoor(room, side)))) continue;
			seen.add(next);
			queue.push({ id: next, from: insideDoor(rooms[next]!, OPPOSITE[side]) });
		}
	}
	return false;
}

/** The tiles of a room without today's chest. */
function emptied({ tiles }: Pick<MaybeWorld, "tiles">): string[] {
	return tiles.map((line) => line.replaceAll(CHEST_TILE, "."));
}

/** What stays the same on every trip: everything but the foes and the chests, and a style's detail, which keeps away from today's chests. */
function layoutOf(rooms: MaybeWorld[]): unknown[] {
	return rooms.map((room) => ({
		...room,
		tiles: emptied(room),
		world: { ...room.world, detail: null },
		foes: [],
		fixtures: room.fixtures.filter(({ kind }) => kind !== "chest"),
	}));
}

describe("crossing", () => {
	test("floors 1 to 100 go from the entrance to the way down for every seed", () => {
		let closed = EVERY.filter(({ rooms }) => !cross(rooms));

		expect(closed.map(({ floor, seed }) => ({ floor, seed }))).toEqual([]);
	});

	test("the floors charted as caves go down too, and so does floor 75 once open", () => {
		for (let seed of SEEDS) {
			for (let floor of [1, 5, 8, 14, 15, 16, 20, 30, 74, 75, 76]) {
				expect(cross(build(seed, floor, charted(80)))).toBe(true);
			}
			expect(cross(build(seed, 75, opened(seed)))).toBe(true);
		}
	});

	test("every room is reached and every door leads back", () => {
		let broken: string[] = [];
		for (let { floor, rooms, seed } of EVERY) {
			let reached = new Set([0]);
			for (let id of reached) {
				let room = rooms[id]!;
				let ways = Object.entries(room.doors) as [Side, number][];
				let walked = walkable(room, insideOf(room));
				for (let [side, next] of ways) {
					let isBack = rooms[next]!.doors[OPPOSITE[side]] === id;
					if (!isBack || !walked.has(tileOf(insideDoor(room, side))))
						broken.push(`${seed}/${floor}/${id} ${side}`);
					reached.add(next);
				}
			}
			if (reached.size !== rooms.length) broken.push(`${seed}/${floor}`);
		}

		expect(broken).toEqual([]);
	});
});

/** What stands on solid ground and is used from the tile in front of it. */
const FURNITURE = new Set(["chest", "merchant", "repairer", "carrier", "shelter", "barricade"]);

/** The pairs of things to use that are too close to each other in a room. */
function crowdIn(room: WorldRoom, floor: number): string[] {
	let all = [...room.fixtures, ...room.world.fixtures];
	return all.flatMap((one, index) =>
		all
			.slice(index + 1)
			.filter((other) => Math.hypot(one.x - other.x, one.y - other.y) <= 24)
			.map((other) => `floor ${floor}: ${one.kind} and ${other.kind}`),
	);
}

describe("what stands in a floor", () => {
	test("foes, fixtures, bosses and the guardian are on free ground within reach", () => {
		let stuck: string[] = [];
		for (let { floor, rooms, seed } of EVERY) {
			for (let room of rooms) {
				let walked = walkable(room, insideOf(room));
				let { boss, fixtures, guardian } = room.world;
				let ways = room.fixtures.filter(({ kind }) => kind !== "campfire");
				for (let point of [...room.foes, ...fixtures, ...ways, boss, guardian]) {
					if (point === null || walked.has(tileOf(point))) continue;
					let isFurniture = "kind" in point && FURNITURE.has(point.kind as string);
					let isBeside = [TILE, -TILE].some(
						(by) =>
							walked.has(tileOf({ x: point.x, y: point.y + by })) ||
							walked.has(tileOf({ x: point.x + by, y: point.y })),
					);
					let isInFront = walked.has(tileOf({ x: point.x, y: point.y + TILE }));
					if (isFurniture && ((point as { kind?: string }).kind === "chest" ? isBeside : isInFront))
						continue;
					stuck.push(`${seed}/${floor}/${room.id} at ${tileOf(point)}`);
				}
			}
		}

		expect(stuck).toEqual([]);
	});

	test("a chest takes its tile, with free floor over and under it, and closes no way", () => {
		let count = 0;
		for (let { floor, rooms, seed } of EVERY) {
			for (let room of rooms) {
				let chest = room.fixtures.find(({ kind }) => kind === "chest");
				if (chest === undefined) continue;
				count++;
				let before = walkable({ ...room, tiles: emptied(room) }, chest).size;

				expect(isSolid(room, chest.x, chest.y)).toBe(true);
				expect(isWall(room, chest.x, chest.y)).toBe(false);
				for (let by of [TILE, -TILE]) expect(isWall(room, chest.x, chest.y + by)).toBe(false);
				for (let foe of room.foes) {
					expect(Math.hypot(foe.x - chest.x, foe.y - chest.y)).toBeGreaterThanOrEqual(TILE);
				}
				expect(walkable(room, insideOf(room)).size, `${seed}/${floor}`).toBe(before - 1);
			}
		}

		expect(count).toBeGreaterThan(200);
	});

	test("everything to use is far enough from the rest to choose one", () => {
		let crowded = EVERY.flatMap(({ floor, rooms }) =>
			rooms.flatMap((room) => crowdIn(room, floor)),
		);
		for (let seed of SEEDS) {
			for (let floor of [3, 5, 9, 12, 15, 30, 35, 45, 60, 73, 75]) {
				for (let room of build(seed, floor, charted(80))) crowded.push(...crowdIn(room, floor));
			}
			for (let room of build(seed, 75, opened(seed))) crowded.push(...crowdIn(room, 75));
		}

		expect(crowded).toEqual([]);
	});

	test("nobody waits beside the stairs", () => {
		let near = EVERY.flatMap(({ rooms }) => rooms[endOf(rooms)]!.foes).filter(({ x, y }) =>
			Object.values(BESIDE).some((spot) => Math.hypot(x - spot.x, y - spot.y) <= 20),
		);

		expect(near).toEqual([]);
	});
});

describe("the same floor on each visit", () => {
	test("the seed and the day give the same floor, down to who waits in it", () => {
		for (let floor of FLOORS) {
			expect(build(7, floor)).toEqual(build(7, floor));
		}
	});

	test("another day changes only the foes and the chests", () => {
		for (let floor of FLOORS) {
			let first = build(7, floor);
			let later = build(7, floor, fresh(7), 2);

			expect(layoutOf(later)).toEqual(layoutOf(first));
			if (first.some(({ foes }) => foes.length > 0)) {
				expect(later.map(({ foes }) => foes)).not.toEqual(first.map(({ foes }) => foes));
			}
		}
	});

	test("a fire that burned out on one trip burns again on the next", () => {
		for (let world of [undefined, fresh(3)]) {
			let isFire = ({ kind }: { kind: string }) => kind === "campfire";
			let fire = createFloor(3, { floor: 3, world })[0]!.fixtures.find(isFire)!;
			fire.kind = "embers";

			expect(createFloor(3, { floor: 3, world })[0]!.fixtures.some(isFire)).toBe(true);
		}
	});

	test("going deeper changes nothing above", () => {
		let before = fresh(3);
		let after = { ...before, cities: [15, 30], bosses: [{ floor: 14, day: 1 }] };

		for (let floor of [1, 5, 15, 20, 30]) {
			expect(build(3, floor, after)).toEqual(build(3, floor, before));
		}
	});
});

describe("floors charted as caves", () => {
	test("they keep every tile, door, stair and passage they had", () => {
		for (let seed of SEEDS) {
			for (let floor of [1, 2, 5, 6, 9, 14, 15, 20, 33]) {
				let old = createFloor(seed, { floor });
				let now = build(seed, floor, charted(33));
				if (hasSafeZone(floor) || isCity(floor)) {
					let hasCampfire = isCity(floor);
					let zone = safeZoneOn(seed, floor, "caves");
					old[0]!.tiles = furnishSafeZone(old[0]!.tiles, zone, { hasCampfire });
				}

				expect(
					now.map((room) => {
						let { at, depth, doors, id } = room;
						return { at, depth, doors, id, tiles: emptied(room) };
					}),
				).toEqual(old.map(({ at, depth, doors, id, tiles }) => ({ at, depth, doors, id, tiles })));
				for (let [id, room] of old.entries()) {
					expect(now[id]!.fixtures).toEqual(expect.arrayContaining(room.fixtures));
				}
				expect(new Set(now.map(({ world }) => world.stratum))).toEqual(new Set(["caves"]));
			}
		}
	});

	test("their rooms are the ones already saved playthroughs were made in", () => {
		let hash = createHash("sha256");
		for (let seed of [1, 42, 977]) {
			for (let floor = 1; floor <= 16; floor++) {
				let layout = createFloor(seed, { floor }).map(
					({ at, depth, doors, fixtures, id, tiles }) => ({
						at,
						depth,
						doors,
						fixtures: fixtures
							.filter(({ kind }) => kind !== "chest")
							.map(({ kind, x, y }) => [kind, x, y]),
						id,
						tiles,
					}),
				);
				hash.update(JSON.stringify(layout));
			}
		}

		expect(hash.digest("hex")).toBe(
			"ccf89a35599540f0b20c9197c4f19e5a29329fef559db08994ec4d5d714accae",
		);
	});

	test("a city that was caves offers its services at the entrance", () => {
		let kinds = build(4, 15, charted(20))[0]!.world.fixtures.map(({ kind }) => kind);

		expect(kinds).toEqual(["merchant", "repairer", "banker", "carrier", "inn", "shrine"]);
	});

	test("the first floor below them has the rooms and the outlines of a new playthrough", () => {
		let first = build(4, 9, charted(8));

		expect(first.map(({ at, doors }) => ({ at, doors }))).toEqual(
			build(4, 9).map(({ at, doors }) => ({ at, doors })),
		);
		expect(first.every((room) => isPlain(room))).toBe(false);
		expect(build(4, 8, charted(8)).every((room) => isPlain(room))).toBe(true);
	});
});

describe("rooms", () => {
	test("floors grow from twelve rooms to twenty", () => {
		expect([1, 2, 5, 6, 9, 21, 74, 200].map(roomsOn)).toEqual([12, 13, 16, 16, 17, 20, 20, 20]);
	});

	test("a grid too small for its rooms grows until they fit", () => {
		let plots = connect(17, 3, createRandom(1));

		expect(new Set(plots.map(({ x, y }) => `${x},${y}`)).size).toBe(17);
	});

	test("the entrance is a camp every third floor and a safe zone every fifth", () => {
		for (let floor of FLOORS) {
			if (isCity(floor)) continue;
			let { fixtures, foes, world } = build(5, floor)[0]!;
			let kind = hasCamp(floor) ? "camp" : "entrance";

			expect(world.kind).toBe(hasSafeZone(floor) ? "safe" : kind);
			expect(fixtures.some((one) => one.kind === "campfire")).toBe(hasCamp(floor));
			expect(foes).toEqual([]);
		}
	});

	test("a city is one wide room without foes, with a statue and every service", () => {
		for (let floor of [15, 30, 45, 60, 90]) {
			let rooms = build(5, floor);
			let kinds = rooms[0]!.world.fixtures.map(({ kind }) => kind);

			expect(rooms).toHaveLength(1);
			expect(sizeOf(rooms[0]!)).toEqual({ columns: 32, rows: 21 });
			expect(rooms[0]!.foes).toEqual([]);
			expect(kinds).toEqual(
				expect.arrayContaining([
					"merchant",
					"repairer",
					"banker",
					"clerk",
					"inn",
					"shrine",
					"carrier",
				]),
			);
		}
	});

	test("every kind of room appears, and each holds what it is for", () => {
		let rooms = EVERY.flatMap((one) => one.rooms);
		/** The rooms of a kind. */
		function all(kind: RoomKind): WorldRoom[] {
			return rooms.filter(({ world }) => world.kind === kind);
		}
		let hasSpikes = ({ world }: WorldRoom) => world.ground.some((row) => row.includes("^"));

		expect(rooms.filter(hasSpikes)).toHaveLength(all("hazard").length);
		expect(all("hazard").every(hasSpikes)).toBe(true);
		expect(all("hazard").some(({ world }) => world.slits.length === 2)).toBe(true);
		expect(all("quiet").every(({ foes }) => foes.length === 0)).toBe(true);
		expect(
			all("quiet").every(({ world }) => world.fixtures.some(({ kind }) => kind === "fallen")),
		).toBe(true);
		expect(
			all("champion").every(
				({ foes: [leader, ...others] }) =>
					leader!.strong &&
					leader!.life === 5 &&
					leader!.traits !== undefined &&
					others.length === (leader!.traits.includes("ward") ? TRAITS.ward.company : 0),
			),
		).toBe(true);
		expect(all("nest").every((room) => room.foes.length >= 6 && isShut(room))).toBe(true);
		expect(all("nest").every(({ fixtures }) => fixtures.some(({ kind }) => kind === "chest"))).toBe(
			true,
		);
		expect([...new Set(rooms.map(({ world }) => world.kind))].sort()).toEqual([
			"barricade",
			"boss",
			"camp",
			"champion",
			"city",
			"combat",
			"entrance",
			"hazard",
			"nest",
			"quiet",
			"safe",
			"stairs",
			"threshold",
		]);
	});

	test("a champion has one trait from the fifth floor and two from the thirtieth, by the day", () => {
		let traitsOf = (day: number, floor: number) =>
			SEEDS.map((seed) => {
				let rooms = createFloor(seed, { day, floor, world: fresh(seed) }) as WorldRoom[];
				return rooms.find(({ world }) => world.kind === "champion")?.foes[0]?.traits;
			}).filter((traits) => traits !== undefined);

		expect(traitsOf(1, 7).length).toBeGreaterThan(0);
		expect(traitsOf(1, 7).every(({ length }) => length === 1)).toBe(true);
		expect(traitsOf(1, 33).every(({ length }) => length === 2)).toBe(true);
		expect(traitsOf(1, 33)).toEqual(traitsOf(1, 33));
		expect(traitsOf(1, 33)).not.toEqual(traitsOf(2, 33));
	});

	test("the first floor has only fights, for whoever is learning", () => {
		for (let seed of SEEDS) {
			let kinds = new Set(build(seed, 1).map(({ world }) => world.kind));
			expect([...kinds].sort()).toEqual(["combat", "entrance", "stairs"]);
		}
	});

	test("shut doors keep the character in only while a foe is left", () => {
		let shut = SEEDS.flatMap((seed) => build(seed, 20)).find(isShut)!;

		expect(isSolid(shut, -1, 100)).toBe(true);
		shut.foes = [];
		expect(isShut(shut)).toBe(false);
		expect(isSolid(shut, -1, 100)).toBe(shut.doors.left === undefined);
	});

	test("a cast decides who waits in each stratum", () => {
		let cast: Cast = {
			partiesOf: ({ id }) => [{ from: 1, species: id === "forest" ? ["bat"] : ["guard"] }],
		};
		for (let floor of [1, 16, 31, 46, 61]) {
			let rooms = createFloor(2, { cast, floor, world: fresh(2) }) as WorldRoom[];
			let species = new Set(rooms.flatMap(({ foes }) => foes.map((foe) => foe.species)));
			let isForest = rooms[0]!.world.stratum === "forest";

			expect([...species]).toEqual([isForest ? "bat" : "guard"]);
		}
	});
});

describe("a cast with more to say", () => {
	let cast: Cast = {
		partiesOf: () => [{ from: 1, species: ["skeleton"] }],
		nestOf: () => ["bat", "bat", "bat", "bat", "bat", "bat"],
		championOf: () => ["guard", "archer"],
		bossPartyOf: () => ["guard", "archer", "archer"],
		habitatOf: (species) => (species === "bat" ? "~" : "."),
	};
	let rooms = SEEDS.flatMap((seed) =>
		[14, 29, 44, 59, 74].flatMap(
			(floor) => createFloor(seed, { cast, floor, world: fresh(seed) }) as WorldRoom[],
		),
	);
	let speciesIn = (kind: RoomKind) => [
		...new Set(
			rooms
				.filter(({ world }) => world.kind === kind)
				.map(({ foes }) => foes.map(({ species }) => species).join()),
		),
	];

	test("it fills nests, champions and the company of a boss, who is left to its post", () => {
		expect(speciesIn("nest")).toEqual(["bat,bat,bat,bat,bat,bat"]);
		expect(speciesIn("champion").sort()).toEqual(["guard", "guard,skeleton,skeleton"]);
		expect(speciesIn("boss")).toEqual(["archer,archer"]);
	});

	test("a species waits on the ground it lives in when the room has it", () => {
		let wet = rooms.filter(
			({ world }) => world.kind === "nest" && world.ground.join("").includes("~"),
		);
		let grounds = wet.flatMap(({ foes, world }) =>
			foes.map(({ x, y }) => world.ground[Math.floor(y / TILE)]![Math.floor(x / TILE)]),
		);

		expect(wet.length).toBeGreaterThan(0);
		expect(new Set(grounds)).toEqual(new Set(["~"]));
	});
});

describe("solid things", () => {
	/** The sign of the tile under a point. */
	function signAt(tiles: ReadonlyArray<string>, { x, y }: Vector): string {
		return tiles[Math.floor(y / TILE)]![Math.floor(x / TILE)]!;
	}

	test("nothing of a safe zone is in the way of a door in the middle of a wall", () => {
		for (let stratum of [...STRATA, "abyss"] as const) {
			for (let isSwapped of [true, false]) {
				let tiles = furnishSafeZone(
					Array.from({ length: 12 }, () => ".".repeat(20)),
					layOutSafeZone(stratum, isSwapped),
				);

				for (let middle of [9, 10]) {
					expect(tiles.map((row) => row[middle]).join("")).toBe(".".repeat(12));
				}
				for (let row of [6, 7]) expect(tiles[row]).toBe(".".repeat(20));
			}
		}
	});

	test("the statue and the four lamps of a city are solid in both of its shapes", () => {
		for (let seed of SEEDS) {
			let { tiles } = createCity(seed, 15);

			expect(signAt(tiles, { x: CITY_STATUE.x, y: CITY_STATUE.y - 1 })).toBe("x");
			for (let { column, row } of CITY_LAMPS) expect(tiles[row]![column]).toBe("x");
		}
	});

	test("a city is crossed from stairs to stairs in a straight line", () => {
		for (let seed of SEEDS) {
			let { tiles } = createCity(seed, 15);
			let { above, below } = CITY_ARRIVALS;
			expect(above.y).toBe(below.y);
			for (let x = above.x; x <= below.x; x += 4) {
				for (let [dx, dy] of [
					[-6, 0],
					[6, 0],
					[-6, -8],
					[6, -8],
				] as const) {
					expect(signAt(tiles, { x: x + dx, y: above.y + dy })).toBe(".");
				}
			}
		}
	});

	test("the buildings of a city stand apart from each other, with free ground before them", () => {
		for (let seed of SEEDS) {
			let { buildings, tiles } = createCity(seed, 15);
			for (let { column, columns, id, row, rows } of buildings) {
				let foot = row + rows - 1;
				let gap = buildings.every(
					(one) =>
						one.id === id ||
						one.column >= column + columns + 2 ||
						one.column + one.columns + 2 <= column ||
						one.row >= foot + 3 ||
						one.row + one.rows + 2 <= row,
				);
				expect(gap, id).toBe(true);
				for (let x = 0; x < columns; x++) expect(tiles[foot + 1]![column + x]).toBe(".");
			}
		}
	});

	test("a trip leaves the character in the middle of a city, and by the stairs of any other floor", () => {
		let middle = arrivalOn(build(5, 15), "trip");
		expect(Math.hypot(middle.x - CITY_STATUE.x, middle.y - CITY_STATUE.y)).toBeLessThan(32);
		expect(arrivalOn(build(5, 15), "above")).toMatchObject(CITY_ARRIVALS.above);
		expect(arrivalOn(build(5, 20), "trip")).toEqual(arrivalOn(build(5, 20), "above"));
	});

	test("what was written on a barricade is on a solid one in every seed", () => {
		for (let floor of [62, 64, 67, 69, 72, 73]) {
			for (let seed of SEEDS) {
				for (let world of [fresh(seed), charted(80)]) {
					let rooms = build(seed, floor, world);
					let found = rooms.flatMap((room) =>
						room.world.fixtures
							.filter(({ kind }) => kind === "barricade")
							.map(({ x, y }) => [-16, 0, 16].map((by) => signAt(room.tiles, { x: x + by, y }))),
					);

					expect(found).toEqual([["x", "x", "x"]]);
					expect(cross(rooms)).toBe(true);
				}
			}
		}
	});
});

describe("deep water and lava", () => {
	/** The first room whose ground has a sign, and the middle of a tile with it. */
	function find(sign: string): { at: Vector; room: WorldRoom } {
		for (let { rooms } of EVERY) {
			for (let room of rooms) {
				let row = room.world.ground.findIndex((one) => one.includes(sign));
				if (row === -1) continue;
				let column = room.world.ground[row]!.indexOf(sign);
				if (room.tiles[row]![column] !== ".") continue;
				return { room, at: { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE } };
			}
		}
		throw new Error(`no room has ${sign}`);
	}

	test("nobody walks on them, and shots and looks go over", () => {
		for (let sign of ["w", "l"]) {
			let { at, room } = find(sign);
			let beside = { x: at.x + 1, y: at.y };

			expect(isSolid(room, at.x, at.y)).toBe(true);
			expect(isWall(room, at.x, at.y)).toBe(false);
			expect(isInSight(room, at, beside)).toBe(true);
		}
	});

	test("ice and snow are walked on as any floor", () => {
		for (let sign of ["i", "n"]) {
			let { at, room } = find(sign);

			expect(isSolid(room, at.x, at.y)).toBe(false);
			expect(conditionsAt(room, at).speed).toBe(1);
		}
	});

	test("each one is only in its own stratum or in the Abyss", () => {
		let homes = { w: "ruins", l: "forge", i: "frozen", n: "frozen" } as const;
		for (let { rooms } of EVERY) {
			let ground = rooms.flatMap(({ world }) => world.ground).join("");
			for (let [sign, rule] of Object.entries(homes)) {
				if (ground.includes(sign)) expect(rooms[0]!.world.rules).toContain(rule);
			}
		}
	});
});

describe("bosses", () => {
	test("one waits with minions by the stairs before each city, and nowhere else", () => {
		for (let floor of FLOORS) {
			let rooms = build(6, floor);
			let posts = rooms.filter(({ world }) => world.boss !== null);

			expect(posts.length).toBe(hasBoss(floor) ? 1 : 0);
			if (!hasBoss(floor)) continue;
			expect(posts[0]!.id).toBe(endOf(rooms));
			expect(posts[0]!.foes.length).toBeGreaterThan(0);
			expect(posts[0]!.foes.length).toBeLessThanOrEqual(BOSS.minions);
			expect(posts[0]!.tiles.join("").replaceAll(/[^o]/g, "")).toHaveLength(4);
			expect(posts[0]!.world.boss).toMatchObject({
				stratum: expect.toBeOneOf([...rooms[0]!.world.rules, ...(floor > 75 ? ["abyss"] : [])]),
				variant: floor > 75,
			});
		}
	});

	test("the Abyss has its own, which always guard the end of its first stratum", () => {
		let seeds = Array.from({ length: 60 }, (_, seed) => seed);
		let guardedBy = (floor: number) => seeds.map((seed) => bossRuleOf(seed, floor, fresh(seed)));

		expect(new Set(guardedBy(89))).toEqual(new Set(["abyss"]));
		let deeper = guardedBy(104).filter((rule) => rule === "abyss").length;
		expect(deeper).toBeGreaterThan(30);
		expect(deeper).toBeLessThan(52);
		for (let floor of [14, 29, 44, 59, 74]) expect(guardedBy(floor)).not.toContain("abyss");
	});

	test("it comes back some days after falling", () => {
		let world = noteBoss(fresh(6), 14, 10);
		let bossOn = (day: number) => build(6, 14, world, day).at(endOf(build(6, 14)))!.world.boss;

		expect(bossOn(10)).toBeNull();
		expect(bossOn(10 + BOSS.away - 1)).toBeNull();
		expect(bossOn(10 + BOSS.away)).not.toBeNull();
	});
});

describe("floor 75", () => {
	test("the door is shut, with the one who went before in front of it", () => {
		let rooms = build(8, 75);
		let last = rooms.at(-1)!;

		expect(rooms.map(({ world }) => world.kind)).toEqual(["camp", "barricade", "threshold"]);
		expect(rooms.flatMap(({ foes }) => foes)).toEqual([]);
		expect(last.world.guardian).not.toBeNull();
		expect(last.fixtures).toEqual([]);
		expect(last.world.fixtures.map(({ kind }) => kind)).toEqual(["abyss-door"]);
	});

	test("once open it has stairs down and a safe zone, and nobody guards it", () => {
		let rooms = build(8, 75, opened(8));
		let last = rooms.at(-1)!;

		expect(rooms[0]!.world.kind).toBe("safe");
		expect(last.world.guardian).toBeNull();
		expect(last.fixtures.map(({ kind }) => kind)).toEqual(["stairs-down", "passage"]);
	});
});
