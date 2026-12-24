/**
 * Checks that the player knows everything about each hand before choosing: what it holds, what else
 * comes off, and where that goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Item, Progress } from "~/app/services/game/types";

import { Game } from "~/app/services/game/engine";
import { plainArmor, plainShield, plainWeapon } from "~/app/services/game/gear";

import { handChoices, handOf } from "./hand-choice";
import { translatorFor } from "./language";

const t = translatorFor("en");

/** A character with a sword in the right hand and a shield in the left one, and an item in the bag. */
function withItem(item: Item): Progress {
	let { progress } = new Game(7);
	progress.gear.right = plainWeapon("sword", "iron", "long-sword");
	progress.gear.left = plainShield("shield", "wood");
	progress.bag.items = [item];
	return progress;
}

test("each hand tells what it holds, the left one first", () => {
	let knife = plainWeapon("knife", "iron", "dagger");
	let choices = handChoices(t, withItem(knife), knife);

	expect(choices.map(({ hand, text }) => [hand, text])).toEqual([
		["left", "Left hand"],
		["right", "Right hand"],
	]);
	expect(choices[0]!.holds).toMatch(/shield/i);
	expect(choices[1]!.holds).toMatch(/sword/i);
	expect(choices.map(({ also, reason }) => [also, reason])).toEqual([
		["", null],
		["", null],
	]);
});

test("a second shield says that the first one comes off the other hand, and where it goes", () => {
	let spare = plainShield("spare", "steel");
	let progress = withItem(spare);

	expect(handChoices(t, progress, spare).map(({ also }) => also !== "")).toEqual([false, true]);
	expect(handChoices(t, progress, spare)[1]!.also).toMatch(/bag too: .*shield/i);
	expect(handChoices(t, progress, spare, "chest")[1]!.also).toMatch(/chest too/);
});

test("a weapon for both hands is in the two, and what takes no hand has no choice", () => {
	let spare = plainShield("spare", "steel");
	let progress = withItem(spare);
	progress.gear.right = plainWeapon("big", "iron", "hammer");
	progress.gear.left = null;
	let cap = plainArmor("cap", "iron", "head");

	let [left, right] = handChoices(t, progress, spare);
	expect(left!.holds).toBe(right!.holds);
	expect(handChoices(t, progress, cap)).toEqual([]);
	expect(handOf(progress, progress.gear.right)).toBeNull();
	expect(handOf(withItem(cap), plainShield("shield", "wood"))).toBe("left");
});
