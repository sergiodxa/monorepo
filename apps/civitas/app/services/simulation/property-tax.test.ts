/**
 * The property tax at its full rates, as a town past its phase-in pays it: each family's band on
 * its home's list rent, booked per band, and carried in a household's budget. The phase-in by town
 * size is held at full, since a test town stays a hamlet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test, vi } from "vitest";

vi.doMock("./taxes", async (original) => {
	let taxes = await original<typeof import("./taxes")>();
	return {
		...taxes,
		propertyPhase: () => 1,
		propertyRate: (...[world, index = 2]: Parameters<typeof taxes.propertyRate>) =>
			taxes.levyRate(world.data, world.municipality, taxes.CLASS_BAND[index] ?? "property3"),
	};
});

let { buildStarterUtilities, createSmallWorld, layoutStarterCity } =
	await import("~/app/test/simulation");
let { MONTH } = await import("./calendar");
let { arrivingHousehold } = await import("./households");
let { monthlyRent } = await import("./indicators");
let { dwellingRentPerSquareMeter } = await import("./land-value");
let { DEFAULT_SETTINGS } = await import("./settings");
let { CLASS_BAND, PROPERTY_BANDS, TAX_REASONS } = await import("./taxes");

const CITY = "g-ar-caba";

describe("the property tax at full rates", () => {
	test("each family pays its own class band's rate on its home's list rent", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let city = sim.world.data.governments[CITY];
		if (city === undefined) throw new Error("the scenario has the city");

		sim.advanceTo(3 * MONTH);

		let world = sim.world;
		let owed = { property1: 0, property2: 0, property3: 0, property4: 0, property5: 0 };
		for (let building of world.buildings()) {
			if (building.residents === 0) continue;
			let rent = monthlyRent(building, dwellingRentPerSquareMeter(world, building), world.content);
			for (let [index, count] of (building.classes ?? []).entries()) {
				let band = CLASS_BAND[index] ?? "property3";
				owed[band] += (100 * rent * count * city.taxRates[band]) / building.residents;
			}
		}
		let ledger = world.data.ledger.previous;
		let collected = PROPERTY_BANDS.map((band) => ledger[city.account]?.[TAX_REASONS[band]] ?? 0);
		let paid = PROPERTY_BANDS.map(
			(band) => ledger[world.data.city.households]?.[TAX_REASONS[band]] ?? 0,
		);
		expect(city.levies).toEqual(expect.arrayContaining([...PROPERTY_BANDS]));
		expect(collected.reduce((sum, amount) => sum + amount, 0)).toBeGreaterThan(0);
		for (let [index, band] of PROPERTY_BANDS.entries()) {
			expect(collected[index] ?? 0).toBeCloseTo(owed[band], -3);
			expect((paid[index] ?? 0) + (collected[index] ?? 0)).toBe(0);
		}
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
});
