/**
 * The buttons on the screen follow the game: the roll shows what it would do, the belt how many are
 * left, and a fight's buttons are only there with the weapons in hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Fixture } from "~/app/services/game/types";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";

import { useOf, viewOf } from "./touch-view";

/** The character standing at something of their home. */
function at(kind: Fixture["kind"]): Game {
	let game = new Game(1);
	let { x, y } = game.room.fixtures.find((fixture) => fixture.kind === kind)!;
	Object.assign(game.hero, { x, y });
	return game;
}

test.each([
	["bed", "sleep"],
	["statue", "pray"],
	["door", "open"],
] as const)("next to the %s the roll shows %s", (kind, use) => {
	expect(useOf(at(kind))).toBe(use);
});

test("the roll is a roll with nothing near", () => {
	let game = new Game(1);
	game.room.fixtures.splice(0);
	expect(useOf(game)).toBe("dodge");
});

test("the weapons are away at home, and the belt says how many are left", () => {
	let game = new Game(1);
	game.progress.belt.potions = 2;
	expect(viewOf(game, DEFAULT_LOOK)).toMatchObject({ peaceful: true, item: "potion", count: 2 });
	game.progress.belt.selected = "stone";
	game.progress.belt.stones = 0;
	expect(viewOf(game, DEFAULT_LOOK)).toMatchObject({ item: "stone", count: 0, charge: null });
});
