/**
 * Tests for power offers: what a government may build now, cheapest kWh first, gated as placing
 * one would be, with solar counted as no firm capacity.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { powerOffers } from "./power-offers";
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
		expect(contract?.unitCost).toBeGreaterThan(0.14);
		expect(contract?.unitCost).toBeLessThan(0.15);
		expect(offers.find((offer) => offer.kind === "solar")?.capacity).toBe(0);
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
