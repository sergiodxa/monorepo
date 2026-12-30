/**
 * The loops of a floor: branches that come back by another way, with every room where it was, the stairs down as far
 * as they were and a boss behind a single door. A playthrough that had begun keeps the floors it knew.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readyProgress } from "~/app/test/game";
import { BEFORE_STYLES } from "~/app/test/old-save";

import { Game, NO_CONTROLS } from "../engine";
import { furnishFloor } from "../floors";
import { readSave } from "../save";

import type { WorldProgress, WorldRoom } from "./types";

import { createFloor, endOf } from "./dungeon";
import { doorAt, OPPOSITE, SIDES, STEPS } from "./geometry";
import { canAvoid, loopsIn } from "./loops";
import { newWorld, oldWorld, settleWorld } from "./memory";
import { hasBoss, isCity, isLooped, isThreshold } from "./strata";

/** Some floors of several playthroughs, bosses and safe zones among them, down into the Abyss. */
const LOOKED_AT = Array.from({ length: 60 }, (_, index) => ({
	floor: index * 2 + 1,
	seed: (index % 6) + 1,
}))
	.concat([14, 29, 44, 59, 74].map((floor) => ({ floor, seed: 9 })))
	.filter(({ floor }) => !isCity(floor) && !isThreshold(floor));

/** A floor of a playthrough with this memory. */
function build(seed: number, floor: number, world: WorldProgress): WorldRoom[] {
	return createFloor(seed, { floor, world }) as WorldRoom[];
}

/** Each floor looked at, as it is now and as it is for whoever knew it with nothing but dead ends. */
const BOTH = LOOKED_AT.map(({ floor, seed }) => {
	let world = newWorld({ seed, run: "loops" });
	return {
		floor,
		seed,
		looped: build(seed, floor, world),
		branched: build(seed, floor, { ...world, branched: floor }),
	};
});

/** How many doors away from the entrance each room is, by its number. */
function stepsIn(rooms: ReadonlyArray<WorldRoom>): number[] {
	let steps: number[] = [0];
	let reached = new Set([0]);
	for (let id of reached) {
		for (let next of Object.values(rooms[id]!.doors)) {
			if (!reached.has(next)) steps[next] = steps[id]! + 1;
			reached.add(next);
		}
	}
	return steps;
}

/** How many rooms besides the entrance have a single door. */
function deadEndsIn(rooms: ReadonlyArray<WorldRoom>): number {
	return rooms.filter(({ doors, id }) => id !== 0 && Object.keys(doors).length === 1).length;
}

/** The sum of some counts. */
function total(counts: ReadonlyArray<number>): number {
	return counts.reduce((sum, count) => sum + count, 0);
}

