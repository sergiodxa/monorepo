/**
 * Checks that the player knows everything about each hand before choosing: what it holds, what else
 * comes off, and where that goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Item, Progress } from "~/app/services/game/types";

import { plainArmor, plainFocus, plainShield, plainWeapon } from "~/app/services/game/gear";
import { FOCUS_KINDS } from "~/app/services/game/types";
import { startGame } from "~/app/test/game";

import { handChoices, handOf } from "./hand-choice";
import { handLine, sheetOf } from "./item-words";
import { translatorFor } from "./language";

const t = translatorFor("en");

/** A character with a sword in the right hand and a shield in the left one, and an item in the bag. */
function withItem(item: Item): Progress {
	let { progress } = startGame(7);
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

test("putting away an object says that spells get weaker, whatever takes its place", () => {
	let spare = plainShield("spare", "steel");
	let knife = plainWeapon("knife", "iron", "dagger");
	for (let item of [spare, knife]) {
		for (let object of FOCUS_KINDS) {
			let progress = withItem(item);
			progress.gear.right = plainWeapon("rod", "iron", "scepter");
			progress.gear.left = plainFocus("object", "wood", object);
			let [left] = handChoices(t, progress, item);
			expect(left!.worse, object).toMatch(/weaker spells/i);
			expect(left!.brief, object).toMatch(/weaker spells/i);
		}
	}
});

test("so does what takes the scepter's place, or both hands", () => {
	let spare = plainShield("spare", "steel");
	let progress = withItem(spare);
	progress.gear.right = plainWeapon("rod", "iron", "scepter");
	progress.gear.left = plainWeapon("knife", "iron", "dagger");
	expect(handChoices(t, progress, spare).map(({ worse }) => worse !== "")).toEqual([false, true]);

	progress.gear.right = plainWeapon("sword", "iron", "long-sword");
	progress.gear.left = plainFocus("object", "wood", "orb");
	let big = plainWeapon("big", "iron", "hammer");
	expect(sheetOf(t, progress.gear, big).worse).toMatch(/weaker spells/i);
});

test("a shield for an empty hand warns too when an object has to leave the other one", () => {
	let spare = plainShield("spare", "steel");
	let progress = withItem(spare);
	progress.gear.right = plainFocus("object", "wood", "orb");
	progress.gear.left = null;
	let [left] = handChoices(t, progress, spare);
	expect(left!.also).toMatch(/orb/i);
	expect(left!.worse).toMatch(/weaker spells/i);
	expect(handLine(t, left!)).toMatch(/free.*weaker spells/i);
});

test("an object says what it gives in the place of a shield", () => {
	let book = plainFocus("object", "wood", "book");
	let progress = withItem(book);
	expect(handChoices(t, progress, book)[0]!.better).toMatch(/stronger spells/i);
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
