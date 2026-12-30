/**
 * Pieces that break, played through the engine: which ones are lost, which stay to be mended, and how a
 * broken one is of no use until a smith mends it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { Equipment, Gear, Slot } from "./types";

import { Game } from "./engine";
import {
	armorShares,
	guardOf,
	gripOf,
	plainArmor,
	plainShield,
	plainWeapon,
	propertiesOnAnswer,
	protectionOf,
	shieldHand,
	startingGear,
	twoHanderOf,
	weaponsOf,
} from "./gear";
import { isBroken } from "./items";
import { inUse } from "./named/using";
import { wearDown } from "./strikes";
import { repairItem } from "./trade";
import { guardHand, heldIn } from "./weapons/hands";

/** A game down on the first floor with a piece in a slot, about to break. */
function wearing(item: Equipment, slot: Slot): Game {
	let progress = readyProgress();
	progress.gear = { ...progress.gear, [slot]: { ...item, condition: 0.01 } } as Gear;
	let game = new Game(3, progress);
	game.travelTo(1);
	game.takeEvents();
	return game;
}

describe("a piece that wears out", () => {
	test.each(["common", "uncommon", "rare"] as const)("%s is lost for good", (rarity) => {
		let game = wearing({ ...plainWeapon("one", "iron", "long-sword"), rarity }, "right");
		wearDown(game, "right", 1);
		expect(game.progress.gear.right).toBeNull();
		expect(game.takeEvents()).toContainEqual(expect.objectContaining({ kind: "lost" }));
	});

	test.each(["epic", "legendary"] as const)("%s stays where it was, broken", (rarity) => {
		let game = wearing({ ...plainWeapon("one", "iron", "long-sword"), rarity }, "right");
		wearDown(game, "right", 1);
		let piece = game.progress.gear.right!;
		expect(piece).toMatchObject({ id: "one", condition: 0 });
		expect(isBroken(piece)).toBe(true);
		wearDown(game, "right", 1);
		let events = game.takeEvents().filter(({ kind }) => kind === "lost");
		expect(events).toHaveLength(1);
		expect(events[0]).toMatchObject({ item: { id: "one", condition: 0 } });
	});
});

describe("while it is broken", () => {
	test("a weapon leaves the fists, for one hand and for both", () => {
		let sword = {
			...plainWeapon("one", "iron", "long-sword"),
			rarity: "epic",
			condition: 0,
		} as const;
		let great = {
			...plainWeapon("two", "iron", "heavy-sword"),
			rarity: "epic",
			condition: 0,
		} as const;
		let one = { ...startingGear(), right: sword };
		expect(weaponsOf(one)).toEqual([]);
		expect(heldIn(one, "right")).toMatchObject({ weapon: "fists", item: null });
		let both = { ...startingGear(), right: great, left: null };
		expect(twoHanderOf(both)).toBeNull();
		expect(gripOf(both)).toBe(great);
		expect(heldIn(both, "right")).toMatchObject({ weapon: "fists" });
	});

	test("a shield stops nothing and armor protects from nothing", () => {
		let properties = [{ effect: "burn", amount: 1 }] as const;
		let state = { rarity: "epic", condition: 0, properties: [...properties] } as const;
		let gear: Gear = {
			...startingGear(),
			left: { ...plainShield("shield", "iron"), ...state, properties: [...properties] },
			body: { ...plainArmor("body", "iron", "body"), ...state, properties: [...properties] },
		};
		expect(guardOf(gear).condition).toBe(0);
		expect(shieldHand(gear)).toBeNull();
		expect(guardHand(gear)).toBeNull();
		expect(armorShares(gear)).toEqual([]);
		expect(protectionOf(gear)).toEqual({ protection: 0, condition: 0 });
		expect(propertiesOnAnswer(gear)).toEqual([]);
	});

	test("its own power stops, and comes back with a mend", () => {
		let gram = {
			...plainWeapon("gram", "steel", "long-sword"),
			unique: "gram",
			rarity: "legendary",
			condition: 0,
		} as const;
		let gear: Gear = { ...startingGear(), right: { ...gram } };
		expect(inUse(gear)).toEqual([]);
		gear.right!.condition = 1;
		expect(inUse(gear)).toHaveLength(1);
	});

	test("a lasting piece works whatever its condition says", () => {
		let gear: Gear = {
			...startingGear(),
			right: { ...plainWeapon("one", "steel", "long-sword"), rarity: "mythic", condition: 0 },
		};
		expect(weaponsOf(gear)).toHaveLength(1);
	});

	test("the fire of a camp leaves it broken, and mends the rest", () => {
		let state = { rarity: "epic" as const, condition: 0 };
		let game = wearing(plainArmor("boots", "iron", "feet"), "feet");
		game.progress.gear.body = { ...plainArmor("body", "iron", "body"), ...state };
		game.room.foes = [];
		game.room.fixtures = [{ kind: "campfire", x: game.hero.x, y: game.hero.y }];
		let idle = {
			move: { x: 0, y: 0 },
			right: false,
			left: false,
			dodge: false,
			item: false,
			run: false,
		};
		game.step(idle);
		game.step({ ...idle, dodge: true });
		expect(game.progress.gear.body.condition).toBe(0);
		expect(game.progress.gear.feet!.condition).toBeGreaterThan(0.01);
	});

	test("a smith leaves it as new, for coins", () => {
		let sword = { ...plainWeapon("one", "iron", "long-sword"), rarity: "epic" as const };
		let progress = wearing(sword, "right").progress;
		progress.gear.right!.condition = 0;
		progress.coins = 100_000;
		expect(repairItem(progress, "one").status).toBe("success");
		expect(progress.gear.right!.condition).toBe(1);
		expect(progress.coins).toBeLessThan(100_000);
	});
});
