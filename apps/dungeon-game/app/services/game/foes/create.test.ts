/**
 * What the floor, being strong and being rare give a foe: hits are worth the same
 * on deep floors as on the first ones for a character who has grown with them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { SPECIES as NAMES } from "../types";

import { isBoss } from "./bosses";
import { createFoe } from "./create";
import { protectionAt, toughnessAt } from "./depth";
import { toughnessOf } from "./state";

const HERE = { x: 100, y: 100 };

describe("depth", () => {
	test("each floor adds the same protection up to the end of the first stratum", () => {
		expect(protectionAt(1)).toBe(1);
		expect(protectionAt(3) - protectionAt(2)).toBeCloseTo(protectionAt(15) - protectionAt(14));
		expect(protectionAt(40)).toBe(protectionAt(15));
	});

	test("hits are worth less below it, and as they are above", () => {
		expect(toughnessAt(1)).toBe(1);
		expect(toughnessAt(15)).toBe(1);
		expect(toughnessAt(16)).toBeCloseTo(1.086);
		expect(toughnessOf(createFoe(1, "golem", HERE, { floor: 50 }))).toBe(toughnessAt(50));
	});
});

describe.each(NAMES)("%s", (species) => {
	let plain = createFoe(1, species, HERE, { floor: 8 });

	test("a strong one hits harder and resists more", () => {
		let strong = createFoe(1, species, HERE, { floor: 8, strong: true });

		expect(strong.might).toBeGreaterThan(plain.might);
		expect(strong.armor.protection).toBeGreaterThanOrEqual(plain.armor.protection);
		expect(strong.life).toBe(isBoss(species) ? plain.life : plain.life + 1);
	});

	test("a rare one fights as the rest", () => {
		let rare = createFoe(1, species, HERE, { floor: 8, rare: true });

		expect(rare).toMatchObject({ rare: true, might: plain.might, life: plain.life });
	});
});
