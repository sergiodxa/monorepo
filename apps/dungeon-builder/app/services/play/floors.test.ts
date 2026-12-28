/**
 * Pins that a floor is seen as if it stood alone, whatever goes on in the others, and what the player hears
 * of the floors out of view.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { World } from "~/app/services/game/types";

import { adventurerOf, monsterOf, worldOf } from "./fake-world";
import { busiestFloor, FloorWorld, newsOf } from "./floors";

/** Two floors of three rows with two of rock between them, and somebody on each. */
function twoFloors(): World {
	let world = worldOf(["...", "###", "###", "###", "###", "###", "###", ".c."], {
		adventurers: [adventurerOf({ id: "a1", x: 1.5, y: 7.5, intent: "fight" })],
		monsters: [monsterOf({ id: "m1", x: 0.5, y: 0.5 })],
	});
	let floors = [
		{ top: 0, size: 3, arrival: { x: 0, y: 0 }, exit: { x: 2, y: 0 }, joined: true },
		{ top: 5, size: 3, arrival: { x: 2, y: 7 }, exit: { x: 0, y: 7 }, joined: false },
	];
	return { ...world, floors, core: { x: 0, y: 7 } };
}

describe("FloorWorld", () => {
	test("holds only what is on its floor, from its own first row", () => {
		let below = new FloorWorld(twoFloors(), 1);
		expect(below.height).toBe(3);
		expect(below.tiles).toHaveLength(9);
		expect(below.tiles[7]?.piece?.id).toBe("chest");
		expect(below.adventurers.map(({ id, x, y }) => ({ id, x, y }))).toEqual([
			{ id: "a1", x: 1.5, y: 2.5 },
		]);
		expect(below.monsters).toEqual([]);
		expect(below).toMatchObject({ entrance: { x: 2, y: 2 }, core: { x: 0, y: 2 } });
	});

	test("the entrance is on the first floor and the core on the last", () => {
		let world = twoFloors();
		expect(new FloorWorld(world, 0)).toMatchObject({ isFirst: true, isLast: false });
		expect(new FloorWorld(world, 1)).toMatchObject({ isFirst: false, isLast: true });
	});

	test("the rows between two floors are on neither", () => {
		let world = twoFloors();
		let floors = [new FloorWorld(world, 0), new FloorWorld(world, 1)];
		expect(floors.map((floor) => floor.has({ x: 1, y: 3.5 }))).toEqual([false, false]);
	});

	test("a place comes back as it was", () => {
		let below = new FloorWorld(twoFloors(), 1);
		expect(below.toWhole(below.toLocal({ x: 1, y: 6 }))).toEqual({ x: 1, y: 6 });
	});
});

describe("what goes on in the floors", () => {
	test("says where the adventurers are and where there is a fight", () => {
		expect(newsOf(twoFloors())).toEqual([
			{ hasAdventurers: false, isInDanger: false },
			{ hasAdventurers: true, isInDanger: true },
		]);
	});

	test("a group split evenly is looked for on the deepest floor", () => {
		let world = twoFloors();
		expect(
			busiestFloor(world, [
				{ x: 0, y: 0 },
				{ x: 0, y: 7 },
			]),
		).toBe(1);
		expect(
			busiestFloor(world, [
				{ x: 0, y: 0 },
				{ x: 1, y: 1 },
				{ x: 0, y: 7 },
			]),
		).toBe(0);
		expect(busiestFloor(world, [])).toBeNull();
	});
});
