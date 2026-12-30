/**
 * The dungeon has the air of the style of its floor, which steps back for a fight and before a boss. The
 * town, the title and the last scenes have none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Game } from "~/app/services/game/engine";

import { createFloor, createFoe } from "~/app/services/game/floor";
import { stratumOf } from "~/app/services/game/world/strata";
import { startGame } from "~/app/test/game";

import { AFTERMATH } from "../music-mood";

import { airOf } from "./air-mood";

/** What the page shows while the game is in sight. */
const PLAYING = { isCovered: false };

/** A game on a floor, in an empty room of it. */
function gameOn(floor: number): Game {
	let game = startGame(7);
	game.place = "floor";
	game.floor = floor;
	game.rooms = createFloor(7, { floor, world: game.progress.world });
	game.room.foes = [];
	return game;
}

test.each([1, 5, 20, 40, 62])("floor %i has the air of its style", (floor) => {
	let game = gameOn(floor);
	let { style } = stratumOf(game.seed, floor, game.progress.world!);

	expect(airOf(game, Infinity, PLAYING)).toEqual({ style, isHushed: false });
});

test("the town, the title and the last scenes have no air", () => {
	let game = gameOn(1);

	expect(airOf(startGame(7), Infinity, PLAYING)).toBeNull();
	expect(airOf(game, Infinity, { isCovered: true })).toBeNull();
	game.encounter = { kind: "scene", scene: "opening" } as Game["encounter"];
	expect(airOf(game, Infinity, PLAYING)).toBeNull();
});

test("the air steps back for a fight, until it has been over for a while", () => {
	let game = gameOn(1);

	expect(airOf(game, 0, PLAYING)?.isHushed).toBe(true);
	expect(airOf(game, AFTERMATH - 0.1, PLAYING)?.isHushed).toBe(true);
	expect(airOf(game, AFTERMATH, PLAYING)?.isHushed).toBe(false);
});

test("the air steps back before a boss that has not seen the character", () => {
	let game = gameOn(14);
	game.room.foes = [createFoe(1, "minotaur", { x: 130, y: 100 }, { strong: false })];

	expect(airOf(game, Infinity, PLAYING)?.isHushed).toBe(true);
});
