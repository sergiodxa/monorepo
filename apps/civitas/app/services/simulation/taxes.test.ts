/**
 * Taxes by kind: each government levying a kind over the city collects it at its own rate, so a
 * national and a city tax on one base stack, and a government sets rates only on what it levies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH } from "./calendar";
import { arrivingHousehold } from "./households";
import { monthlyRent } from "./indicators";
import { dwellingRentPerSquareMeter } from "./land-value";
import { DEFAULT_SETTINGS } from "./settings";
import { levyingGovernments, levyRate } from "./taxes";

const CITY = "g-ar-caba";
const NATION = "g-ar";

describe("levyingGovernments", () => {
	test("under shared taxes the nation levies income tax and the city business tax", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let ids = (kind: "income" | "business") =>
			levyingGovernments(sim.world.data, sim.world.municipality, kind).map(({ id }) => id);
		expect(ids("income")).toEqual([NATION]);
		expect(ids("business")).toEqual([CITY]);

		sim.world.data.governments[CITY]?.levies.push("income");
		expect(ids("income")).toEqual([CITY, NATION]);
	});

	test("under local taxes the city levies both kinds and no one else levies any", () => {
		let settings = { ...DEFAULT_SETTINGS, taxAssignment: "local" as const };
		let sim = createSmallWorld({ settings }, { trackChanges: false });
		for (let kind of ["income", "business"] as const) {
			expect(levyingGovernments(sim.world.data, sim.world.municipality, kind)).toMatchObject([
				{ id: CITY },
			]);
		}
		expect(sim.world.data.revenueSharing).toEqual([]);
	});
});

describe("levyRate", () => {
	test("households budget for the income tax the nation levies, not a rate the city never collects", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(2 * MONTH);
		let { world } = sim;
		let nation = world.data.governments[NATION]!.taxRates.income;

		let household = arrivingHousehold(world);

		expect(levyRate(world.data, world.municipality, "income")).toBe(nation);
		expect(household?.incomeTax).toBeCloseTo((household?.wages ?? 0) * nation);
	});

	test("a new game leaves no rate standing on a tax a government does not levy", () => {
		let shared = createSmallWorld({}, { trackChanges: false }).world.data.governments;
		let settings = { ...DEFAULT_SETTINGS, taxAssignment: "local" as const };
		let local = createSmallWorld({ settings }, { trackChanges: false }).world.data.governments;

		expect(shared[CITY]?.taxRates.income).toBe(0);
		expect(shared[CITY]?.taxRates.business).toBeGreaterThan(0);
		expect(shared[NATION]?.taxRates.business).toBe(0);
		expect(local[CITY]?.taxRates.income).toBeGreaterThan(0);
		expect(local[NATION]?.taxRates).toEqual({ income: 0, business: 0, property: 0 });
	});
});

describe("collection", () => {
	test("a national and a city income tax each collect their rate on the same wages", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, wageLevel: "city" } },
			{ trackChanges: false },
		);
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let nation = sim.world.data.governments[NATION];
		let city = sim.world.data.governments[CITY];
		if (nation === undefined || city === undefined) throw new Error("the scenario has both");
		city.levies.push("income");
		city.taxRates.income = 0.04;

		sim.advanceTo(MONTH);

		let households = sim.world.data.ledger.previous[sim.world.data.city.households] ?? {};
		let wages = (households.wages ?? 0) + (households["regional-wages"] ?? 0);
		let ledger = sim.world.data.ledger.previous;
		expect(wages).toBeGreaterThan(0);
		expect(ledger[city.account]?.["income-tax"]).toBe(Math.round(wages * city.taxRates.income));
		expect(ledger[nation.account]?.["income-tax"]).toBe(Math.round(wages * nation.taxRates.income));
	});

	test("the city collects its property tax from occupants on every occupied home's list rent", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let city = sim.world.data.governments[CITY];
		if (city === undefined) throw new Error("the scenario has the city");

		sim.advanceTo(3 * MONTH);

		let world = sim.world;
		let value = world
			.buildings()
			.reduce(
				(sum, building) =>
					sum + monthlyRent(building, dwellingRentPerSquareMeter(world, building), world.content),
				0,
			);
		let ledger = world.data.ledger.previous;
		expect(city.levies).toContain("property");
		expect(value).toBeGreaterThan(0);
		expect(ledger[city.account]?.["property-tax"]).toBeCloseTo(value * 100 * 0.06, -2);
		expect(ledger[world.data.city.households]?.["property-tax"]).toBe(
			-(ledger[city.account]?.["property-tax"] ?? 0),
		);
	});

	test("a game without the property tax levies none", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, propertyTax: "none" } },
			{ trackChanges: false },
		);
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * MONTH);
		let city = sim.world.data.governments[CITY];
		expect(city?.levies).not.toContain("property");
		expect(city?.taxRates.property).toBe(0);
		expect(sim.world.data.ledger.previous[city?.account ?? ""]?.["property-tax"]).toBeUndefined();
	});

	test("a household's budget carries the property tax on its home's rental value", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * MONTH);
		let budget = arrivingHousehold(sim.world);
		let untaxed = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, propertyTax: "none" } },
			{ trackChanges: false },
		);
		buildStarterUtilities(untaxed, layoutStarterCity(untaxed));
		untaxed.advanceTo(3 * MONTH);
		expect(budget?.propertyTax ?? 0).toBeGreaterThan(0);
		expect(arrivingHousehold(untaxed.world)?.propertyTax).toBe(0);
	});

	test("a government sets rates only on the kinds it levies", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let result = sim.execute({ type: "set-tax-rate", actor: CITY, tax: "income", rate: 0.1 });
		expect(isFailure(result) && result.error.code).toBe("not-levied");
	});
});
