/**
 * The hordes of the halls, played through the steps of the game: how many come and how many stand at once, how
 * few attack together, what they leave, and how one is left and found again, on a trip and in a save.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { GameEvent } from "../types";

import { growthAt, readyProgress } from "../../../test/game";
import { FIXED_STEP } from "../balance";
import { Game, NO_CONTROLS } from "../engine";
import { isHall } from "../floor";
import { furnishFloor } from "../floors";
import { statsOf } from "../foes/state";
import { DEFAULT_LOOK } from "../look";
import { readSave, SAVE_VERSION } from "../save";
import { doorAt, SIDES, STEPS } from "../world/geometry";
import { hasSafeZone } from "../world/strata";

import { CROWD, HORDE, PRESSING } from "./balance";
import { crowdOn, hordeShare, leftOf, pressingOn } from "./horde";

/** The floors with a hall, past the first strata of the Abyss. */
const FLOORS = Array.from({ length: 95 }, (_, index) => index + 1).filter(hasSafeZone);

/** A playthrough standing in the middle of the hall of a floor, whom nothing hurts. */
function inHall(floor = 5, seed = 3): Game {
	let progress = { ...readyProgress(), growth: growthAt(floor), deepest: floor };
	let game = new Game(seed, progress);
	game.travelTo(floor);
	game.current = game.rooms.findIndex(isHall);
	Object.assign(game.hero, { x: 320, y: 200 });
	return game;
}

/** Lets seconds pass with the character whole, and answers what happened. */
function wait(game: Game, seconds: number, each: () => void = () => {}): GameEvent[] {
	let events: GameEvent[] = [];
	for (let step = 0; step < seconds / FIXED_STEP; step++) {
		game.hero.wounds = 0;
		game.step(NO_CONTROLS);
		events.push(...game.takeEvents());
		each();
	}
	return events;
}

/** Fells everybody standing, with a hit each. */
function reap(game: Game): void {
	for (let foe of game.room.foes) game.trapFoe(foe, { power: 20, direction: { x: 1, y: 0 } });
}

/** Plays until the horde is over, and answers how many fell and what happened. */
function clear(game: Game): { events: GameEvent[]; fell: number } {
	let events: GameEvent[] = [];
	for (let turn = 0; turn < 300 && game.room.horde !== undefined; turn++) {
		events.push(...wait(game, 0.5));
		reap(game);
		events.push(...game.takeEvents());
	}
	return { events, fell: events.filter(({ kind }) => kind === "fell").length };
}

