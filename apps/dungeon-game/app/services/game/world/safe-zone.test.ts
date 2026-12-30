/**
 * The safe zone of every fifth floor, over many seeds, floors and combinations of doors: everything in it can
 * be reached, whoever is there stands on free ground, and what an older version left under its furniture is
 * found beside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { AllyKind } from "../allies/kinds/index";
import type { GuildmateId } from "../guildmates/cast";
import type { Side, Vector } from "../types";

import { growthAt, readyProgress } from "../../../test/game";
import { bringAllies, callAlly } from "../allies/company";
import { joinEscort } from "../companions/escorts";
import { createCompanion } from "../companions/mate";
import { Game } from "../engine";
import { arrivalOn, createFloor, isDoorway, PASSAGE_IN, TILE } from "../floor";
import { DEFAULT_LOOK } from "../look";
import { fits, standingOn } from "../movement";
import { REACH } from "../reach";
import { readSave, SAVE_VERSION } from "../save";

import type { MaybeWorld } from "./geometry";
import type { SafeZone } from "./places";

import { CAMPS } from "./camps";
import { newWorld, oldWorld, settleWorld } from "./memory";
import { layOutSafeZone, safeZoneOn, safeZoneWith } from "./places";
import { beatGuardian } from "./story";

const SEEDS = Array.from({ length: 40 }, (_, index) => index * 977 + 1);

/** Two floors with a safe zone in each stratum, and some of the Abyss. */
const FLOORS = [5, 10, 20, 25, 35, 40, 50, 55, 65, 70, 80, 85, 95, 100] as const;

/** Every kind of place with a refuge of its own. */
const STRATA_AND_ABYSS = Object.keys(CAMPS) as (keyof typeof CAMPS)[];

/** The memory of a playthrough that just began. */
const FRESH = newWorld({ seed: 1, run: "run-1" });

/** The row the side doors open on, which stays clear behind what is in the near corners. */
const AISLE = 7;

/** The middle of the floor in front of each door. */
const DOORS: Readonly<Record<Side, Vector>> = {
	up: standingOn(9, 3),
	down: standingOn(9, 10),
	left: standingOn(1, 6),
	right: standingOn(18, 6),
};

/** Every safe zone of the seeds: the new ones, those charted as caves, cities among them, and the opened threshold. */
const ZONES: ReadonlyArray<{
	floor: number;
	reached: Vector[];
	room: MaybeWorld;
	seed: number;
}> = SEEDS.flatMap((seed) => {
	let fresh = newWorld({ seed, run: `run-${seed}` });
	let first = (floor: number, world: typeof fresh) => {
		let room = createFloor(seed, { floor, world })[0]!;
		return { floor, reached: reachedIn(room), room, seed };
	};
	let charted = settleWorld(oldWorld(), 60);
	return [
		...FLOORS.map((floor) => first(floor, fresh)),
		...[5, 10, 15, 20, 30, 45, 60].map((floor) => first(floor, charted)),
		first(75, beatGuardian(fresh, 9).world),
	];
});

/** The refuge the seed made in a room. */
function zoneOf(seed: number, floor: number, { world }: MaybeWorld): SafeZone {
	return safeZoneOn(seed, floor, world!.stratum);
}

/** The places of a room somebody can walk to from where the stairs leave them. */
function reachedIn(room: MaybeWorld): Vector[] {
	let start = arrivalOn([room], "above");
	let left = new Set(freeTiles(room));
	let reached = [...left].filter((at) => Math.hypot(at.x - start.x, at.y - start.y) < TILE);
	for (let at of reached) left.delete(at);
	for (let from of reached) {
		for (let at of left) {
			if (Math.abs(at.x - from.x) + Math.abs(at.y - from.y) !== TILE) continue;
			if (!fits(room, { x: (at.x + from.x) / 2, y: (at.y + from.y) / 2 })) continue;
			left.delete(at);
			reached.push(at);
		}
	}
	return reached;
}

/** Every tile of the floor where feet fit. */
function freeTiles(room: MaybeWorld): Vector[] {
	return room.tiles.flatMap((line, row) =>
		Array.from(line, (_, column) => standingOn(column, row)).filter(
			(at) => fits(room, at) && !isDoorway(room, at.x, at.y),
		),
	);
}

/** How far a point is from the closest of some others. */
function closest(points: ReadonlyArray<Vector>, { x, y }: Vector): number {
	return Math.min(...points.map((at) => Math.hypot(at.x - x, at.y - y)));
}

