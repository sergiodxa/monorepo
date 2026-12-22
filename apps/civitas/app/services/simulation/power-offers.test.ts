/**
 * Tests for power offers: what a government may build now, cheapest kWh first, gated as placing
 * one would be, with solar counted as no firm capacity.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { powerOffers, powerTerms } from "./power-offers";
import { DEFAULT_SETTINGS } from "./settings";

describe("powerOffers", () => {
	test("lists what the player may build now, cheapest kWh first", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let offers = powerOffers(sim.world, sim.player);
		let buildings = offers.map((offer) => offer.building);

		expect(buildings).toContain("gridContractSmall");
		expect(buildings).toContain("gasTurbine");
		expect(buildings).not.toContain("gridContractMedium");
		expect(buildings).not.toContain("gridContractLarge");
		let costs = offers.map((offer) => offer.unitCost);
		expect(costs).toEqual([...costs].sort((a, b) => a - b));
		let contract = offers.find((offer) => offer.building === "gridContractSmall");
		expect(contract?.kind).toBe("contract");
		expect(contract?.capacity).toBe(10_000);
		expect(contract?.firm).toBe(10_000);
		expect(contract?.unitCost).toBeGreaterThan(0.14);
		expect(contract?.unitCost).toBeLessThan(0.15);
		let solar = offers.find((offer) => offer.kind === "solar");
		expect(solar?.firm).toBe(0);
		expect(solar?.capacity).toBeGreaterThan(0);
	});

	test("offers no gas plant in a game with gas off", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, gas: "off" } },
			{ trackChanges: false },
		);
		expect(powerOffers(sim.world, sim.player).some((offer) => offer.kind === "gas")).toBe(false);
	});

	test("an unknown actor has no offers", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		expect(powerOffers(sim.world, "nobody")).toEqual([]);
	});
});

describe("powerTerms", () => {
	test("a grid contract shows its price, its charge, a quick payback and the city it waits for", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let terms = powerTerms(sim.world, "gridContractMedium");

		expect(terms?.contract).toEqual({ pricePerKWh: 12, capacityCharge: 20_000_000 });
		expect(terms?.costPerKWh).toBeGreaterThan(12);
		expect(terms?.paybackMonths).toBeLessThan(2);
		expect(terms?.gate).toEqual({ kind: "population", residents: 30_000 });
	});

	test("a contract of a later era names the technology it waits for", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		expect(powerTerms(sim.world, "gridContractLarge")?.gate).toMatchObject({
			kind: "technology",
			technology: "regional-interconnection",
		});
	});

	test("diesel never repays at the household tariff, and a type without power has no terms", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let diesel = powerOffers(sim.world, sim.player).find((offer) => offer.kind === "diesel");
		expect(powerTerms(sim.world, diesel?.building ?? "")?.paybackMonths).toBeNull();
		expect(powerTerms(sim.world, "house")).toBeNull();
	});
});
