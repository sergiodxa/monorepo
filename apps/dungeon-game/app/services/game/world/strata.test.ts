/**
 * The order of the strata, what each depth holds and how a playthrough from before them is told apart
 * from a new one, so the floors it had seen stay caves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { GODS } from "../types";

import { newWorld, oldWorld, settleWorld } from "./memory";
import {
	godOfCity,
	harshnessOf,
	hasBoss,
	hasSafeZone,
	isCity,
	nextStratum,
	strataOf,
	stratumOf,
	stratumOfStyle,
	styleSpan,
} from "./strata";
import { STRATA, STYLE_IDS, STYLES_OF } from "./types";

const SEEDS = Array.from({ length: 60 }, (_, index) => index + 1);

const FRESH = newWorld({ seed: 1, run: "a" });

describe("strataOf", () => {
	test("all five appear once, in an order the seed decides", () => {
		let orders = SEEDS.map((seed) => strataOf(seed, FRESH));

		for (let order of orders) expect([...order].sort()).toEqual([...STRATA].sort());
		expect(new Set(orders.map((order) => order[0]))).toEqual(new Set(STRATA));
		expect(strataOf(9, FRESH)).toEqual(strataOf(9, FRESH));
	});

	test("the caves come first for a playthrough that had seen them", () => {
		let world = settleWorld(oldWorld(), 4);

		for (let seed of SEEDS) {
			let order = strataOf(seed, world);
			expect(order[0]).toBe("caves");
			expect([...order].sort()).toEqual([...STRATA].sort());
		}
	});
});

describe("telling an old playthrough apart", () => {
	test("one saved without a memory of the dungeon charts the floors it had seen", () => {
		expect(settleWorld(oldWorld(), 8).charted).toBe(8);
	});

	test("one that started with strata charts none, however deep it goes", () => {
		expect(settleWorld(FRESH, 40).charted).toBe(0);
	});

	test("settling again, deeper, changes nothing", () => {
		let world = settleWorld(oldWorld(), 8);

		expect(settleWorld(world, 30)).toEqual(world);
	});

	test("one that had never gone down gets the order of the seed", () => {
		let world = settleWorld(oldWorld(), 0);

		for (let seed of SEEDS) expect(strataOf(seed, world)).toEqual(strataOf(seed, FRESH));
	});

	test("floors seen past the first stratum stay caves, and the rest follow the order", () => {
		let world = settleWorld(oldWorld(), 20);

		for (let seed of SEEDS) {
			expect(stratumOf(seed, 20, world).id).toBe("caves");
			expect(stratumOf(seed, 21, world).id).toBe(strataOf(seed, world)[1]);
			expect(nextStratum(seed, 3, world)).toEqual(stratumOf(seed, 21, world));
		}
	});
});

describe("the Abyss", () => {
	test("each stratum mixes two different rules, never the pair of the one before", () => {
		for (let seed of SEEDS) {
			let before = "";
			for (let floor of [76, 91, 106, 121, 136, 151]) {
				let { id, rules } = stratumOf(seed, floor, FRESH);
				let pair = [...rules].sort().join();

				expect(id).toBe("abyss");
				expect(new Set(rules).size).toBe(2);
				expect(pair).not.toBe(before);
				before = pair;
			}
		}
	});
});

describe("depth", () => {
	test("a rule is barely felt on the first stratum, fully on floor 75 and a little more below", () => {
		let felt = Array.from({ length: 400 }, (_, index) => harshnessOf(index + 1));

		expect(felt[0]).toBeLessThan(0.05);
		expect(felt[14]).toBeLessThan(0.15);
		expect(felt[74]).toBe(1);
		expect(felt).toEqual([...felt].sort((one, other) => one - other));
		expect(felt.at(-1)).toBe(1.25);
	});

	test("safe zones, cities and bosses keep their floors, and 75 is no city", () => {
		let floors = Array.from({ length: 105 }, (_, index) => index + 1);

		expect(floors.filter(isCity)).toEqual([15, 30, 45, 60, 90, 105]);
		expect(floors.filter(hasBoss)).toEqual([14, 29, 44, 59, 74, 89, 104]);
		expect(floors.filter(hasSafeZone).slice(0, 6)).toEqual([5, 10, 20, 25, 35, 40]);
	});

	test.each([3, 9, 10])(
		"two cities in a row never share a god, and all of the %i have some",
		(known) => {
			let gods = new Set<string>();
			for (let seed of SEEDS) {
				let row = [15, 30, 45, 60, 90, 105, 120].map((floor) =>
					godOfCity(seed, floor, { gods: known }),
				);
				for (let [index, god] of row.entries()) {
					gods.add(god);
					expect(god).not.toBe(row[index + 1]);
				}
			}

			expect([...gods].sort()).toEqual(GODS.slice(0, known).sort());
		},
	);
});

describe("styles", () => {
	test("each stratum has its three in order, five floors each", () => {
		for (let seed of SEEDS) {
			for (let index of [0, 3]) {
				let id = strataOf(seed, FRESH)[index]!;
				let styles = Array.from(
					{ length: 15 },
					(_, floor) => stratumOf(seed, index * 15 + floor + 1, FRESH).style,
				);
				expect(styles).toEqual(STYLES_OF[id].flatMap((style) => Array(5).fill(style)));
			}
		}
	});

	test("a floor charted as caves stays as it was", () => {
		let world = { ...FRESH, charted: 12 };

		expect(stratumOf(7, 8, world).style).toBe("caves");
		expect(stratumOf(7, 12, world).style).toBe("caves");
	});

	test("the Abyss changes every five floors to another of its two rules", () => {
		for (let seed of SEEDS) {
			let before = stratumOf(seed, 75, FRESH).style;
			for (let from = 76; from <= 136; from += 5) {
				let { rules, style } = stratumOf(seed, from, FRESH);
				expect(style).not.toBe(before);
				expect(rules).toContain(stratumOfStyle(style));
				expect(stratumOf(seed, from + 4, FRESH).style).toBe(style);
				expect(styleSpan(from + 2)).toEqual({ from, to: from + 4 });
				before = style;
			}
		}
	});

	test("over many games, every style of its two rules comes to the Abyss", () => {
		let met = new Set(SEEDS.map((seed) => stratumOf(seed, 76, FRESH).style));

		expect(met).toEqual(new Set(STYLE_IDS));
	});
});
