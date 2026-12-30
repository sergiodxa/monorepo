/**
 * What the character can carry and wear: which slots and hands each piece needs, what comes off when
 * another goes on, and that a refusal leaves everything where it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";
import { pieceNamed, wearing } from "../../test/named";

import type { ItemError } from "./inventory";
import type { Item, Progress } from "./types";

import { BAGS } from "./balance";
import { chestSlots } from "./economy/home";
import {
	isBurdened,
	otherHand,
	plainArmor,
	plainFocus,
	plainShield,
	plainWeapon,
	protectionOf,
} from "./gear";
import {
	canEquip,
	discardItem,
	equip,
	moveItem,
	storeCoins,
	swapHands,
	takeCoins,
	unequip,
} from "./inventory";
import { compareItems, createGems, HANDS } from "./items";

/** A new character with some items in the bag. */
function carrying(...items: Item[]): Progress {
	let progress = readyProgress();
	progress.bag.items = items;
	return progress;
}

/** Why something was refused, after checking that nothing changed. */
function refusal(progress: Progress, act: (progress: Progress) => Result<unknown, ItemError>) {
	let before = structuredClone(progress);
	let result = act(progress);
	expect(progress).toEqual(before);
	return isFailure(result) ? result.error.reason : null;
}

/** The ids of what is in the bag. */
function inBag({ bag }: Progress): string[] {
	return bag.items.map(({ id }) => id);
}

/** The weapons for one hand. */
const ONE_HANDED = [
	"long-sword",
	"short-sword",
	"dagger",
	"spear",
	"scepter",
	"trident",
	"sling",
	"chakram",
] as const;

