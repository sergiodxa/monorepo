/**
 * What the golden arrow points at in each place, so a new player is always led one step further.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Game, newProgress } from "~/app/services/game/engine";
import { createTown } from "~/app/services/game/town";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";
import { undrawn } from "~/resources/art/pixel-font";

import { placeNames } from "../place-names";

import { clearOf, targetsOf } from "./guide";

const STREETS = createTown("room");

const TOWN: Parameters<typeof targetsOf>[0] = {
	place: "town",
	building: null,
	room: STREETS,
	rooms: [STREETS],
};

test.each([
	["guild", "guild"],
	["home", "home"],
] as const)("in the streets, %s leads to the door of one building", (goal, building) => {
	expect(targetsOf(TOWN, goal).map((target) => target.building)).toEqual([building]);
});

test("in the streets, the way down leads to the dungeon", () => {
	expect(targetsOf(TOWN, "dungeon").map(({ kind }) => kind)).toEqual(["dungeon"]);
});

test("in the Guild, the counter is marked, and the door for anything else", () => {
	let game = new Game(3, newProgress());
	expect(targetsOf(game, "guild").map(({ kind }) => kind)).toEqual(["counter"]);
	expect(targetsOf(game, "dungeon").map(({ kind }) => kind)).toEqual(["door"]);
});

test("the arrow to a door behind the character goes under their feet, and stays put anywhere else", () => {
	let hero = { x: 100, y: 100 };
	expect(clearOf(hero, { x: 102, y: 90 }).y).toBeGreaterThan(hero.y + 10);
	for (let at of [
		{ x: 100, y: 50 },
		{ x: 100, y: 140 },
		{ x: 130, y: 90 },
	]) {
		expect(clearOf(hero, at)).toEqual(at);
	}
});

test("at home, the opening to the next room is marked until what is looked for is in this one", () => {
	let progress = newProgress();
	progress.economy.home = "mansion";
	progress.god = "tyr";
	let game = new Game(3, { ...progress, registered: true });
	expect(targetsOf(game, "home")).toMatchObject([{ kind: "opening", side: "right" }]);
	expect(targetsOf(game, "dungeon")).toMatchObject([{ kind: "opening", side: "right" }]);
	game.current = 3;
	expect(targetsOf(game, "home")).toMatchObject([{ kind: "opening", side: "down" }]);
	game.current = 0;
	expect(targetsOf(game, "home").map(({ kind }) => kind)).toEqual(["statue"]);
	expect(targetsOf(game, "dungeon").map(({ kind }) => kind)).toEqual(["door"]);
});

describe.each(LANGUAGES)("in %s", (language) => {
	test("every place with a name can be written with the letters of the game", () => {
		let names = Object.values(placeNames(translatorFor(language)));
		expect(names).toHaveLength(10);
		expect(names.flatMap(undrawn)).toEqual([]);
	});
});
