/**
 * The way to Tiamat, played through the steps of the game: the key Fafnir leaves, the seals the other dragons light, the
 * door that opens with all of them, and the stairs down to the lair and back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Room } from "../types";
import type { WorldProgress } from "../world/types";

import { press } from "../../../test/arena";
import { growthAt, readyProgress } from "../../../test/game";
import { noteFall } from "../below";
import { Game, NO_CONTROLS } from "../engine";
import { endOf, isLair, TILE } from "../floor";
import { bareFloor } from "../floors";
import { createFoe } from "../foes/create";
import { FIRST_GUARDED, guardOf } from "../foes/guards";
import { fits } from "../movement";
import { fixtureNear } from "../reach";
import { DEN, DEPTHS } from "../world/balance";
import { withoutHall } from "../world/halls";

import { DOOR, STAIRS } from "./balance";
import { doorOf } from "./lair";
import { hasKey, lairFloor, SEALS, sealsLeft, sealsOf } from "./seals";

/** The playthroughs looked at. */
const SEEDS = [1, 3, 42, 481516, 7919] as const;

/** The world of a playthrough once the first guards of the Abyss have fallen. */
function after(seed: number, guards: number): WorldProgress {
	let { world } = readyProgress();
	let floors = Array.from({ length: guards }, (_, turn) => FIRST_GUARDED + turn * DEPTHS.stratum);
	return { ...world, bosses: floors.map((floor) => ({ floor, day: 1 })) };
}

/** How many guards of the Abyss fall before every seal is lit. */
function untilOpen(seed: number): number {
	let turn = 1;
	while (sealsLeft(seed, after(seed, turn)) > 0) turn++;
	return turn;
}

/** A playthrough in front of the door of the lair, with some guards of the Abyss beaten. */
function atDoor(guards: number, seed = 3): { game: Game; host: Room } {
	let floor = lairFloor(seed, after(seed, 0))!;
	let world = after(seed, guards);
	let progress = { ...readyProgress(), day: 2, growth: growthAt(floor + 90), deepest: 300, world };
	let game = new Game(seed, progress);
	game.travelTo(floor);
	let host = game.rooms[endOf(game.rooms)]!;
	game.current = host.id;
	host.visited = true;
	host.foes = [];
	Object.assign(game.hero, { x: doorOf(host)?.x ?? (DEN.columns * TILE) / 2, y: 70 });
	game.step(NO_CONTROLS);
	game.takeEvents();
	return { game, host };
}

/** Walks one way until the character is in another room, or for two seconds. */
function walk(game: Game, y: number): void {
	let { current } = game;
	game.step(NO_CONTROLS);
	for (let step = 0; step < 120 && game.current === current; step++) {
		game.step({ ...NO_CONTROLS, move: { x: 0, y } });
	}
}

describe("the seals", () => {
	test.each(SEEDS)("wait behind the first stairs Fafnir guards, on seed %i", (seed) => {
		let world = after(seed, 0);
		expect(lairFloor(seed, world)).toBe(89);
		expect(guardOf(seed, 89, world)).toBe("fafnir");
		expect(hasKey(seed, world)).toBe(false);
		expect(sealsLeft(seed, world)).toBe(SEALS.length);
	});

	test.each(SEEDS)("light with each dragon that already fell, on seed %i", (seed) => {
		for (let turn = 1; turn <= untilOpen(seed); turn++) {
			let world = after(seed, turn);
			let fallen = world.bosses.map(({ floor }) => guardOf(seed, floor, world));
			expect(hasKey(seed, world)).toBe(true);
			expect(sealsOf(seed, world)).toEqual(SEALS.map((dragon) => fallen.includes(dragon)));
		}
	});
});

describe("the lair", () => {
	test.each(SEEDS)("is the last room of its floor and changes no other, on seed %i", (seed) => {
		let progress = { ...readyProgress(), world: after(seed, 0) };
		let rooms = bareFloor(seed, progress, 89);
		let lair = rooms.at(-1)!;
		expect(isLair(lair)).toBe(true);
		expect(withoutHall(rooms)).not.toContain(lair);
		expect(rooms.filter(isLair)).toHaveLength(1);
		expect(rooms.some(doorOf)).toBe(false);
		expect(bareFloor(seed, progress, 90).some(isLair)).toBe(false);
		expect(fits(lair, { x: STAIRS.x, y: STAIRS.landing })).toBe(true);
	});

	test("shows its door beside another way out of the room", () => {
		let doors = Array.from({ length: 60 }, (_, seed) => {
			let progress = { ...readyProgress(), world: after(seed, 1) };
			let rooms = bareFloor(seed, progress, lairFloor(seed, progress.world)!);
			let host = rooms[endOf(rooms)]!;
			return { hasWay: host.doors.up !== undefined, x: doorOf(host)!.x };
		});
		for (let { hasWay, x } of doors)
			expect(x).toBe((DEN.columns * TILE) / 2 - (hasWay ? DOOR.aside : 0));
		expect(new Set(doors.map(({ x }) => x)).size).toBe(2);
	});

	test("shows its door as Fafnir falls, with its key", () => {
		let { game, host } = atDoor(0);
		expect(doorOf(host)).toBeUndefined();
		noteFall(game, createFoe(1, "fafnir", { x: 160, y: 120 }, { floor: 89 }));
		expect(doorOf(host)).toBeDefined();
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("lair-key");
	});

	test("lights a seal the first time its dragon falls", () => {
		let { game } = atDoor(1);
		game.floor = 104;
		let dragon = guardOf(game.seed, 104, game.progress.world);
		let told = () => {
			noteFall(game, createFoe(1, dragon, { x: 160, y: 120 }, { floor: 104 }));
			return game.takeEvents().filter(({ kind }) => kind === "seal-lit").length;
		};
		expect([told(), told()]).toEqual([1, 0]);
	});

	test("keeps its door shut while a seal is dark", () => {
		let { game, host } = atDoor(1);
		expect(fixtureNear(game)?.kind).toBe("lair-door");
		expect(press(game, "dodge")).toContain("lair-shut");
		expect(doorOf(host)!.used).toBeUndefined();
	});

	test("opens its door with every seal, down to the lair and back", () => {
		let { game, host } = atDoor(untilOpen(3));
		expect(press(game, "dodge")).toContain("lair-open");
		walk(game, -1);
		expect(isLair(game.room)).toBe(true);
		expect(game.hero).toMatchObject({ x: STAIRS.x, facing: "up" });
		walk(game, 1);
		expect(game.room).toBe(host);
		expect(game.hero.x).toBe(doorOf(host)!.x);
	});

	test("goes on after a save made inside, with the door open behind", () => {
		let { game } = atDoor(untilOpen(3));
		press(game, "dodge");
		walk(game, -1);
		let again = new Game(game.seed, structuredClone(game.progress), {
			trip: structuredClone(game.describeTrip()),
		});
		expect(isLair(again.room)).toBe(true);
		walk(again, 1);
		expect(again.room.id).toBe(endOf(again.rooms));
		expect(doorOf(again.room)!.used).toBe(true);
	});
});