describe("wearing", () => {
	test("puts a piece in its slot and what was there in its place", () => {
		let progress = carrying(plainWeapon("spear", "steel", "spear"));
		equip(progress, "spear", { hand: "right" });

		expect(progress.gear.right?.id).toBe("spear");
		expect(progress.gear.left?.id).toBe("start-shield");
		expect(inBag(progress)).toEqual(["start-weapon"]);
	});

	test("a weapon for two hands puts the shield away, and a shield puts such a weapon away", () => {
		let progress = carrying(plainWeapon("hammer", "iron", "hammer"));
		equip(progress, "hammer");
		expect(progress.gear).toMatchObject({ right: { id: "hammer" }, left: null });
		expect(inBag(progress)).toEqual(["start-weapon", "start-shield"]);

		equip(progress, "start-shield", { hand: "left" });
		expect(progress.gear).toMatchObject({ right: null, left: { id: "start-shield" } });
		expect(inBag(progress)).toEqual(["start-weapon", "hammer"]);
	});

	test.each(ONE_HANDED)("a %s goes in either hand, beside a short weapon", (kind) => {
		for (let hand of HANDS) {
			let progress = carrying(
				plainWeapon("one", "iron", kind),
				plainWeapon("other", "iron", "dagger"),
			);
			equip(progress, "one", { hand });
			equip(progress, "other", { hand: otherHand(hand) });

			expect(progress.gear[hand]?.id).toBe("one");
			expect(progress.gear[otherHand(hand)]?.id).toBe("other");
		}
	});

	test("what goes in either hand waits for the player to choose one", () => {
		let progress = carrying(
			plainWeapon("dagger", "iron", "dagger"),
			plainShield("shield", "iron"),
			plainWeapon("cestus", "leather", "cestus"),
		);
		let before = structuredClone(progress);

		for (let id of ["dagger", "shield"]) {
			expect(
				refusal(progress, (it) => equip(it, id)),
				id,
			).toBe("hand");
			expect(canEquip(progress, id), id).toBe("hand");
			expect(canEquip(progress, id, { hand: "left" }), id).toBeNull();
		}
		expect(progress).toEqual(before);
		expect(refusal(progress, (it) => equip(it, "cestus", { hand: "left" }))).toBe("slot");
		equip(progress, "cestus");
		expect(progress.gear).toMatchObject({ right: { id: "cestus" }, left: null });
	});

	test("a second shield takes the place of the first, in either hand", () => {
		for (let hand of HANDS) {
			let progress = carrying(plainShield("second", "iron"));
			progress.gear.right = null;
			progress.gear.left = null;
			progress.gear[otherHand(hand)] = plainShield("first", "wood");
			equip(progress, "second", { hand });

			expect(progress.gear[hand]?.id).toBe("second");
			expect(progress.gear[otherHand(hand)]).toBeNull();
			expect(inBag(progress)).toEqual(["first"]);
		}
	});

	test.each([
		["long-sword", "long-sword"],
		["long-sword", "spear"],
		["spear", "long-sword"],
	] as const)("a %s puts away the %s of the other hand", (kind, held) => {
		for (let hand of HANDS) {
			let progress = carrying(plainWeapon("second", "iron", kind));
			progress.gear = {
				...progress.gear,
				[hand]: null,
				[otherHand(hand)]: plainWeapon("first", "iron", held),
			};
			equip(progress, "second", { hand });

			expect(progress.gear[hand]?.id).toBe("second");
			expect(progress.gear[otherHand(hand)]).toBeNull();
			expect(inBag(progress)).toEqual(["first"]);
		}
	});

	test("what the hands hold changes sides with a full bag, and a weapon for both stays", () => {
		let parts = Array.from({ length: BAGS.basic.slots }, (_, i) =>
			plainArmor(`feet-${i}`, "iron", "feet"),
		);
		let progress = carrying(...parts);
		swapHands(progress);
		expect(progress.gear).toMatchObject({
			right: { id: "start-shield" },
			left: { id: "start-weapon" },
		});
		progress.gear.right = null;
		swapHands(progress);
		expect(progress.gear).toMatchObject({ right: { id: "start-weapon" }, left: null });
		expect(progress.bag.items).toEqual(parts);

		progress.gear.right = plainWeapon("hammer", "iron", "hammer");
		expect(refusal(progress, swapHands)).toBe("slot");
		progress.gear.right = null;
		expect(refusal(progress, swapHands)).toBe("missing");
	});

	test("an object for spells goes beside any weapon for one hand, in the place of a shield", () => {
		for (let kind of ONE_HANDED) {
			let skull = plainFocus("skull", "wood", "skull");
			let progress = carrying(plainShield("shield", "iron"), skull);
			progress.gear = { ...progress.gear, right: plainWeapon("own", "iron", kind), left: null };
			equip(progress, "shield", { hand: "left" });
			equip(progress, "skull", { hand: "left" });
			expect([progress.gear.right?.id, progress.gear.left?.id]).toEqual(["own", "skull"]);
			expect(inBag(progress)).toEqual(["shield"]);
		}
	});

	test("an object for spells puts a weapon for two hands, another object and a shield away", () => {
		for (let other of [
			plainWeapon("other", "wood", "staff"),
			plainFocus("other", "wood", "book"),
			plainShield("other", "iron"),
		]) {
			let progress = carrying(plainFocus("orb", "wood", "orb"));
			progress.gear = { ...progress.gear, right: other, left: null };
			equip(progress, "orb", { hand: "left" });
			expect([progress.gear.right, progress.gear.left?.id]).toEqual([null, "orb"]);
			expect(inBag(progress)).toEqual(["other"]);
		}
	});

	test("something for either hand puts a weapon for both away", () => {
		for (let hand of HANDS) {
			let progress = carrying(plainWeapon("dagger", "iron", "dagger"));
			progress.gear.right = plainWeapon("hammer", "iron", "hammer");
			progress.gear.left = null;
			equip(progress, "dagger", { hand });

			expect(progress.gear[hand]?.id).toBe("dagger");
			expect(progress.gear[otherHand(hand)]).toBeNull();
			expect(inBag(progress)).toEqual(["hammer"]);
		}
	});

	test("armor waits until no foe is awake, and weapons do not", () => {
		let progress = carrying(
			plainArmor("helmet", "iron", "head"),
			plainWeapon("bow", "wood", "bow"),
		);
		expect(refusal(progress, (it) => equip(it, "helmet", { isCalm: false }))).toBe("danger");
		expect(refusal(progress, (it) => unequip(it, "body", { isCalm: false }))).toBe("danger");
		equip(progress, "bow", { isCalm: false });

		expect(progress.gear.right?.id).toBe("bow");
	});

	test("a full bag still lets one piece take the place of another, but not of two", () => {
		let parts = Array.from({ length: BAGS.basic.slots - 2 }, (_, i) =>
			plainArmor(`feet-${i}`, "iron", "feet"),
		);
		let progress = carrying(
			plainWeapon("hammer", "iron", "hammer"),
			plainWeapon("spear", "iron", "spear"),
			...parts,
		);
		expect(refusal(progress, (it) => equip(it, "hammer"))).toBe("full");
		expect(refusal(progress, (it) => unequip(it, "body"))).toBe("full");
		equip(progress, "spear", { hand: "right" });

		expect(progress.gear.right?.id).toBe("spear");
		expect(progress.bag.items).toHaveLength(BAGS.basic.slots);
	});

	test("gems, and what is not there, cannot be worn", () => {
		let progress = carrying(createGems());

		expect(refusal(progress, (it) => equip(it, "gem"))).toBe("slot");
		expect(refusal(progress, (it) => equip(it, "nothing"))).toBe("missing");
		expect(refusal(progress, (it) => unequip(it, "head"))).toBe("missing");
	});
});

