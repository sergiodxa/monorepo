/**
 * Founding mode's contract: an opening stands finished at minute 0, its costs come from the
 * region, accounts start at the scenario's balances, residents arrive under the founding flow,
 * the city is settled before the first snapshot, and the same scenario founds the same world.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { moneySupply, SMALL_WORLD } from "~/app/test/simulation";

import type { Scenario } from "./scenario";

import { Simulation } from "./engine";
import { foundScenario } from "./founding";
import { ARGENTINA } from "./scenario";

/** Argentina with a developed starter town, 300 residents and a set treasury. */
const DEVELOPED: Scenario = {
	...ARGENTINA,
	opening: [{ type: "layout", layout: "starter" }, { type: "starter-utilities" }],
	population: [40, 30, 50, 80, 60, 30, 10],
	balances: { "g-ar-caba": 250_000, households: 80_000 },
};

/** Founds `scenario` on the small test map, failing the test when founding is refused. */
function found(scenario: Scenario = DEVELOPED): Simulation {
	let founded = foundScenario(SMALL_WORLD, scenario, { trackChanges: false });
	if (isFailure(founded)) throw founded.error;
	return founded.data;
}

describe("foundScenario", () => {
	test("stands the opening finished at minute 0 with nothing left to complete", () => {
		let sim = found();
		let buildings = sim.world.buildings();

		expect(sim.time).toBe(0);
		expect(buildings.length).toBeGreaterThan(0);
		expect(buildings.every((building) => building.status === "operating")).toBe(true);
		expect(sim.world.data.events.some((event) => event.type === "construction-complete")).toBe(
			false,
		);
	});

	test("starts each account at its balance, the region paying for the opening", () => {
		let sim = found();
		let plain = Simulation.create(SMALL_WORLD, { scenario: ARGENTINA, trackChanges: false });

		expect(sim.world.balance("a-g-ar-caba")).toBe(25_000_000);
		expect(sim.world.balance(sim.world.data.city.households)).toBe(8_000_000);
		expect(sim.world.balance("a-g-ar")).toBe(plain.world.balance("a-g-ar"));
		expect(moneySupply(sim)).toBe(moneySupply(plain));
	});

	test("places the residents under the founding flow and settles the city before minute 0 ends", () => {
		let sim = found();
		let city = sim.world.data.population[sim.world.municipality];

		expect(city?.cohorts).toEqual([40, 30, 50, 80, 60, 30, 10]);
		expect(sim.world.data.populationFlows.current.founding).toBe(300);
		expect(sim.world.data.stats.electricity.supply).toBeGreaterThan(0);
	});

	test("founds the same world from the same scenario", () => {
		expect(JSON.stringify(found().snapshot())).toBe(JSON.stringify(found().snapshot()));
	});

	test("refuses a scenario whose opening step is refused, naming the step", () => {
		let founded = foundScenario(SMALL_WORLD, {
			...DEVELOPED,
			opening: [{ type: "place-building", building: "castle", x: 1, y: 1 }],
		});

		expect(isFailure(founded) && founded.error.code).toBe("opening-refused");
		expect(isFailure(founded) && founded.error.message).toContain("place-building castle");
	});

	test("refuses a balance for an account the scenario lacks", () => {
		let founded = foundScenario(SMALL_WORLD, { ...DEVELOPED, balances: { "g-nowhere": 1 } });

		expect(isFailure(founded) && founded.error.code).toBe("unknown-account");
	});
});
