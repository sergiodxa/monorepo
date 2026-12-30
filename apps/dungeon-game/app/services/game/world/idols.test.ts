/**
 * The statues of the gods below: each stands where a pillar already was, away from whatever is used, and the floor
 * around it is the one its seed always made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Progress } from "../types";

import { readyProgress } from "../../../test/game";
import { bareFloor } from "../floors";
import { GODS } from "../types";

import type { WorldProgress } from "./types";

import { IDOLS } from "./balance";
import { TILE } from "./geometry";
import { IDOL_STATES, leaveIdols } from "./idols";

/** The playthroughs looked at. */
const SEEDS = [3, 42, 481516] as const;

/** The floors looked at, two of every five down to the first strata of the Abyss. */
const FLOORS = Array.from({ length: 38 }, (_, index) => index * 2.5 + 1).map(Math.floor);

/** Some of them, for what makes its floors again. */
const FEW = FLOORS.filter((_, index) => index % 4 === 1);

/** A playthrough that knows so many gods. */
function knowing(gods: number): Progress {
	let progress = readyProgress();
	let world: WorldProgress = { ...progress.world, charted: 0, gods };
	return { ...progress, world };
}

/** Every room of some floors, with its floor. */
function roomsOf(seed: number, progress: Progress, floors: ReadonlyArray<number>) {
	return floors.flatMap((floor) =>
		bareFloor(seed, progress, floor).map((room) => ({ floor, room, world: room.world! })),
	);
}

/** The rooms of each playthrough looked at, made once for every test that only reads them. */
const MADE = new Map<number, ReturnType<typeof roomsOf>>();

/** Every room of every floor looked at. */
function roomsBelow(seed: number) {
	let rooms = MADE.get(seed) ?? roomsOf(seed, knowing(GODS.length), FLOORS);
	MADE.set(seed, rooms);
	return rooms;
}

describe("the statues of the gods below", () => {
	test.each(SEEDS)("stand in the place of a pillar, clear of what is used, on seed %i", (seed) => {
		for (let { room, world } of roomsBelow(seed)) {
			for (let { x, y } of world.idols ?? []) {
				expect(room.tiles[y / TILE - 1]![Math.floor(x / TILE)]).toBe("o");
				for (let next of [y / TILE - 2, y / TILE]) {
					expect(room.tiles[next]?.[Math.floor(x / TILE)]).not.toBe("o");
				}
				for (let one of [...room.fixtures, ...world.fixtures]) {
					expect(Math.hypot(one.x - x, one.y - y)).toBeGreaterThanOrEqual(IDOLS.clear);
				}
			}
		}
	});

	test.each(SEEDS)("change nothing else of a floor on seed %i", (seed) => {
		for (let floor of FEW) {
			let rooms = bareFloor(seed, knowing(GODS.length), floor);
			let before = structuredClone(rooms);
			for (let { world } of before) delete world?.idols;
			let after = structuredClone(before);
			leaveIdols(seed, { floor, gods: GODS.length }, after);
			expect(after).toEqual(rooms);
			for (let { world } of after) delete world?.idols;
			expect(after).toEqual(before);
		}
	});

	test("are the same every day, and stay the same when the game gets another god", () => {
		let idolsOf = (day: number) =>
			roomsOf(42, { ...knowing(IDOLS.gods), day }, FEW).map(({ world }) => world.idols ?? []);
		let known: ReadonlyArray<string> = GODS.slice(0, IDOLS.gods);
		expect(idolsOf(9)).toEqual(idolsOf(1));
		expect(
			idolsOf(1)
				.flat()
				.every(({ god }) => known.includes(god)),
		).toBe(true);
	});

	test("are of all the gods too in a playthrough begun when there were fewer", () => {
		let idols = roomsOf(42, knowing(3), FLOORS).flatMap(({ world }) => world.idols ?? []);
		expect(new Set(idols.map(({ god }) => god)).size).toBeGreaterThan(IDOLS.gods / 2);
	});

	test("are never in the Labyrinth, where a statue may be a gargoyle, nor among the pillars of a boss", () => {
		let kept = SEEDS.flatMap((seed) => roomsBelow(seed)).filter(({ world }) => world.idols);
		let worlds = kept.map(({ world }) => world);
		expect(worlds.some(({ style }) => style === "labyrinth")).toBe(false);
		expect(worlds.some(({ kind }) => ["boss", "sanctuary", "lair", "safe"].includes(kind))).toBe(
			false,
		);
	});

	test("show every god in every state, on about one floor of every two or more", () => {
		let rooms = SEEDS.flatMap((seed) =>
			roomsBelow(seed).map((one) => ({ ...one, name: `${seed}/${one.floor}` })),
		);
		let idols = rooms.flatMap(({ world }) => world.idols ?? []);
		let floors = new Set(rooms.flatMap(({ name, world }) => (world.idols ? [name] : [])));
		let share = floors.size / (SEEDS.length * FLOORS.length);
		expect(new Set(idols.map(({ god }) => god)).size).toBe(GODS.length);
		expect(new Set(idols.map(({ state }) => state)).size).toBe(IDOL_STATES.length);
		expect(share).toBeGreaterThan(0.5);
		expect(share).toBeLessThan(0.95);
	});
});