describe("armor", () => {
	test("is heavy from the second heavy piece", () => {
		let { gear } = readyProgress();
		let heavy = (["body", "head", "feet"] as const).map((slot) => {
			gear[slot] = plainArmor(slot, "steel", slot);
			return isBurdened(gear);
		});

		expect(heavy).toEqual([false, true, true]);
	});

	test("every piece adds what it stops, and counts for as much of what is left", () => {
		let { gear } = readyProgress();
		let alone = protectionOf(gear);
		gear.head = { ...plainArmor("head", "leather", "head"), condition: 0.001 };
		let both = protectionOf(gear);

		expect(both.protection).toBeCloseTo(alone.protection * 1.2);
		expect(both.condition).toBeCloseTo(1 / 1.2);
	});
});

describe("the bag and the chest", () => {
	test("what comes off for a piece of the Collection still needs a slot of a full chest", () => {
		let progress = carrying();
		progress.economy.home = "mansion";
		progress.gear.right = plainWeapon("worn", "iron", "long-sword");
		progress.gear.left = null;
		progress.chest.items = Array.from({ length: chestSlots(progress.economy) }, (_, index) =>
			plainShield(`kept-${index}`, "wood"),
		);
		progress.chest.items.push(pieceNamed("gram"));
		expect(refusal(progress, (it) => equip(it, "gram", { hand: "right" }))).toBe("full");

		progress.gear = { ...progress.gear, ...wearing(pieceNamed("excalibur")) };
		expect(isFailure(equip(progress, "gram", { hand: "right" }))).toBe(false);
		expect(progress.chest.items.at(-1)?.id).toBe("excalibur");
	});

	test("move things both ways, and gems in one stack", () => {
		let progress = carrying(createGems(5), plainShield("shield", "iron"));
		moveItem(progress, "gem", "chest", 2);
		moveItem(progress, "gem", "chest", 1);
		moveItem(progress, "shield", "chest");

		expect(progress.bag.items).toEqual([createGems(2)]);
		expect(progress.chest.items.map(({ id }) => id)).toEqual(["gem", "shield"]);
		expect(progress.chest.items[0]).toMatchObject({ count: 3 });
		moveItem(progress, "gem", "bag");
		expect(progress.bag.items).toEqual([createGems(5)]);
	});

	test("a full chest takes no more, except gems when it has some", () => {
		let progress = carrying(createGems(), plainShield("shield", "iron"));
		progress.chest.items = [createGems()];
		for (let i = 1; i < chestSlots(progress.economy); i++) {
			progress.chest.items.push(plainShield(`kept-${i}`, "wood"));
		}
		expect(refusal(progress, (it) => moveItem(it, "shield", "chest"))).toBe("full");
		moveItem(progress, "gem", "chest");

		expect(inBag(progress)).toEqual(["shield"]);
	});

	test("coins go in and out of the chest up to what there is, and an item let go is gone", () => {
		let progress = carrying(plainShield("shield", "iron"));
		progress.coins = 80;
		expect([storeCoins(progress, 50), storeCoins(progress, 50)]).toEqual([50, 30]);
		expect([takeCoins(progress, -5), takeCoins(progress, 500)]).toEqual([0, 80]);
		discardItem(progress, "shield");

		expect(progress).toMatchObject({ coins: 80, bag: { items: [] }, chest: { coins: 0 } });
	});
});

test("comparing says which way each number is better", () => {
	let sword = plainWeapon("a", "iron", "long-sword");
	let better = compareItems(sword, plainWeapon("b", "steel", "long-sword"));
	let quicker = compareItems(sword, plainWeapon("c", "iron", "dagger"));
	let of = (list: typeof better, stat: string) => list.find((one) => one.stat === stat)?.isBetter;

	expect([of(better, "power"), of(better, "speed")]).toEqual([true, null]);
	expect([of(quicker, "power"), of(quicker, "speed")]).toEqual([false, true]);
	expect([of(quicker, "stamina"), of(quicker, "reach")]).toEqual([true, false]);
	expect(compareItems(null, sword).every(({ from }) => from === 0)).toBe(true);
});
