/**
 * Bosses that come back: the first meeting is always the same, a later one depends on the seed and on the
 * day of the last defeat, the floor has what was told of it, and a saved trip keeps it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Room } from "../types";
import type { WorldProgress } from "../world/types";

import { readyProgress } from "../../../test/game";
import { furnishFloor } from "../floors";
import { oldWorld } from "../world/memory";

import { hasBar } from "./bosses";
import { isFuriousOn, returnKnownBy, whoFollows } from "./fury";
import { mindOf } from "./mind";

/** The seeds each rule is checked with. */
const SEEDS = Array.from({ length: 40 }, (_, seed) => seed + 1);

/** The floors with a boss, the last two in the Abyss. */
const FLOORS = [14, 29, 44, 59, 74, 89, 104] as const;

/** The memory of a dungeon whose bosses fell on some day. */
function fallenOn(day: number): WorldProgress {
	return { ...oldWorld(), charted: 0, bosses: FLOORS.map((floor) => ({ floor, day })) };
}

/** The boss with a bar among the rooms of a floor. */
function bossIn(rooms: Room[]) {
	return rooms.flatMap(({ foes }) => foes).find(({ species }) => hasBar(species));
}

describe.each(FLOORS)("the boss of floor %i", (floor) => {
	/** What a character who had been deep finds on the floor. */
	function find(seed: number, day: number, world: WorldProgress) {
		let progress = { ...readyProgress(), day, deepest: 120, world };
		return bossIn(furnishFloor(seed, progress, floor));
	}

	test("changes the same way for everybody the first time", () => {
		for (let seed of SEEDS) {
			let boss = find(seed, 9, { ...oldWorld(), charted: 0 })!;
			expect(mindOf(boss).second).toBe(1);
		}
	});

	test("is furious about half of the times it comes back, as its adventurer tells", () => {
		let seconds = SEEDS.map((seed) => {
			let world = fallenOn(3);
			let boss = find(seed, 8, world)!;
			let isFurious = mindOf(boss).second === 2;
			expect(isFuriousOn(seed, world, floor)).toBe(isFurious);
			let told = returnKnownBy(whoFollows(floor), seed, {
				day: 8,
				world: { ...world, bosses: [{ floor, day: 3 }] },
			});
			expect(told).toEqual({ floor, species: boss.species, isFurious });
			return isFurious;
		});
		let share = seconds.filter(Boolean).length / SEEDS.length;
		expect(share).toBeGreaterThan(0.2);
		expect(share).toBeLessThan(0.8);
	});

	test("keeps its way of fighting however many days go by, and may change it once it falls again", () => {
		let changes = SEEDS.filter((seed) => {
			let later = [8, 9, 30].map((day) => mindOf(find(seed, day, fallenOn(3))!).second);
			expect(new Set(later).size).toBe(1);
			return mindOf(find(seed, 30, fallenOn(12))!).second !== later[0];
		});
		expect(changes.length).toBeGreaterThan(0);
	});
});

test("nobody tells of a boss that is still away, or that never fell", () => {
	for (let adventurer of ["adventurer-1", "adventurer-2", "adventurer-3"] as const) {
		expect(returnKnownBy(adventurer, 1, { day: 7, world: fallenOn(3) })).toBeNull();
		expect(returnKnownBy(adventurer, 1, { day: 7, world: oldWorld() })).toBeNull();
	}
});
