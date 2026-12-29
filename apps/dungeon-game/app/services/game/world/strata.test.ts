/**
 * The order of the strata, what each depth holds and how a playthrough from before them is told apart
 * from a new one, so the floors it had seen stay caves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DRAGON_COLORS } from "../styles/dragons/colors";

import { newWorld, oldWorld, settleWorld } from "./memory";
import {
	harshnessOf,
	hasBoss,
	hasSafeZone,
	isCity,
	nextStratum,
	strataOf,
	stratumAt,
	stratumOf,
	stratumOfStyle,
	styleSpan,
} from "./strata";
import { LAIR_STYLE, STRATA, STYLE_IDS, STYLES_OF, wornIn } from "./types";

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
});

describe("styles", () => {
	test("each stratum has its styles in order, three floors each, and goes on in the one before one still being made", () => {
		for (let seed of SEEDS) {
			for (let index of [0, 3]) {
				let id = strataOf(seed, FRESH)[index]!;
				let styles = Array.from(
					{ length: 15 },
					(_, floor) => stratumOf(seed, index * 15 + floor + 1, FRESH).style,
				);
				let worn = STYLES_OF[id].map((_, run) => {
					let before = STYLES_OF[id].slice(0, run + 1);
					return before.filter((one) => wornIn(id).includes(one)).at(-1)!;
				});
				expect(styles).toEqual(worn.flatMap((style) => Array(3).fill(style)));
			}
		}
	});

	test("a floor charted as caves stays one, dressed by its place among the fifteen", () => {
		let world = { ...FRESH, charted: 33 };
		let styleOn = (floor: number) => stratumOf(7, floor, world);

		for (let floor = 1; floor <= 33; floor++) {
			let { id, rules, style } = styleOn(floor);
			expect([id, rules]).toEqual(["caves", ["caves"]]);
			expect(style).toBe(stratumAt("caves", 0, ((floor - 1) % 15) + 1).style);
		}
		expect([2, 5, 8, 11, 14, 20].map((floor) => styleOn(floor).style)).toEqual([
			"caves",
			"burrow",
			"catacombs",
			"mine",
			"labyrinth",
			"burrow",
		]);
	});

	test("the Abyss changes every three floors to another of its two rules", () => {
		for (let seed of SEEDS) {
			let before = stratumOf(seed, 75, FRESH).style;
			for (let from = 76; from <= 136; from += 3) {
				let { rules, style } = stratumOf(seed, from, FRESH);
				expect(style).not.toBe(before);
				if (style !== LAIR_STYLE) expect(rules).toContain(stratumOfStyle(style));
				expect(stratumOf(seed, from + 2, FRESH).style).toBe(style);
				expect(styleSpan(from + 1)).toEqual({ from, to: from + 2 });
				before = style;
			}
		}
	});

	test("each fifteen floors of the Abyss have one lair of dragons, of one color, before the floors of the boss", () => {
		let colors = new Set<string>();
		for (let seed of SEEDS) {
			for (let from of [76, 91, 106]) {
				let floors = Array.from({ length: 15 }, (_, index) => stratumOf(seed, from + index, FRESH));
				let lair = floors.filter(({ style }) => style === LAIR_STYLE);

				expect(lair).toHaveLength(3);
				expect(floors.slice(12).some(({ style }) => style === LAIR_STYLE)).toBe(false);
				expect(new Set(lair.map(({ dragons }) => dragons)).size).toBe(1);
				expect(floors.filter(({ dragons }) => dragons !== undefined)).toEqual(lair);
				colors.add(lair[0]!.dragons!);
			}
		}
		expect(colors).toEqual(new Set(DRAGON_COLORS));
	});

	test("over many games, every style of its two rules comes to the Abyss", () => {
		let met = new Set(
			SEEDS.flatMap((seed) => [76, 79].map((floor) => stratumOf(seed, floor, FRESH).style)),
		);

		expect(met).toEqual(new Set(STYLE_IDS));
	});
});
