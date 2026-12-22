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

import type { Simulation } from "../engine";
import type { GameSettings } from "../settings";

import { MONTH } from "../calendar";
import { emptyDiagnostics, explain } from "../diagnostics";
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

/**
 * Puts `policy` in force at `perLitre` for the government with taxation over the city.
 * @returns That government's account.
 */
function enactFuelPolicy(sim: Simulation, policy: string, perLitre: number): string {
	let holder = Object.values(sim.world.data.governments).find(
		(government) => government.id === sim.player && government.powers.includes("taxation"),
	);
	if (holder === undefined) throw new Error("the player levies no taxes");
	holder.policies["fuel-pricing"] = { policy, parameters: { perLitre }, enactedAt: 0 };
	return holder.account;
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
		sim.world.data.config.connections.electricityImport = 0;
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

	test("a fuel tax charges every litre and goes to the government that levies it", () => {
		let sim = city("steady");
		let treasury = enactFuelPolicy(sim, "fuel-pricing/tax", 0.5);
		sim.advanceTo(3 * MONTH);
		let { ledger, city: accounts } = sim.world.data;
		let paid =
			(ledger.previous[accounts.households]?.["fuel-tax"] ?? 0) +
			(ledger.previous[accounts.businesses]?.["fuel-tax"] ?? 0);
		expect(paid).toBeLessThan(0);
		expect(ledger.previous[treasury]?.["fuel-tax"]).toBe(-paid);
	});

	test("a fuel subsidy costs the government and slows the turn to electric cars", () => {
		let plain = city("steady");
		let subsidised = city("steady");
		let treasury = enactFuelPolicy(subsidised, "fuel-pricing/subsidy", 0.5);
		plain.advanceTo(12 * MONTH);
		subsidised.advanceTo(12 * MONTH);
		expect(subsidised.world.data.ledger.previous[treasury]?.["fuel-subsidy"]).toBeLessThan(0);
		expect(subsidised.world.data.fuel?.electricShare ?? 0).toBeLessThan(
			plain.world.data.fuel?.electricShare ?? 0,
		);
	});

	test("each month's history records the fuel prices and what the city spent on fuel", () => {
		let sim = city("volatile");
		sim.world.data.config.connections.electricityImport = 0;
		sim.advanceTo(3 * MONTH);
		let record = sim.world.data.history.at(-1)?.fuel;
		expect(record?.oil).toBe(sim.world.data.fuel?.oil.price);
		expect(record?.spending.households).toBeGreaterThan(0);
		expect(record?.spending.businesses).toBeGreaterThan(0);
		expect(record?.spending.treasury).toBeGreaterThan(0);
	});

	test("electric cars charge at home from the city's network", () => {
		let sim = city("steady", { startYear: 2035 });
		sim.advanceTo(12 * MONTH);
		let charging = sim.world.data.fuel?.chargingPerResident ?? 0;
		expect(charging).toBeGreaterThan(0);

		let fuel = sim.world.data.fuel!;
		let demand = sim.world.data.stats.electricity.demand;
		sim.world.data.fuel = { ...fuel, chargingPerResident: charging + 1 };
		sim.advanceTo(12 * MONTH + 60);
		let added = sim.world.data.stats.electricity.demand - demand;
		expect(added).toBeCloseTo(sim.world.data.stats.population, -1);
	});

	test("each month reports the city's fuel exposure for the advisors", () => {
		let sim = city("volatile");
		sim.world.data.config.connections.electricityImport = 0;
		sim.advanceTo(4 * MONTH);
		let report = sim.diagnostics().fuel;
		expect(report?.treasuryAmount).toBeGreaterThan(0);
		expect(report?.treasuryShare).toBeGreaterThan(0);
		expect(report?.quarterChange).not.toBeNull();
		expect(report?.householdsAmount).toBeGreaterThan(0);
	});

	test("the advisors hear of a shock, an exposed treasury, a costly subsidy and a jump in families' bills", () => {
		let fuel = {
			shock: "supply-cut" as const,
			monthChange: 0.5,
			quarterChange: 0.6,
			treasuryShare: 0.3,
			treasuryAmount: 1_000,
			subsidyDrag: 0.08,
			householdsChange: 0.4,
			householdsAmount: 500,
		};
		let ids = explain({ ...emptyDiagnostics(), fuel }).map((message) => message.id);
		expect(ids).toEqual([
			"fuel.oil-supply-cut",
			"fuel.treasury-exposed",
			"fuel.subsidy-drag",
			"fuel.households-jump",
		]);
		let calm = { ...fuel, shock: null, quarterChange: -0.3, treasuryShare: 0.1, subsidyDrag: 0 };
		expect(
			explain({ ...emptyDiagnostics(), fuel: { ...calm, householdsChange: 0.1 } }).map((m) => m.id),
		).toEqual(["fuel.oil-moved"]);
	});
});
