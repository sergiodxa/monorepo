/**
 * A commission takes parts, coins and days, and gives the piece that was asked for. Artisans learn from the
 * ones they receive, and nothing they make can be sold for more than it cost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { RARITY, SHOP_PAYS } from "../balance";
import { effectsFor } from "../loot";
import { worthOf } from "../prices";

import type { CommissionRequest } from "./state";

import {
	artisanFor,
	collectOrder,
	commission,
	commissionPrice,
	loyaltyOf,
	makeOrder,
	masteryOf,
	partsNeeded,
} from "./artisans";
import { tripEarnings } from "./expedition";
import { newEconomy } from "./state";
import { accountWith, done, reasonOf } from "./test-accounts";

/** A steel sword with one property, the player's own choice. */
const SWORD: CommissionRequest = {
	piece: { type: "weapon", weapon: "long-sword" },
	material: "steel",
	level: 5,
	properties: 1,
	chosen: ["burn"],
};

/** More parts of each kind than any commission takes. */
const PLENTY = { wing: 99, bone: 99, fang: 99, hide: 99, ear: 99 };

/** A rich character whose smith has received some commissions. */
function known(received: number) {
	let { artisans } = newEconomy();
	let smith = { received, order: null };
	return accountWith({ coins: 1_000_000, economy: { artisans: { ...artisans, smith } } });
}

describe("ordering", () => {
	test("is paid at once, takes its parts and is ready some days later", () => {
		let account = known(0);
		let { account: next, coins, parts, ready } = done(commission(account, SWORD, PLENTY));
		expect(coins).toBe(commissionPrice(account, SWORD));
		expect(parts).toEqual({ bone: 3, fang: 2 });
		expect(ready).toBe(13);
		expect(next.economy.artisans.smith.received).toBe(1);
		expect(reasonOf(collectOrder(next, 1, "smith"))).toBe("unfinished");
		let { account: after, item } = done(collectOrder({ ...next, day: 13 }, 1, "smith"));
		expect(item).toMatchObject({
			type: "weapon",
			weapon: "long-sword",
			material: "steel",
			level: 5,
			rarity: "uncommon",
			condition: 1,
			properties: [{ effect: "burn" }],
		});
		expect(reasonOf(collectOrder(after, 1, "smith"))).toBe("nothing");
	});

	test("one at a time for each artisan", () => {
		let next = done(commission(known(0), SWORD, PLENTY)).account;
		expect(reasonOf(commission(next, SWORD, PLENTY))).toBe("busy");
		let ring: CommissionRequest = {
			...SWORD,
			piece: { type: "accessory", shape: "ring" },
			material: null,
		};
		expect(artisanFor(ring.piece)).toBe("jeweler");
		expect(reasonOf(commission(next, ring, PLENTY))).toBe(null);
	});

	test.each<[string, Partial<CommissionRequest>]>([
		["skill", { properties: 2 }],
		["level", { level: 6 }],
		["level", { level: 0 }],
		["material", { material: "leather" }],
		["material", { material: null }],
		["skill", { material: "orichalcum" }],
		["nothing", { chosen: ["bounce"] }],
		["nothing", { chosen: ["burn", "stun"] }],
		["nothing", { properties: 0.5, chosen: [] }],
	])("fails with %s for %j", (reason, change) => {
		expect(reasonOf(commission(known(0), { ...SWORD, ...change }, PLENTY))).toBe(reason);
	});

	test("fails without the parts or the coins", () => {
		expect(reasonOf(commission(known(0), SWORD, { ...PLENTY, fang: 1 }))).toBe("parts");
		expect(reasonOf(commission(accountWith(), SWORD, PLENTY))).toBe("no-coins");
	});

	test("asks for more parts for what is chosen than for what is left to the artisan", () => {
		expect(partsNeeded({ ...SWORD, properties: 5, chosen: ["burn", "stun"] })).toEqual({
			bone: 8,
			fang: 2,
		});
	});
});

describe("an artisan", () => {
	test("learns only from commissions, up to five properties", () => {
		let mastery = [0, 1, 2, 4, 7, 11, 50].map((n) => masteryOf(known(n).economy, "smith"));
		expect(mastery).toEqual([1, 1, 2, 3, 4, 5, 5]);
		expect(masteryOf(known(50).economy, "armorer")).toBe(1);
		let request: CommissionRequest = { ...SWORD, material: "orichalcum", properties: 3 };
		expect(reasonOf(commission(known(4), request, PLENTY))).toBe(null);
	});

	test("asks less from a loyal customer, up to a limit", () => {
		let prices = [0, 3, 7, 50].map((n) => commissionPrice(known(n), SWORD));
		expect(prices).toEqual([...prices].sort((a, b) => b - a));
		expect(loyaltyOf(known(50).economy, "smith")).toBe(0.8);
	});

	test("makes the same piece for the same order, with what was chosen and nothing twice", () => {
		let request: CommissionRequest = { ...SWORD, properties: 5, chosen: ["stun", "burn"] };
		let item = makeOrder(3, "smith-order-1", request);
		expect(makeOrder(3, "smith-order-1", request)).toEqual(item);
		let effects = item.properties.map(({ effect }) => effect);
		expect(effects.slice(0, 2)).toEqual(["stun", "burn"]);
		expect(new Set(effects).size).toBe(5);
		expect(effects.every((effect) => effectsFor(request.piece).includes(effect))).toBe(true);
		expect(item.rarity).toBe("epic");
	});

	test.each([0, 1, 2, 3, 4, 5])(
		"gives %i properties the rarity the dungeon would",
		(properties) => {
			let { rarity } = makeOrder(1, "a", { ...SWORD, properties, chosen: [] });
			let { from, to } = RARITY[rarity].properties;
			expect(properties).toBeGreaterThanOrEqual(from);
			expect(properties).toBeLessThanOrEqual(to);
		},
	);

	test("asks for a few trips at least, even for a plain material", () => {
		let request: CommissionRequest = { ...SWORD, material: "iron", level: 15 };
		let trips = commissionPrice({ ...known(0), deepest: 15 }, request) / tripEarnings(15);
		expect(trips).toBeCloseTo(3.2, 1);
	});

	test("never makes something that sells for more than it cost", () => {
		let best = { ...known(50), reputation: 100, deepest: 60 };
		for (let material of ["iron", "steel", "orichalcum"] as const) {
			let request: CommissionRequest = { ...SWORD, material, level: 60, properties: 5 };
			let worth = worthOf(makeOrder(1, "a", request)) * SHOP_PAYS.excellent;
			expect(commissionPrice(best, request)).toBeGreaterThan(worth);
		}
	});
});
