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
import { BASE_WHOLESALE, FREIGHT_FUEL_SHARE } from "../fuel";
import { toCentavos } from "../money";
import { DEFAULT_SETTINGS } from "../settings";

/** A starter city whose generators burn diesel, played under `oilMarket` and `settings`. */
function city(oilMarket: GameSettings["oilMarket"], settings: Partial<GameSettings> = {}) {
	let sim = createSmallWorld(
		{ settings: { ...DEFAULT_SETTINGS, oilMarket, ...settings } },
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

	test("a steady market keeps every price at the base", () => {
		let sim = city("steady");
		sim.advanceTo(6 * MONTH);
		expect(sim.world.data.fuel?.oil.price).toBe(75);
		expect(sim.world.data.fuel?.wholesale).toBe(BASE_WHOLESALE);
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

	test("households pay for their commutes' fuel and shops for their freight's", () => {
		let sim = city("steady");
		sim.advanceTo(3 * MONTH);
		let { ledger, city: accounts } = sim.world.data;
		let households = ledger.previous[accounts.households] ?? {};
		let businesses = ledger.previous[accounts.businesses] ?? {};
		expect(households["commuting-fuel"]).toBeLessThan(0);
		let sales = businesses.consumption ?? 0;
		expect(sales).toBeGreaterThan(0);
		expect(-(businesses["freight-fuel"] ?? 0) / sales).toBeCloseTo(FREIGHT_FUEL_SHARE, 3);
	});

	test("cars and freight on free fuel pay nothing", () => {
		let sim = city("steady", { vehicleFuel: "free" });
		sim.advanceTo(3 * MONTH);
		let { ledger, city: accounts } = sim.world.data;
		expect(ledger.previous[accounts.households]?.["commuting-fuel"]).toBeUndefined();
		expect(ledger.previous[accounts.businesses]?.["freight-fuel"]).toBeUndefined();
		expect(sim.world.data.fuel).toBeUndefined();
	});

	test("residents turn to electric cars faster in the near era than today", () => {
		let today = city("steady");
		let near = city("steady", { startYear: 2035 });
		today.advanceTo(12 * MONTH);
		near.advanceTo(12 * MONTH);
		let present = today.world.data.fuel?.electricShare ?? 0;
		expect(present).toBeGreaterThan(0);
		expect(near.world.data.fuel?.electricShare ?? 0).toBeGreaterThan(present);
	});
});
