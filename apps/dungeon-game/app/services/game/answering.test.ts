/**
 * A floor left without foes, played with the buttons: what counts as empty, where the guardian appears,
 * what makes it go away, how it survives closing the game, and what it leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { growthAt, readyProgress } from "../../test/game";

import type { Foe, GameEvent, Progress } from "./types";
import type { StratumId } from "./world/types";

import { DAY, GEMS } from "./balance";
import { newEconomy } from "./economy/state";
import { Game, NO_CONTROLS } from "./engine";
import { isAwake } from "./foes";
import { createFoe } from "./foes/create";
import { GUARDIAN, guardianMoves, isGuardian } from "./foes/guardian";
import { movesOf } from "./foes/state";
import { createGems, isEquipment } from "./items";
import { DEFAULT_LOOK } from "./look";
import { readSave, SAVE_VERSION } from "./save";
import { isShut } from "./world/geometry";
import { stratumOf } from "./world/strata";
import { STRATA } from "./world/types";

/** A game whose character has come down to a floor, too tough to fall. */
function goTo(
	floor: number,
	{ seed = 3, ...change }: Partial<Progress> & { seed?: number } = {},
): Game {
	let progress = { ...readyProgress(), hasGlow: true, growth: growthAt(9), ...change };
	let game = new Game(seed, progress);
	game.travelTo(floor);
	game.hero.wounds = -1000;
	game.takeEvents();
	return game;
}

/** Lets some seconds pass, and answers what happened. */
function wait(game: Game, seconds = 1 / 60): GameEvent[] {
	for (let i = 0; i < Math.round(seconds * 60); i++) game.step(NO_CONTROLS);
	return game.takeEvents();
}

/** Leaves a foe with one hit left and strikes it. */
function strike(game: Game, foe: Foe): void {
	foe.life = 0.01;
	foe.shield = null;
	foe.armor.protection = 0;
	foe.action = { kind: "hunt", time: 0 };
	game.strikeFoe(foe, { power: 100_000, direction: { x: 1, y: 0 } });
}

/** Strikes the last hit of a foe and waits until it is gone and what it left is in the bag. */
function finish(game: Game, foe: Foe): GameEvent[] {
	strike(game, foe);
	return wait(game, 1.5);
}

/** Walks into every room and leaves only one foe on the floor, in the room of the character. */
function leaveOne(game: Game): Foe {
	for (let room of game.rooms) [room.visited, room.foes] = [true, []];
	let last = createFoe(1, "skeleton", { x: 160, y: 100 }, { floor: game.floor });
	game.room.foes = [last];
	return last;
}

/** Empties a floor by its last foe. */
function clear(game: Game): GameEvent[] {
	return finish(game, leaveOne(game));
}

/** Where the guardian of a floor is, or nothing. */
function guardianIn(game: Game) {
	let room = game.rooms.find(({ foes }) => foes.some(({ species }) => isGuardian(species)));
	return room === undefined ? undefined : { room, foe: room.foes[0]! };
}

/** The names of what happened. */
function kinds(events: GameEvent[]): string[] {
	return events.map(({ kind }) => kind);
}

/** Puts the character in the room of the guardian. */
function face(game: Game): Foe {
	let { foe, room } = guardianIn(game)!;
	game.current = room.id;
	Object.assign(foe, { x: 160, y: 90 });
	Object.assign(game.hero, { x: 160, y: 150 });
	return foe;
}

/** Closes the game and opens it again from what it saves, changed in the middle when asked. */
async function reopen(game: Game, change: (stored: string) => string = (stored) => stored) {
	let { progress, seed } = game;
	game.hero.wounds = 0;
	let trip = game.describeTrip();
	let stored = JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip });
	let read = await readSave(change(stored));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.trip).not.toBeNull();
	return new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
}

