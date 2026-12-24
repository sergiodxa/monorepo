/**
 * An item reads the same everywhere: what changes with it is told in words, against the piece it would
 * replace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { plainArmor, plainWeapon, startingGear } from "~/app/services/game/gear";
import { createPart } from "~/app/services/game/items";

import { changesOf, noteOf, sheetOf } from "./item-words";
import { translatorFor } from "./language";

const t = translatorFor("en");

test("a better blade hits harder than the one worn", () => {
	let gear = startingGear();
	let sheet = sheetOf(t, gear, plainWeapon("new", "steel", "long-sword"));

	expect(changesOf(gear.right!, plainWeapon("new", "steel", "long-sword")).better).toContain(
		"power",
	);
	expect(sheet.hands.map(({ hand }) => hand)).toEqual(["left", "right"]);
	expect(sheet.hands[1]!.better).toMatch(/^↑ .*Hits harder/);
	expect(noteOf(t, sheet)).toMatch(/Left hand: .*shield.* Right hand: ↑ /i);
	expect(sheet.rarity).toEqual({ id: "common", name: "Common" });
});

test("the piece worn, and one just like it, say so", () => {
	let gear = startingGear();

	expect(sheetOf(t, gear, gear.right!)).toMatchObject({ better: "In your right hand.", hands: [] });
	let twin = sheetOf(t, gear, plainWeapon("twin", "iron", "long-sword"));
	expect(twin.hands[1]!.better).toMatch(/^Just like/);
});

test("an empty place has nothing to compare, and a shield is never compared with a dagger", () => {
	let gear = startingGear();
	let dagger = { ...gear, left: plainWeapon("knife", "iron", "dagger") };

	expect(sheetOf(t, gear, plainArmor("cap", "iron", "head")).better).toMatch(/nothing there/);
	let shield = { ...startingGear().left!, id: "spare" };
	expect(sheetOf(t, dagger, shield).hands[0]).toMatchObject({ better: "", worse: "" });
	expect(noteOf(t, sheetOf(t, { ...gear, left: null }, shield))).toContain("Left hand: free.");
});

test("weight, hands and properties are told, and never a number", () => {
	let gear = startingGear();
	let hammer = plainWeapon("hammer", "orichalcum", "hammer");
	let rare = { ...hammer, rarity: "rare", properties: [{ effect: "burn", amount: 3 }] } as const;

	expect(sheetOf(t, gear, plainArmor("plate", "steel", "body")).facts).toBe("Heavy.");
	expect(noteOf(t, sheetOf(t, gear, { ...rare, properties: [...rare.properties] }))).toMatch(
		/^Rare\. Takes both hands\. Fire\./,
	);
	expect(noteOf(t, sheetOf(t, gear, rare as never))).not.toMatch(/\d/);
	expect(sheetOf(t, gear, createPart("wing", 4)).rarity).toBeNull();
});
