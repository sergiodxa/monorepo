/**
 * The buttons on the screen follow the game: the roll shows what it would do, the belt how many are
 * left, and a fight's buttons are only there with the weapons in hand.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Game } from "~/app/services/game/engine";
import type { Fixture } from "~/app/services/game/types";

import { plainShield, plainWeapon } from "~/app/services/game/gear";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { learnSpell } from "~/app/services/game/magic/progress";
import { arena, dummy, hold, press } from "~/app/test/arena";
import { startGame } from "~/app/test/game";

import { useOf, viewOf } from "./touch-view";

/** The character standing at something of their home. */
function at(kind: Fixture["kind"]): Game {
	let game = startGame(1);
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
	let game = startGame(1);
	game.room.fixtures.splice(0);
	expect(useOf(game)).toBe("dodge");
});

test("the weapons are away at home, and the belt says how many are left", () => {
	let game = startGame(1);
	game.progress.belt.potions = 2;
	expect(viewOf(game, DEFAULT_LOOK)).toMatchObject({ peaceful: true, item: "potion", count: 2 });
	game.progress.belt.selected = "stone";
	game.progress.belt.stones = 0;
	expect(viewOf(game, DEFAULT_LOOK)).toMatchObject({ item: "stone", count: 0, charge: null });
	Object.assign(game.progress.belt, { mana: 2, selected: "mana" });
	expect(viewOf(game, DEFAULT_LOOK)).toMatchObject({ item: "mana", count: 2 });
});

test("each spell the character knows has its place, and the free ones have nothing", () => {
	let game = startGame(1);
	learnSpell(game.progress.magic, "fireball");

	expect(viewOf(game, DEFAULT_LOOK).spells).toEqual([
		expect.objectContaining({ spell: "fireball" }),
		null,
		null,
	]);
});

test("each hand shows what it holds, and a weapon for two hands is in both", () => {
	let game = startGame(1);
	let { gear } = game.progress;
	expect(viewOf(game, DEFAULT_LOOK)).toMatchObject({
		right: { type: "weapon", weapon: "long-sword" },
		left: { type: "shield" },
	});
	gear.left = null;
	expect(viewOf(game, DEFAULT_LOOK).left).toBeNull();
	gear.right = plainWeapon("bow", "wood", "bow");
	expect(viewOf(game, DEFAULT_LOOK)).toMatchObject({
		right: { weapon: "bow" },
		left: { weapon: "bow" },
	});
	gear.right = null;
	expect(viewOf(game, DEFAULT_LOOK).right).toEqual({ type: "fist" });
});

test("the button of the guard stays for Gleipnir, which strikes with the other one only", () => {
	let game = startGame(1);
	let right = { ...plainWeapon("wraps", "iron", "cestus"), unique: "gleipnir" } as const;
	Object.assign(game.progress.gear, { right, left: null });

	expect(viewOf(game, DEFAULT_LOOK).left).toMatchObject({ weapon: "cestus" });
});

test("the button of a shield is off on an animal, where it hangs on the back", () => {
	let game = arena({ left: plainShield("shield", "iron") });
	game.cheat({ kind: "lasting", cheat: "mount", isOn: true });
	hold(game, {}, 0.05);
	expect(viewOf(game, DEFAULT_LOOK).left).toMatchObject({ type: "shield" });
	press(game, "dodge", 0.1);
	expect(viewOf(game, DEFAULT_LOOK).left).toBeNull();
});

test("the roll shows the animal while it would get the character on or off", () => {
	let game = arena({});
	game.cheat({ kind: "lasting", cheat: "mount", isOn: true });
	hold(game, {}, 0.05);
	expect(useOf(game)).toBe("mount-capybara");
	press(game, "dodge", 0.1);
	expect(useOf(game)).toBe("alight-capybara");
	hold(game, { move: { x: 1, y: 0 } }, 0.1);
	expect(useOf(game)).toBe("dodge");
	hold(game, {}, 0.1);
	game.room.foes = [dummy(1, 90)];
	expect(useOf(game)).toBe("dodge");
});
