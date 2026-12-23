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

import type { World } from "./world";

import { MONTH } from "./calendar";
import { arrivingHousehold } from "./households";
import { rentBurden } from "./housing";
import { DEFAULT_SETTINGS } from "./settings";
import {
	CLASS_BAND,
	homeBand,
	levyingGovernments,
	levyRate,
	PROPERTY_BANDS,
	propertyLevel,
	propertyPhase,
	propertyRate,
	TAX_REASONS,
} from "./taxes";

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
		expect(local[NATION]?.taxRates).toEqual({
			income: 0,
			business: 0,
			property1: 0,
			property2: 0,
			property3: 0,
			property4: 0,
			property5: 0,
		});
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

	test("the bands rise with the class, from 3% for the poorest to 12% for the richest", () => {
		let city = createSmallWorld().world.data.governments[CITY];
		expect(PROPERTY_BANDS.map((band) => city?.taxRates[band])).toEqual([
			0.03, 0.05, 0.07, 0.09, 0.12,
		]);
		expect(CLASS_BAND).toEqual([
			"property1",
			"property1",
			"property2",
			"property2",
			"property3",
			"property4",
			"property5",
			"property5",
		]);
	});

	test("the general rate moves all five bands together, keeping their spread", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let result = sim.execute({ type: "set-tax-rate", actor: CITY, tax: "property", rate: 0.144 });
		let rates = sim.world.data.governments[CITY]?.taxRates;
		expect(isFailure(result)).toBe(false);
		expect(PROPERTY_BANDS.map((band) => rates?.[band])).toEqual([0.06, 0.1, 0.14, 0.18, 0.24]);
		expect(rates === undefined ? 0 : propertyLevel(rates)).toBeCloseTo(0.144);
	});

	test("one band's rate moves alone", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.execute({ type: "set-tax-rate", actor: CITY, tax: "property5", rate: 0.2 });
		let rates = sim.world.data.governments[CITY]?.taxRates;
		expect(PROPERTY_BANDS.map((band) => rates?.[band])).toEqual([0.03, 0.05, 0.07, 0.09, 0.2]);
	});

	test("a band's rate weighs only on the classes in it", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		growCensus(sim.world, 4_000);
		let before = [0, 7].map((index) => rentBurden(sim.world, 1_000, index));
		sim.execute({ type: "set-tax-rate", actor: CITY, tax: "property5", rate: 0.3 });
		let after = [0, 7].map((index) => rentBurden(sim.world, 1_000, index));
		expect(after[0]).toBe(before[0]);
		expect(after[1]).toBeGreaterThan(before[1] ?? Infinity);
	});

	test("a home shows the band most of its families pay in, keeping its band through a near tie", () => {
		expect(homeBand([0, 2, 3, 0, 0, 0, 0, 0], undefined)).toBe("property2");
		expect(homeBand([0, 0, 0, 0, 5, 0, 0, 0], "property2")).toBe("property3");
		expect(homeBand([0, 0, 5, 0, 6, 0, 0, 0], "property2")).toBe("property2");
		expect(homeBand([0, 0, 4, 0, 6, 0, 0, 0], "property2")).toBe("property3");
		expect(homeBand([0, 0, 0, 0, 0, 0, 0, 0], "property2")).toBeUndefined();
	});

	test("each month every lived-in home publishes its band", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * MONTH);
		let homes = sim.world.buildings().filter((building) => building.residents > 0);
		expect(homes.length).toBeGreaterThan(0);
		for (let home of homes) expect(PROPERTY_BANDS).toContain(home.taxBand);
	});

	test("a town pays no property tax below 1,000 residents and its full rates from 3,000", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let phases = [500, 1_000, 2_000, 3_000, 9_000].map((residents) => {
			growCensus(sim.world, residents);
			return propertyPhase(sim.world);
		});
		expect(phases.map((phase) => Math.round(phase * 100) / 100)).toEqual([0, 0, 0.5, 1, 1]);
		growCensus(sim.world, 800);
		expect(propertyRate(sim.world, 7)).toBe(0);
	});

	test("a hamlet's households pay no property tax yet", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * MONTH);
		let city = sim.world.data.governments[CITY];
		let ledger = sim.world.data.ledger.previous[city?.account ?? ""] ?? {};
		expect(propertyPhase(sim.world)).toBe(0);
		for (let band of PROPERTY_BANDS) expect(ledger[TAX_REASONS[band]]).toBeUndefined();
		expect(arrivingHousehold(sim.world)?.propertyTax).toBe(0);
	});

	test("a game without the property tax levies none", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, propertyTax: "none" } },
			{ trackChanges: false },
		);
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * MONTH);
		let city = sim.world.data.governments[CITY];
		let ledger = sim.world.data.ledger.previous[city?.account ?? ""] ?? {};
		for (let band of PROPERTY_BANDS) {
			expect(city?.levies).not.toContain(band);
			expect(city?.taxRates[band]).toBe(0);
			expect(ledger[TAX_REASONS[band]]).toBeUndefined();
		}
	});

	test("a government sets rates only on the kinds it levies", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let result = sim.execute({ type: "set-tax-rate", actor: CITY, tax: "income", rate: 0.1 });
		expect(isFailure(result) && result.error.code).toBe("not-levied");
	});
});

/** Scales the city's census to `residents`, keeping its age mix, as a grown town's would be. */
function growCensus(world: World, residents: number): void {
	let population = world.data.population[world.municipality];
	if (population === undefined) throw new Error("the scenario has the city's census");
	let total = population.cohorts.reduce((sum, count) => sum + count, 0);
	let size = population.cohorts.length;
	population.cohorts = population.cohorts.map((count) =>
		total > 0 ? (count * residents) / total : residents / size,
	);
}