describe("the loops of a floor", () => {
	test("every floor has some, and far fewer dead ends than it had", () => {
		expect(BOTH.filter(({ looped }) => loopsIn(looped) === 0)).toEqual([]);
		expect(BOTH.filter(({ branched }) => loopsIn(branched) !== 0)).toEqual([]);

		let before = total(BOTH.map(({ branched }) => deadEndsIn(branched)));
		let after = total(BOTH.map(({ looped }) => deadEndsIn(looped)));
		expect(after).toBeLessThan(before / 2);
		expect(after).toBeGreaterThan(0);
	});

	test("the stairs down are as many doors away as they were", () => {
		for (let { branched, floor, looped, seed } of BOTH) {
			let end = endOf(looped);

			expect(end, `seed ${seed} floor ${floor}`).toBe(endOf(branched));
			expect(stepsIn(looped)[end], `seed ${seed} floor ${floor}`).toBe(stepsIn(branched)[end]);
		}
	});

	test("each door leads to the room beside it and back, and the ones there were stay", () => {
		for (let { branched, looped } of BOTH) {
			for (let { doors, id } of branched) expect(looped[id]!.doors).toMatchObject(doors);
			for (let { doors, id } of looped) {
				for (let side of SIDES) {
					let next = doors[side];
					if (next !== undefined) expect(looped[next]!.doors[OPPOSITE[side]]).toBe(id);
				}
			}
		}
	});

	test("the rooms are for what they were, and the entrance has the doors it had", () => {
		for (let { branched, looped } of BOTH) {
			expect(looped.map(({ world }) => world.kind)).toEqual(
				branched.map(({ world }) => world.kind),
			);
			expect(looped[0]!.doors).toEqual(branched[0]!.doors);
		}
	});

	test("a boss has a single way in", () => {
		let bosses = BOTH.filter(({ floor }) => hasBoss(floor));

		expect(bosses.length).toBeGreaterThan(4);
		for (let { looped } of bosses) {
			expect(Object.keys(looped[endOf(looped)]!.doors)).toHaveLength(1);
		}
	});

	test("what the story leaves on the way is in a room nobody goes around, when there is one", () => {
		let told = BOTH.flatMap(({ looped }) => {
			let end = endOf(looped);
			let isSure = (room: number) => !canAvoid(looped, { end, room });
			let hasSure = looped.some(
				({ depth, id }) => id !== 0 && id !== end && depth > 0 && isSure(id),
			);
			let rooms = looped.filter(
				({ id, world }) =>
					id !== 0 && world.fixtures.some(({ kind }) => kind === "note" || kind === "barricade"),
			);
			return hasSure ? rooms.map(({ id }) => isSure(id)) : [];
		});

		expect(told.length).toBeGreaterThan(5);
		expect(told.every(Boolean)).toBe(true);
	});

	test("the character goes around one on foot and comes back to where they were", () => {
		let { floor, looped, seed } = BOTH.find((one) => one.floor === 7)!;
		let game = new Game(seed, { ...readyProgress(), deepest: floor - 1 });
		game.travelTo(floor);
		expect(loopsIn(game.rooms)).toBeGreaterThan(0);
		for (let room of game.rooms) room.foes = [];
		let way = looped.map(({ id }) => loopFrom(looped, id)).find((one) => one !== null)!;
		game.current = way[0]!;

		expect(way.length).toBeGreaterThan(3);
		for (let next of [...way.slice(1), way[0]!]) {
			walkInto(game, next);
			expect(game.current).toBe(next);
		}
	});
});

/** Walks the character out of the room by the door to another one, from just inside it. */
function walkInto(game: Game, next: number): void {
	let from = game.current;
	let side = SIDES.find((one) => game.room.doors[one] === next)!;
	let { x, y } = doorAt(game.room, side);
	let step = STEPS[side];
	let far = side === "up" ? 20 : 12;
	Object.assign(game.hero, { x: x - step.x * far, y: y - step.y * far + (step.x === 0 ? 0 : 4) });
	for (let tries = 0; tries < 90 && game.current === from; tries++) {
		game.step({ ...NO_CONTROLS, move: step });
	}
	while (game.travel !== null) game.step(NO_CONTROLS);
}

/** The rooms of a loop through a room, in the order they are walked, or null when it is in none. */
function loopFrom(rooms: ReadonlyArray<WorldRoom>, from: number): number[] | null {
	for (let first of Object.values(rooms[from]!.doors)) {
		let ways = new Map([[first, [from, first]]]);
		for (let [id, way] of ways) {
			for (let next of Object.values(rooms[id]!.doors)) {
				if (next === from && way.length > 2) return way;
				if (next !== from && !ways.has(next)) ways.set(next, [...way, next]);
			}
		}
	}
	return null;
}

describe("a playthrough that had begun", () => {
	test("it keeps the dead ends of every floor it knew, and the ones deeper have loops", () => {
		let world = settleWorld({ ...newWorld({ seed: 3, run: "begun" }), branched: null }, 12, [15]);

		expect(world.branched).toBe(15);
		expect([isLooped(world, 14), isLooped(world, 16)]).toEqual([false, true]);
		expect(settleWorld(world, 40).branched).toBe(15);
		expect(settleWorld(oldWorld(), 9).branched).toBe(9);
	});

	test("a new one has loops from its first floor", () => {
		expect(isLooped(newWorld({ seed: 1, run: "new" }), 1)).toBe(true);
	});

	test("a published save reads without the field, and opens on the floors it had", async () => {
		expect(BEFORE_STYLES).not.toContain("branched");
		let { progress, seed } = unwrap(await readSave(BEFORE_STYLES));
		expect(progress.world.branched).toBeNull();
		let world = settleWorld(progress.world, progress.deepest);
		let on = (floor: number) => furnishFloor(seed, { ...progress, world }, floor);

		expect(world.branched).toBe(progress.deepest);
		for (let floor of [1, 4, 7, progress.deepest]) expect(loopsIn(on(floor))).toBe(0);
		expect(loopsIn(on(progress.deepest + 1))).toBeGreaterThan(0);
	});
});