describe("the refuge", () => {
	test("is there in its two shapes, with every combination of doors and with its shrine", () => {
		expect(ZONES.every(({ room }) => room.world?.kind === "safe")).toBe(true);
		let sides = new Set(
			ZONES.map(({ floor, room, seed }) => zoneOf(seed, floor, room).fire.x < 160),
		);
		let doors = new Set(ZONES.map(({ room }) => Object.keys(room.doors).sort().join()));
		let withShrine = ZONES.filter(({ room }) =>
			room.world!.fixtures.some(({ kind }) => kind === "shrine"),
		);

		expect(sides.size).toBe(2);
		for (let some of [
			"left,right,up",
			"left,up",
			"right,up",
			"left,right",
			"left",
			"right",
			"up",
		]) {
			expect(doors, some).toContain(some);
		}
		expect(withShrine.length).toBeGreaterThan(0);
	});

	test("has a plan of its own in each stratum, all of them with the same services", () => {
		let plans = STRATA_AND_ABYSS.map((id) => layOutSafeZone(id, false));
		let places = plans.map(({ spots }) => JSON.stringify(spots));

		expect(new Set(places).size).toBe(STRATA_AND_ABYSS.length);
		for (let { keepers } of plans) {
			expect(Object.keys(keepers).sort()).toEqual([
				"banker",
				"carrier",
				"merchant",
				"repairer",
				"shelter",
			]);
		}
		let strata = [5, 40, 55].map((floor) => createFloor(1, { floor, world: FRESH })[0]!.world!);
		expect(new Set(strata.map(({ stratum }) => stratum)).size).toBe(3);
	});

	test("keeps the stairs and the shortcut where they always were", () => {
		for (let { room } of ZONES) {
			let stairs = room.fixtures.find(({ kind }) => kind === "stairs-up");
			expect(stairs).toMatchObject({ x: 56, y: 76 });
		}
		expect(PASSAGE_IN.spot).toEqual({ x: 264, y: 54 });
	});

	test("leaves no floor closed in, and every service, door and stair within reach", () => {
		let wrong: string[] = [];
		for (let { floor, reached, room, seed } of ZONES) {
			let name = `seed ${seed}, floor ${floor}`;
			if (reached.length !== freeTiles(room).length) wrong.push(`${name}: closed in`);
			for (let one of [...room.fixtures, ...room.world!.fixtures]) {
				if (closest(reached, one) >= REACH.fixture - 4) wrong.push(`${name}: ${one.kind}`);
			}
			for (let side of Object.keys(room.doors) as Side[]) {
				if (closest(reached, DOORS[side]) > 0) wrong.push(`${name}: door ${side}`);
			}
		}

		expect(wrong).toEqual([]);
	});

	test("has a place in front of each service where that one is the closest", () => {
		let wrong: string[] = [];
		for (let { floor, reached, room, seed } of ZONES) {
			let services = room.world!.fixtures;
			for (let service of services) {
				let isUsed = reached.some((at) => {
					let away = closest([service], at);
					return away < REACH.fixture && away === closest(services, at);
				});
				if (!isUsed) wrong.push(`seed ${seed}, floor ${floor}: ${service.kind}`);
			}
		}

		expect(wrong).toEqual([]);
	});

	/** A person or a statue can be spoken to from any side, so only what has a counter or a tent has a back. */
	test("is used from the front of each service, with no free floor behind any", () => {
		let wrong: string[] = [];
		for (let { floor, reached, room, seed } of ZONES) {
			let name = `seed ${seed}, floor ${floor}`;
			let services = room.world!.fixtures;
			for (let service of services) {
				if (service.kind === "teller" || service.kind === "shrine") continue;
				let used = reached.filter((at) => closest([service], at) < REACH.fixture);
				if (!used.some(({ y }) => y >= service.y))
					wrong.push(`${name}: no front of ${service.kind}`);
				if (used.some(({ y }) => y < service.y - TILE))
					wrong.push(`${name}: behind ${service.kind}`);
			}
			for (let { from, row, to } of zoneOf(seed, floor, room).bases) {
				if (row === AISLE + 1) continue;
				let above = room.tiles[row - 1]!.slice(from, to + 1);
				if (above.includes(".")) wrong.push(`${name}: free floor behind row ${row}`);
			}
		}

		expect(wrong).toEqual([]);
	});

	test("opens its passage in plain sight, away from everything else to use", () => {
		let wrong: string[] = [];
		for (let { floor, reached, room, seed } of ZONES) {
			let { landing, spot } = PASSAGE_IN;
			let others = [...room.world!.fixtures, ...zoneOf(seed, floor, room).tellers];
			let isClear =
				closest(others, spot) > REACH.fixture && closest(others, landing) > REACH.fixture;
			let isReached = [spot, landing].every((at) => fits(room, at) && closest(reached, at) < TILE);
			if (!isClear || !isReached) wrong.push(`seed ${seed}, floor ${floor}`);
		}

		expect(wrong).toEqual([]);
	});

	test("is told by its fixtures as the seed made it", () => {
		for (let { floor, room, seed } of ZONES) {
			expect(safeZoneWith(room.world!)).toEqual(zoneOf(seed, floor, room));
		}
	});
});

