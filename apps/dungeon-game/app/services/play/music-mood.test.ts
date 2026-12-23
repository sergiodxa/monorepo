/**
 * Each place has its music, the streets change theirs with the light, and a fight's comes in with the
 * first foe awake and leaves a while after the last one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Game } from "~/app/services/game/engine";
import { createFloor, createFoe } from "~/app/services/game/floor";

import { AFTERMATH, calmAfter, moodOf } from "./music-mood";

const CALM = Number.POSITIVE_INFINITY;

/** A game in a place at an hour. */
function gameIn(place: Game["place"], hour = 12): Game {
	let game = new Game(7);
	game.place = place;
	game.progress.time = hour;
	return game;
}

/** A game on the first floor, in a room with one foe. */
function gameWithFoe(): Game {
	let game = gameIn("floor");
	game.rooms = createFloor(7, { floor: 1 });
	game.room.foes = [createFoe(1, "bat", { x: 100, y: 100 }, { strong: false })];
	return game;
}

test.each([
	["home", 12, "indoors"],
	["interior", 23, "indoors"],
	["town", 12, "town"],
	["town", 23, "night"],
	["town", 3, "night"],
	["town", 18.5, "town"],
	["town", 19.5, "night"],
	["floor", 12, "dungeon"],
	["floor", 23, "dungeon"],
] as const)("%s at %d has %s", (place, hour, theme) => {
	expect(moodOf(gameIn(place, hour), CALM, false).playing).toEqual([theme]);
});

test("the title has its own, with the place behind it ready", () => {
	let { next, playing } = moodOf(gameIn("town", 23), CALM, true);

	expect(playing).toEqual(["title"]);
	expect(next[0]).toBe("night");
});

test("the fight is ready before the first foe wakes", () => {
	expect(moodOf(gameIn("floor"), CALM, false).next[0]).toBe("fight");
});

describe("a fight", () => {
	test("goes over the dungeon's theme while a foe is awake", () => {
		let game = gameWithFoe();
		expect(calmAfter(CALM, game, 1)).toBe(CALM);

		game.room.foes[0]!.action = { kind: "hunt", time: 0 };
		expect(moodOf(game, calmAfter(CALM, game, 1), false).playing).toEqual(["dungeon", "fight"]);
	});

	test("lasts a few seconds after the last foe", () => {
		let game = gameWithFoe();
		game.room.foes = [];
		let calm = calmAfter(0, game, AFTERMATH - 1);
		expect(moodOf(game, calm, false).playing).toContain("fight");

		calm = calmAfter(calm, game, 1);
		expect(moodOf(game, calm, false).playing).toEqual(["dungeon"]);
	});

	test("ends at once on the way out", () => {
		expect(calmAfter(0, gameIn("town"), 0.1)).toBe(CALM);
	});
});