describe("the last foe of a floor", () => {
	test.each([2, 9, 17, 33, 48, 63, 80])("wakes a guardian elsewhere on floor %i", (floor) => {
		let game = goTo(floor);
		expect(kinds(clear(game))).toContain("answered");
		let { foe, room } = guardianIn(game)!;
		expect(room.id).not.toBe(game.current);
		expect(room.id).not.toBe(0);
		expect(room.foes).toHaveLength(1);
		expect(isAwake(foe)).toBe(false);
		let { rules } = stratumOf(game.seed, floor, game.progress.world);
		expect(rules).toContain(foe.stratum);
		expect(movesOf(game, foe)).toEqual(guardianMoves(foe.stratum!));
	});

	test("is the last one of every room, and not of the one the character is in", () => {
		let game = goTo(4);
		let last = leaveOne(game);
		let other = game.rooms.find(({ id }) => id !== game.current)!;
		other.foes = [createFoe(1, "bat", { x: 160, y: 100 })];
		expect(kinds(finish(game, last))).not.toContain("answered");
		expect(guardianIn(game)).toBeUndefined();
	});

	test("can be a champion, whose own reward it still leaves", () => {
		let game = goTo(4);
		let last = leaveOne(game);
		last.strong = true;
		expect(kinds(finish(game, last))).toContain("answered");
	});

	test("ends an outbreak first, and the guardian does not start it again", () => {
		let outbreak = {
			id: "outbreak-1",
			kind: "outbreak",
			floor: 4,
			species: "bat",
			since: 1,
			isKnown: true,
			isPosted: false,
		} as const;
		let game = goTo(4, { economy: { ...newEconomy(), stirrings: [outbreak] } });
		let events = kinds(clear(game));
		expect(events).toContain("contained");
		expect(events.indexOf("contained")).toBeLessThan(events.indexOf("answered"));
		expect(game.progress.economy.stirrings).toEqual([]);
	});

	test("wakes nothing on a boss floor, a floor city or the last one", () => {
		for (let floor of [14, 15, 29, 30, 75]) {
			let game = goTo(floor);
			clear(game);
			expect(guardianIn(game), `floor ${floor}`).toBeUndefined();
		}
	});
});

describe("the answer of a floor", () => {
	test("comes once a day, and again the next one", () => {
		let game = goTo(4);
		clear(game);
		let foe = face(game);
		finish(game, foe);
		expect(guardianIn(game)).toBeUndefined();
		expect(kinds(clear(game))).not.toContain("answered");

		game.progress.time = DAY.begins - 0.0001;
		wait(game, 0.1);
		expect(kinds(clear(game))).toContain("answered");
	});

	test("goes away with its day while it sleeps, and stays while it fights", () => {
		for (let awake of [false, true]) {
			let game = goTo(4);
			clear(game);
			let foe = face(game);
			if (awake) foe.action = { kind: "hunt", time: 0 };
			else game.current = 0;
			game.progress.time = DAY.begins - 0.0001;
			wait(game, 0.1);
			expect(guardianIn(game) !== undefined).toBe(awake);
		}
	});

	test("never shuts the character in", () => {
		let game = goTo(4);
		clear(game);
		face(game).action = { kind: "hunt", time: 0 };
		game.room.world!.shut = true;
		expect(isShut(game.room)).toBe(false);
	});
});

describe("a saved game", () => {
	test("keeps the guardian, with its stratum and its attacks", async () => {
		let game = goTo(48);
		clear(game);
		let foe = face(game);
		game.current = 0;
		let next = guardianIn(await reopen(game))!;
		expect(next.foe).toMatchObject({ species: "guardian", stratum: foe.stratum });
		expect(movesOf(game, next.foe)).toEqual(movesOf(game, foe));
	});

	test("without a stratum reads, and the guardian has the attacks of its species", async () => {
		let game = goTo(48);
		clear(game);
		let next = guardianIn(await reopen(game, (text) => text.replace(/,"stratum":"\w+"/, "")))!;
		expect(next.foe.stratum).toBeUndefined();
		expect(movesOf(game, next.foe)).toEqual(GUARDIAN.moves);
	});

	test("remembers that the floor has already answered", async () => {
		let game = goTo(4);
		clear(game);
		finish(game, face(game));
		expect(kinds(clear(await reopen(game)))).not.toContain("answered");
	});
});

test("it leaves a new, rare piece, a gem and the largest crystal", () => {
	let game = goTo(20);
	clear(game);
	let guardian = face(game);
	let before = new Set(game.room.fixtures);
	strike(game, guardian);
	let left = game.room.fixtures.filter((one) => !before.has(one) && one.kind === "loot");
	let items = left.flatMap(({ item }) => item ?? []);
	let pieces = items.filter((item) => isEquipment(item));
	expect(pieces.some(({ rarity }) => rarity !== "common" && rarity !== "uncommon")).toBe(true);
	expect(items.filter(({ type }) => type === "gem")).toEqual([createGems(GEMS.from.guardian)]);
	expect(game.room.crystals.some(({ size }) => size === 3)).toBe(true);
});

test.each(STRATA)("every attack of the one of the %s is announced", (stratum: StratumId) => {
	let moves = guardianMoves(stratum);
	expect(moves).toHaveLength(4);
	for (let { windup } of moves) expect(windup).toBeGreaterThanOrEqual(0.7);
});
