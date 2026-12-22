/**
 * Housing tenure by class: the city-wide split its shares add up to, the cash each class pays,
 * and the month's rent a starter town's households pay under census tenure and before it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH } from "./calendar";
import { BUENOS_AIRES_MIX } from "./social-classes";
import { buildingCashShare, burdenRentShare, cashRentShare, OWNER_COSTS, TENURE } from "./tenure";
import { DEFAULT_CONFIG } from "./world";

/** A starter town six months in, under `tenure`. */
function town(tenure: "census" | "everyone-rents") {
	let sim = createSmallWorld(
		{ settings: { ...DEFAULT_CONFIG.settings, tenure } },
		{ trackChanges: false },
	);
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(6 * MONTH);
	return sim;
}

describe("TENURE", () => {
	test("weighted by the city's class mix, 52% own, 37% rent and 11% live informally", () => {
		let own = TENURE.reduce(
			(sum, tenure, index) => sum + tenure.own * (BUENOS_AIRES_MIX[index] ?? 0),
			0,
		);
		let rent = TENURE.reduce(
			(sum, tenure, index) => sum + tenure.rent * (BUENOS_AIRES_MIX[index] ?? 0),
			0,
		);

		expect(own).toBeCloseTo(0.5, 1);
		expect(rent).toBeCloseTo(0.38, 1);
		expect(1 - own - rent).toBeCloseTo(0.12, 1);
	});
});

describe("cashRentShare", () => {
	test("a class pays its renters' rent and its owners' fees", () => {
		let world = town("census").world;
		let middle = TENURE[4]!;

		expect(cashRentShare(world, 4)).toBeCloseTo(middle.rent + middle.own * OWNER_COSTS);
		expect(burdenRentShare(world, 4)).toBe(cashRentShare(world, 4));
	});

	test("a save from before tenure pays every home's rent and weighs its classes' old shares", () => {
		let world = town("everyone-rents").world;

		expect(cashRentShare(world, 0)).toBe(1);
		expect(burdenRentShare(world, 0)).toBeCloseTo(1 / 3);
		expect(buildingCashShare(world, [10, 10])).toBe(1);
	});

	test("a building pays by its residents' classes, and in full with none counted", () => {
		let world = town("census").world;

		expect(buildingCashShare(world, [10, 0, 0, 0, 10])).toBeCloseTo(
			(cashRentShare(world, 0) + cashRentShare(world, 4)) / 2,
		);
		expect(buildingCashShare(world, undefined)).toBe(1);
	});
});

describe("the month's rent", () => {
	test("households pay about half of every home's rent under census tenure", () => {
		let census = town("census").world;
		let before = town("everyone-rents").world;
		let rent = (world: typeof census) =>
			-(world.data.ledger.previous[world.data.city.households]?.rent ?? 0);

		expect(rent(census)).toBeGreaterThan(0);
		expect(rent(census) / rent(before)).toBeGreaterThan(0.35);
		expect(rent(census) / rent(before)).toBeLessThan(0.65);
	});
});
