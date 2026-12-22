/**
 * The world oil price process: steady markets hold the base, normal ones revert to it after
 * swings and shocks, volatile ones move more, and the same seed gives the same history.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { OilMarket, OilShock, OilState } from "./oil";

import { MONTH } from "./calendar";
import { initialOil, nextOilMonth, OIL_BASE_PRICE } from "./oil";

/** `months` of prices and shocks from `seed` in `market`. */
function run(seed: string, market: OilMarket, months: number) {
	let random = createRandom(seed);
	let state = initialOil();
	let prices: number[] = [];
	let shocks: OilShock[] = [];
	for (let month = 1; month <= months; month++) {
		let next = nextOilMonth(state, random, market, month * MONTH);
		state = next.state;
		prices.push(state.price);
		if (next.started !== null) shocks.push(next.started);
	}
	return { prices, shocks };
}

/** Standard deviation of month-to-month log changes. */
function monthlyVolatility(prices: number[]): number {
	let changes = prices.slice(1).map((price, index) => Math.log(price / (prices[index] ?? price)));
	let mean = changes.reduce((sum, change) => sum + change, 0) / changes.length;
	return Math.sqrt(changes.reduce((sum, change) => sum + (change - mean) ** 2, 0) / changes.length);
}

describe("nextOilMonth", () => {
	test("a steady market holds the base price and never shocks", () => {
		let { prices, shocks } = run("oil", "steady", 120);

		expect(new Set(prices)).toEqual(new Set([OIL_BASE_PRICE]));
		expect(shocks).toEqual([]);
	});

	test("the same seed gives the same history", () => {
		expect(run("oil", "normal", 240)).toEqual(run("oil", "normal", 240));
		expect(run("oil", "normal", 240)).not.toEqual(run("other", "normal", 240));
	});

	test("a normal market swings and shocks, but its long-run price stays near the base", () => {
		let { prices, shocks } = run("oil", "normal", 50 * 12);
		let mean = prices.reduce((sum, price) => sum + price, 0) / prices.length;

		expect(shocks.length).toBeGreaterThan(3);
		expect(shocks.map((shock) => shock.kind)).toContain("supply-cut");
		expect(shocks.map((shock) => shock.kind)).toContain("glut");
		expect(mean).toBeGreaterThan(OIL_BASE_PRICE * 0.75);
		expect(mean).toBeLessThan(OIL_BASE_PRICE * 1.35);
		expect(Math.min(...prices)).toBeGreaterThan(0);
	});

	test("a volatile market moves more and shocks more often than a normal one", () => {
		let normal = run("oil", "normal", 50 * 12);
		let volatile = run("oil", "volatile", 50 * 12);

		expect(monthlyVolatility(volatile.prices)).toBeGreaterThan(monthlyVolatility(normal.prices));
		expect(volatile.shocks.length).toBeGreaterThan(normal.shocks.length);
	});

	test("a supply cut lifts the price at once and fades over the following year", () => {
		let random = createRandom("cut");
		let cut: OilShock = { kind: "supply-cut", offset: Math.log(1.6), startedAt: 0 };
		let shocked: OilState = { ...initialOil(), shock: cut, price: OIL_BASE_PRICE * 1.6 };
		let after = shocked;
		for (let month = 1; month <= 12; month++) {
			after = nextOilMonth(after, random, "normal", month * MONTH).state;
		}

		expect(shocked.price).toBeCloseTo(120);
		expect(after.price).toBeLessThan(shocked.price);
	});
});
