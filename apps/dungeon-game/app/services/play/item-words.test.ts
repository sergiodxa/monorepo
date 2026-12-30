/**
 * An item reads the same everywhere: what changes with it is told in words, against the piece it would
 * replace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Item, Property } from "~/app/services/game/types";

import { plainArmor, plainWeapon, startingGear } from "~/app/services/game/gear";
import { createGems, createPart } from "~/app/services/game/items";
import { readyProgress } from "~/app/test/game";
import { pieceNamed } from "~/app/test/named";

import { changesOf, noteOf, priceWords, propertiesOf, sheetOf } from "./item-words";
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
		/^Rare\. Takes both hands\. On its own hits: Fire\./,
	);
	expect(noteOf(t, sheetOf(t, gear, rare as never))).not.toMatch(/\d/);
	expect(sheetOf(t, gear, createPart("wing", 4)).rarity).toBeNull();
});

test("the state of a mythic piece is not told, since it never changes", () => {
	let sword = plainWeapon("sword", "steel", "long-sword");
	expect(sheetOf(t, startingGear(), sword).condition).toBe(1);
	expect(sheetOf(t, startingGear(), { ...sword, rarity: "mythic" }).condition).toBeNull();
});

describe("both prices of an item", () => {
	let progress = readyProgress();
	let whole = plainWeapon("sword", "steel", "long-sword");

	test("say why a worn piece and a mended one sell for less, and nothing more of a new one", () => {
		let say = (item: Item) => priceWords(t, progress, item, { pays: "sell" })!;
		expect(say(whole)).toEqual({ both: "Costs 4,000 and sells for 846.", wear: "" });
		expect(say({ ...whole, condition: 0.5 })).toEqual({
			both: "Costs 2,000 and sells for 423.",
			wear: "The wear brings both down: whole, it sells for 846.",
		});
		expect(say({ ...whole, mendedFrom: 0.5 }).wear).toMatch(/mended.*846/);
	});

	test("follow the place, and leave out the parts, which nobody sells", () => {
		let below = priceWords(t, progress, whole, { pays: "sell", rate: 1.5 })!;
		expect(below.both).toBe("Costs 6,000 and sells for 846.");
		expect(priceWords(t, progress, createPart("bone", 2), { pays: "sell" })).toBeNull();
	});
});

test("a gift says that nobody buys it", () => {
	let gift = { ...plainArmor("cap", "iron", "head"), isGift: true };
	expect(noteOf(t, sheetOf(t, startingGear(), gift))).toMatch(/gift/);
});

test("a piece improved with gems says why it sells for what it did", () => {
	let progress = readyProgress();
	let plain = plainWeapon("blade", "steel", "long-sword");
	let before = { rarity: plain.rarity, level: plain.level };
	let better: Item = { ...plain, rarity: "epic", level: 9, before };

	expect(priceWords(t, progress, plain, { pays: "sell" })!.wear).toBe("");
	expect(priceWords(t, progress, better, { pays: "sell" })!.wear).toContain("before the gems");
	expect(priceWords(t, progress, createGems(2), { pays: "sell" })).toBeNull();
	expect(sheetOf(t, progress.gear, createGems(2))).toMatchObject({ name: "2 gems", rarity: null });
});

test("a spell object says in one line what its effects do, at half strength with one hand", () => {
	let properties: Property[] = [
		{ effect: "burn", amount: 1 },
		{ effect: "slow", amount: 1 },
	];
	let staff = { ...plainWeapon("staff", "wood", "staff"), properties };
	let { weapon: _, ...made } = staff;
	let tell = (item: Item) => noteOf(t, sheetOf(t, startingGear(), item));
	expect(tell({ ...made, type: "focus", focus: "orb" })).toContain(
		"On every spell, at half strength: Fire, Slowness.",
	);
	expect(tell(staff)).toContain("On every spell: Fire, Slowness.");
});

test("the helm of Fafnir tells its own power and that of its set", () => {
	let words = noteOf(t, sheetOf(t, startingGear(), pieceNamed("fafnir")));
	expect(words).toContain(t("belongings.uniques.fafnir"));
	expect(words).toContain(t("sets.gives.fafnir"));
	expect(noteOf(t, sheetOf(t, startingGear(), pieceNamed("typhon-body")))).toContain(
		t("sets.gives.typhon"),
	);
});

test("luck is told in a sentence of its own, since it goes with no attack", () => {
	let cap = plainArmor("cap", "iron", "head");
	let luck = { effect: "luck", amount: 0.04 } as const;
	let burn = { effect: "burn", amount: 3 } as const;

	expect(propertiesOf(t, { ...cap, properties: [luck, burn] })).toBe(
		"On whoever hits you up close: Fire. Luck: better finds.",
	);
	expect(propertiesOf(t, { ...cap, properties: [luck] })).toBe("Luck: better finds.");
	expect(propertiesOf(t, { ...cap, properties: [luck] }, { isBrief: true })).toBe("Luck.");
});
