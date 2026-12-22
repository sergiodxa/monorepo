/**
 * Tests for the fuel system: a moving oil market changes the local fuel price each month the same
 * way for the same seed, a steady one leaves every price at the base, and generators pay the
 * month's price for the diesel they burned.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { GameSettings } from "../settings";

import { MONTH } from "../calendar";
import { BASE_WHOLESALE } from "../fuel";
import { toCentavos } from "../money";
import { DEFAULT_SETTINGS } from "../settings";

/** A starter city whose generators burn diesel, played under `oilMarket`. */
function city(oilMarket: GameSettings["oilMarket"]) {
	let sim = createSmallWorld(
		{ settings: { ...DEFAULT_SETTINGS, oilMarket } },
		{ trackChanges: false },
	);
	buildStarterUtilities(sim, layoutStarterCity(sim));
	return sim;
}

/** The local wholesale price at the start of each of the first `months` months. */
function wholesaleByMonth(oilMarket: GameSettings["oilMarket"], months: number): number[] {
	let sim = city(oilMarket);
	let prices: number[] = [];
	for (let month = 1; month <= months; month++) {
		sim.advanceTo(month * MONTH);
		prices.push(sim.world.data.fuel?.wholesale ?? BASE_WHOLESALE);
	}
	return prices;
}

describe("fuel", () => {
	test("a moving market changes the fuel price each month, the same way for the same seed", () => {
		let first = wholesaleByMonth("volatile", 6);
		expect(wholesaleByMonth("volatile", 6)).toEqual(first);
		expect(new Set(first).size).toBeGreaterThan(1);
		for (let [index, price] of first.entries()) {
			let before = first[index - 1] ?? BASE_WHOLESALE;
			expect(Math.abs(price / before - 1)).toBeLessThan(0.35);
		}
	});

	test("a steady market keeps every price at the base and saves nothing", () => {
		let sim = city("steady");
		sim.advanceTo(6 * MONTH);
		expect(sim.world.data.fuel).toBeUndefined();
	});

	test("generators pay the price of the month they burned the diesel in", () => {
		let sim = city("volatile");
		sim.advanceTo(3 * MONTH - 60);
		let price = sim.world.data.fuel?.wholesale ?? BASE_WHOLESALE;
		let litres = Object.entries(sim.world.data.meter.current.dieselLitres ?? {});
		sim.advanceTo(3 * MONTH);
		let [owner] = litres.at(0) ?? [""];
		let burned = sim.world.data.meter.closed.dieselLitres?.[owner] ?? 0;
		expect(burned).toBeGreaterThan(0);
		expect(sim.world.data.ledger.previous[owner]?.["generation-fuel"]).toBe(
			-toCentavos(burned * price),
		);
	});
});