describe("a horde", () => {
	test("waits in the hall of every floor with one, a hundred or more", () => {
		for (let floor of FLOORS) {
			let halls = furnishFloor(7, readyProgress(), floor).filter(
				({ horde }) => horde !== undefined,
			);
			expect(halls.map(isHall), `floor ${floor}`).toEqual([true]);
			expect(halls[0]!.horde!.total).toBeGreaterThanOrEqual(HORDE.total.least);
		}
	});

	test("is made of species that walk, show themselves and carry no shield", () => {
		for (let floor of FLOORS) {
			for (let day of [1, 2, 3, 4]) {
				let { back, front } = crowdOn(7, { ...readyProgress(), day }, floor);
				expect(front.length).toBeGreaterThan(0);
				for (let species of [...front, ...back]) {
					let { falls, hides, shield, speed } = statsOf(species);
					expect({ falls, hides: hides === true, shield }, species).toEqual({ hides: false });
					expect(speed, species).toBeGreaterThan(1);
				}
			}
		}
	});

	test("comes out where a sign says, and never has more than thirty standing", () => {
		let game = inHall();
		let signs = 0;
		let most = 0;
		let events = wait(game, 20, () => {
			let { arrivals, left, total } = game.room.horde!;
			signs = Math.max(signs, arrivals.length);
			most = Math.max(most, game.room.foes.length);
			expect(game.room.foes.length + arrivals.length).toBeLessThanOrEqual(HORDE.most);
			expect(left + arrivals.length + game.room.foes.length).toBe(total);
		});
		expect(signs).toBeGreaterThan(0);
		expect(most).toBe(HORDE.most);
		expect(events.filter(({ kind }) => kind === "horde")).toHaveLength(1);
	});

	test("shows the sign of each one for a second, away from the character", () => {
		let game = inHall();
		wait(game, HORDE.begins + FIXED_STEP);
		let { arrivals } = game.room.horde!;
		expect(arrivals).toHaveLength(HORDE.group);
		for (let { x, y } of arrivals)
			expect(Math.hypot(x - game.hero.x, y - game.hero.y)).toBeGreaterThanOrEqual(HORDE.near);
		expect(game.room.foes).toHaveLength(0);
		wait(game, HORDE.sign + FIXED_STEP);
		expect(game.room.foes).toHaveLength(HORDE.group);
	});

	test("attacks two at a time at most, one after another", () => {
		let game = inHall();
		let before = new Set<number>();
		let last = -Infinity;
		let time = 0;
		wait(game, 30, () => {
			time += FIXED_STEP;
			let now = game.room.foes.filter(({ action }) => action.kind === "windup");
			expect(now.length).toBeLessThanOrEqual(2);
			for (let { id } of now) {
				if (before.has(id)) continue;
				expect(time - last).toBeGreaterThan(PRESSING.turns.last - 0.1);
				last = time;
			}
			before = new Set(now.map(({ id }) => id));
		});
		expect(last).toBeGreaterThan(0);
	});

	test("falls to one hit, but for the few strong ones", () => {
		let game = inHall();
		wait(game, 12);
		let [strong, weak] = [true, false].map((is) =>
			game.room.foes.filter((one) => one.strong === is),
		);
		expect(strong!.length).toBeLessThanOrEqual(Math.ceil(HORDE.most / CROWD.strong));
		for (let foe of weak!) game.trapFoe(foe, { power: 1, direction: { x: 1, y: 0 } });
		expect(game.room.foes.filter((one) => !one.strong)).toHaveLength(0);
	});

	test("ends for the day after its last foe, with crystals and no items", () => {
		let game = inHall();
		let { total } = game.room.horde!;
		let { events, fell } = clear(game);
		expect(fell).toBe(total);
		expect(events.filter(({ kind }) => kind === "horde-gone")).toHaveLength(1);
		expect(game.room.fixtures.filter(({ kind }) => kind === "loot")).toHaveLength(0);
		expect(game.room.crystals.length).toBeLessThan(total / 3);
		expect(game.room.crystals.some(({ size }) => size === 2)).toBe(true);
		let { progress, seed } = game;
		let hallOn = (day: number, opened: string[]) =>
			furnishFloor(seed, { ...progress, day, opened }, 5).find(isHall)!;
		expect(hallOn(progress.day, progress.opened).horde).toBeUndefined();
		expect(hallOn(progress.day + 1, []).horde).toBeDefined();
	});

	test("goes back under the floor when the character leaves, as many as were left", () => {
		let game = inHall();
		wait(game, 8);
		reap(game);
		wait(game, 1);
		let left = leftOf(game.room);
		let hall = game.room;
		let [side] = SIDES.filter((one) => hall.doors[one] !== undefined);
		let move = STEPS[side!];
		let { x, y } = doorAt(hall, side!);
		Object.assign(game.hero, { x: x - move.x * 8, y: y - move.y * 8 + (move.y === 0 ? 4 : 0) });
		for (let i = 0; i < 200 && isHall(game.room); i++) game.step({ ...NO_CONTROLS, move });
		expect(isHall(game.room)).toBe(false);
		expect(hall.foes).toHaveLength(0);
		expect(hall.horde).toMatchObject({ left, arrivals: [], hasBegun: true });
	});

	test("comes back from a save as many as it was, and stays over once it fell", async () => {
		let game = inHall();
		wait(game, 8);
		reap(game);
		let left = leftOf(game.room);
		let load = async (trip: unknown) => {
			let { progress, seed } = game;
			let stored = { version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip };
			let read = await readSave(JSON.stringify(stored));
			if (!isSuccess(read)) throw read.error;
			return new Game(read.data.seed, read.data.progress, { trip: read.data.trip }).room;
		};
		let trip = game.describeTrip()!;
		expect(leftOf(await load(trip))).toBe(left);
		expect(hordeShare(await load(trip))).toBeCloseTo(left / game.room.horde!.total);
		let old = structuredClone(trip);
		for (let { rooms } of old.floors) for (let room of rooms) delete room.horde;
		expect((await load(old)).horde).toMatchObject({ hasBegun: false });
		clear(game);
		expect((await load(game.describeTrip())).horde).toBeUndefined();
	});

	test("is no part of clearing the floor, since nobody has to face it", () => {
		let game = inHall();
		wait(game, 4);
		expect(game.room.foes.length).toBeGreaterThan(0);
		for (let room of game.rooms) if (!isHall(room)) room.foes = [];
		let foe = game.room.foes[0]!;
		game.trapFoe(foe, { power: 20, direction: { x: 1, y: 0 } });
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("answered");
	});
});

test("a horde presses less on the first floors, where armor would not last until its end", () => {
	let [first, last] = [pressingOn(PRESSING.floors.from), pressingOn(PRESSING.floors.to)];
	expect(first.might).toBeLessThan(last.might);
	expect(first.turns).toBeGreaterThan(last.turns);
	expect(pressingOn(90)).toEqual(last);
});
