/**
 * A piece made to measure is what was asked for, with nothing twice, and always the same for the same order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { RARITY } from "../balance";
import { effectsFor } from "../loot";

import type { CommissionRequest } from "./state";

import { makeOrder } from "./orders";

/** A steel sword with one property, the player's own choice. */
const SWORD: CommissionRequest = {
	piece: { type: "weapon", weapon: "long-sword" },
	material: "steel",
	level: 5,
	properties: 1,
	chosen: ["burn"],
};

test("makes the same piece for the same order, with what was chosen and nothing twice", () => {
	let request: CommissionRequest = { ...SWORD, properties: 5, chosen: ["stun", "burn"] };
	let item = makeOrder(3, "smith-order-1", request);
	expect(makeOrder(3, "smith-order-1", request)).toEqual(item);
	expect(item).toMatchObject({ weapon: "long-sword", material: "steel", level: 5, condition: 1 });
	let effects = item.properties.map(({ effect }) => effect);
	expect(effects.slice(0, 2)).toEqual(["stun", "burn"]);
	expect(new Set(effects).size).toBe(5);
	expect(effects.every((effect) => effectsFor(request.piece).includes(effect))).toBe(true);
	expect(item.rarity).toBe("epic");
});

test.each([0, 1, 2, 3, 4, 5])("gives %i properties the rarity the dungeon would", (properties) => {
	let { rarity } = makeOrder(1, "a", { ...SWORD, properties, chosen: [] });
	let { from, to } = RARITY[rarity].properties;
	expect(properties).toBeGreaterThanOrEqual(from);
	expect(properties).toBeLessThanOrEqual(to);
});
