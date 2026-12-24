/**
 * What the player can do with the things they carry and store, and that nothing is lost on the way: each
 * change is kept at once in town, and what cannot be done says why.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { success } from "@sdxc/result";
import { describe, expect, test, vi } from "vitest";

import type { Item, Progress } from "~/app/services/game/types";

import { Game } from "~/app/services/game/engine";
import { plainArmor, plainShield, plainWeapon } from "~/app/services/game/gear";
import { createPart } from "~/app/services/game/items";

import type { Play } from "./play";

import { translatorFor } from "./language";

vi.doMock("./focus", () => ({ pointAt: () => {} }));

const { Belongings } = await import("./belongings");
const { Stash } = await import("./stash");

/** A page with only what these two need, and a character with some things in the bag. */
function pageWith(items: Item[], engine: { place?: string; isCalm?: boolean } = {}) {
	let progress: Progress = new Game(7).progress;
	progress.bag.items = items;
	let saved = vi.fn<() => void>();
	let page = {
		engine: { place: "town", isCalm: true, progress, dropItem: () => success(items[0]), ...engine },
		playthrough: { save: saved },
		sounds: { play: () => {} },
		t: translatorFor("en"),
		update: () => Promise.resolve(),
	} as unknown as Play;
	return { page, progress, saved };
}

describe("an item of the bag", () => {
	test("can be put on, with word of what the other hand puts away", () => {
		let { page, progress, saved } = pageWith([plainWeapon("big", "steel", "heavy-sword")]);
		let belongings = new Belongings(page);
		expect(belongings.choose("big")).toBe(true);

		let { actions, notes } = belongings.options;
		expect(actions[0]!.intent).toBe("equip");
		expect(notes.join(" ")).toContain("takes both hands");

		belongings.equip();
		expect(progress.gear.right?.id).toBe("big");
		expect(progress.gear.left).toBeNull();
		expect(progress.bag.items).toHaveLength(2);
		expect(saved).toHaveBeenCalledOnce();
	});

	test("goes in the hand the player chose, and what was there goes in the bag", () => {
		let { page, progress } = pageWith([plainWeapon("knife", "iron", "dagger")]);
		let before = progress.gear.left;
		let belongings = new Belongings(page);
		belongings.choose("knife");

		expect(belongings.options.hands.map(({ hand }) => hand)).toEqual(["left", "right"]);
		expect(belongings.options.actions.map(({ intent }) => intent)).not.toContain("equip");
		belongings.hold("left");
		expect(progress.gear.left?.id).toBe("knife");
		expect(progress.bag.items).toEqual([before]);
	});

	test("trades places with the other hand, even with the bag full", () => {
		let full = Array.from({ length: 12 }, (_, index) => plainArmor(`a${index}`, "iron", "feet"));
		let { page, progress } = pageWith(full);
		progress.gear.right = plainWeapon("sword", "iron", "long-sword");
		progress.gear.left = plainShield("shield", "wood");
		let belongings = new Belongings(page);
		belongings.choose("sword");

		let [choice] = belongings.options.hands;
		expect([choice!.hand, choice!.text]).toEqual(["left", "Move to the left hand"]);
		expect(choice!.also).toMatch(/to the right: .*shield/i);
		belongings.hold("left");
		expect([progress.gear.left.id, progress.gear.right.id]).toEqual(["sword", "shield"]);

		belongings.choose("sword");
		belongings.hold("left");
		expect([progress.gear.left.id, progress.gear.right.id]).toEqual(["sword", "shield"]);
		expect(progress.bag.items).toHaveLength(12);
	});

	test("armor goes in no hand", () => {
		let { page, progress } = pageWith([plainArmor("cap", "iron", "head")]);
		let belongings = new Belongings(page);
		belongings.choose("cap");
		belongings.hold("left");
		expect(progress.gear.head).toBeNull();
	});

	test("says why armor cannot be changed with foes near", () => {
		let { page } = pageWith([plainArmor("cap", "iron", "head")], { place: "floor", isCalm: false });
		let belongings = new Belongings(page);
		belongings.choose("cap");

		let { actions, notes } = belongings.options;
		expect(actions.map(({ intent }) => intent)).toEqual(["drop"]);
		expect(notes).toHaveLength(1);
	});

	test("is asked about before it is gone for good, and only there", () => {
		let town = new Belongings(pageWith([createPart("wing", 3)]).page);
		town.choose("part-wing");
		expect(town.options.actions.map(({ intent }) => intent)).toEqual(["drop-one", "drop"]);
		expect(town.drop(true)).toBe("asks");
		expect(town.discarded).toMatchObject({ count: 1 });

		let floor = new Belongings(pageWith([createPart("wing", 3)], { place: "floor" }).page);
		floor.choose("part-wing");
		expect(floor.drop(false)).toBe("done");
	});

	test("an empty place opens nothing", () => {
		let belongings = new Belongings(pageWith([]).page);
		expect(belongings.choose("slot:head")).toBe(false);
		expect(belongings.options.actions).toEqual([]);
	});
});

describe("the chest", () => {
	test("takes and gives back one item, everything, and the coins", () => {
		let things = [createPart("wing", 3), plainArmor("cap", "iron", "head")];
		let { page, progress, saved } = pageWith(things);
		progress.coins = 70;
		let stash = new Stash(page);

		stash.move("cap");
		expect(progress.chest.items.map(({ id }) => id)).toEqual(["cap"]);
		stash.moveAll("chest");
		expect(progress.bag.items).toEqual([]);
		stash.moveCoins("chest");
		expect([progress.coins, progress.chest.coins]).toEqual([0, 70]);
		stash.moveAll("bag");
		expect(progress.bag.items).toHaveLength(2);
		expect(saved).toHaveBeenCalledTimes(4);
	});

	test("puts something in a hand right from the chest, where what comes off stays", () => {
		let { page, progress, saved } = pageWith([]);
		let before = progress.gear.right;
		progress.chest.items = [plainWeapon("knife", "iron", "dagger")];
		let stash = new Stash(page);

		stash.hold("knife", "right");
		expect(progress.gear.right?.id).toBe("knife");
		expect(progress.chest.items).toEqual([before]);
		expect(stash.says()).toMatch(/right hand: .*dagger/i);
		expect(saved).toHaveBeenCalledOnce();
	});

	test("keeps in the chest what does not fit in the bag, and says so", () => {
		let full = Array.from({ length: 12 }, (_, index) => plainArmor(`a${index}`, "iron", "feet"));
		let { page, progress, saved } = pageWith(full);
		progress.chest.items = [plainArmor("more", "iron", "head")];
		let stash = new Stash(page);

		stash.move("more");
		expect(progress.chest.items).toHaveLength(1);
		expect(progress.bag.items).toHaveLength(12);
		expect(stash.says()).not.toBe("");
		expect(saved).not.toHaveBeenCalled();
	});
});
