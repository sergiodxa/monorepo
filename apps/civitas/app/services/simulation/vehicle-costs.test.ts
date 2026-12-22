/**
 * Tests for the city's per-km car cost: the running cost on sound roads, with the network's
 * pothole repairs added on top as pavement wears.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Simulation } from "./engine";
import { networkPotholeCostPerKm } from "./road-wear";
import { CAR_RUNNING_COST_PER_KM, carCostPerKm } from "./vehicle-costs";

test("a city with no traffic pays the running cost alone", () => {
	let sim = Simulation.create({ seed: "vehicle-costs" }, { trackChanges: false });
	expect(carCostPerKm(sim.world)).toBe(CAR_RUNNING_COST_PER_KM);
});

test("the cost adds the network's pothole repairs to the running cost", () => {
	let sim = Simulation.create({ seed: "vehicle-costs" }, { trackChanges: false });
	expect(carCostPerKm(sim.world)).toBe(
		CAR_RUNNING_COST_PER_KM + networkPotholeCostPerKm(sim.world),
	);
});