/** A game that has just come down to a floor, with as many people as can come along. */
function crowded(seed: number, floor: number): Game {
	let progress = { ...readyProgress(), god: "tyr" as const, growth: growthAt(30), deepest: 100 };
	let game = new Game(seed, progress);
	game.travelTo(floor);
	let mates: GuildmateId[] = ["adventurer-1", "adventurer-4"];
	for (let who of mates) game.allies.push(createCompanion(who, game.hero, "crowd"));
	joinEscort(game, "neighbor-1");
	let allies: AllyKind[] = ["wolf", "bear", "golem"];
	for (let kind of allies) callAlly(game, kind, game.hero, { isWoven: false, level: 1 });
	bringAllies(game);
	return game;
}

describe("the people of the refuge", () => {
	test("stand on ground they can leave, however many they are", () => {
		let wrong: string[] = [];
		for (let seed of SEEDS.slice(0, 5)) {
			for (let floor of FLOORS) {
				let game = crowded(seed, floor);
				expect(game.allies).toHaveLength(6);
				let reached = reachedIn(game.room);
				let tellers = game.services.filter(({ kind }) => kind === "teller");
				for (let round = 0; round < 3; round++) {
					for (let one of [game.hero, ...game.allies, ...game.people, ...tellers]) {
						let isFree = fits(game.room, one) && closest(reached, one) < TILE;
						if (!isFree) wrong.push(`seed ${seed}, floor ${floor}: ${one.x}, ${one.y}`);
					}
					for (let step = 0; step < 30; step++) game.step({ ...STILL });
				}
			}
		}

		expect(wrong).toEqual([]);
	});
});

/** Buttons nobody is holding. */
const STILL = {
	move: { x: 0, y: 0 },
	right: false,
	left: false,
	dodge: false,
	run: false,
	item: false,
} as const;

/** The game that opens from a trip saved with the character at a point, as the save of today has it. */
async function openAt(game: Game, at: Vector, left: Vector[] = []): Promise<Game> {
	let trip = structuredClone(game.describeTrip()!);
	Object.assign(trip, at);
	let crystals = left.map((one) => ({ ...one, size: 1 }));
	if (crystals.length > 0) trip.floors[0]!.rooms = [{ id: 0, isVisited: true, crystals }];
	let { progress, seed } = game;
	let read = await readSave(
		JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip }),
	);
	if (!isSuccess(read)) throw read.error;
	return new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
}

describe("a trip saved before the refuge was moved", () => {
	test.each([1, 978, 1955])(
		"goes on from free ground wherever it was, on seed %i",
		async (seed) => {
			let game = new Game(seed, {
				...readyProgress(),
				god: "tyr",
				growth: growthAt(30),
				deepest: 5,
			});
			game.travelTo(5);
			let reached = reachedIn(game.room);
			for (let row = 3; row < 11; row++) {
				for (let column = 1; column < 19; column++) {
					let at = standingOn(column, row);
					let next = await openAt(game, at);
					expect(next, `${column}, ${row}`).toMatchObject({ place: "floor", floor: 5 });
					expect(fits(next.room, next.hero)).toBe(true);
					expect(closest(reached, next.hero)).toBe(0);
					if (fits(game.room, at)) expect(next.hero).toMatchObject(at);
				}
			}
		},
	);

	test("keeps what lay under the new furniture where it can be picked up", async () => {
		let game = new Game(1, { ...readyProgress(), god: "tyr", growth: growthAt(30), deepest: 5 });
		game.travelTo(5);
		let { fire } = zoneOf(1, 5, game.room);
		let next = await openAt(game, { x: 160, y: 110 }, [fire]);

		expect(next.room.crystals).toHaveLength(1);
		expect(fits(next.room, next.room.crystals[0]!)).toBe(true);
	});

	test("still ends at home from inside a wall", async () => {
		let game = new Game(1, { ...readyProgress(), god: "tyr", growth: growthAt(30), deepest: 5 });
		game.travelTo(5);

		expect(await openAt(game, { x: 4, y: 4 })).toMatchObject({ place: "home" });
	});
});
