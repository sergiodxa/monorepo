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

/** Argentina with a developed starter town and set balances. */
const DEVELOPED: Scenario = {
	...ARGENTINA,
	opening: [{ type: "layout", layout: "starter" }, { type: "starter-utilities" }],
	population: [0, 0, 0, 0, 0, 0, 0],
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

	test("settles the city before minute 0 ends", () => {
		let sim = found();
		let city = sim.world.data.population[sim.world.municipality];

		expect(city?.cohorts).toEqual([0, 0, 0, 0, 0, 0, 0]);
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

	test("refuses residents the opening has no homes for", () => {
		let founded = foundScenario(SMALL_WORLD, { ...DEVELOPED, population: [500, 0, 0, 0, 0, 0, 0] });

		expect(isFailure(founded) && founded.error.code).toBe("invalid-world");
		expect(isFailure(founded) && founded.error.message).toContain("population-housed");
	});

	test("starts from a stored world exactly where it was saved", () => {
		let saved = found().snapshot();
		let started = foundScenario(SMALL_WORLD, { ...ARGENTINA, start: saved });
		if (isFailure(started)) throw started.error;

		expect(started.data.snapshot()).toEqual(saved);
	});

	test("refuses a stored world that breaks an invariant or names what it lacks", () => {
		let overdrawn = found().snapshot();
		let account = overdrawn.accounts["a-g-ar-caba"];
		if (account !== undefined) account.balance = -1;
		let orphan = found().snapshot();
		let [building] = Object.values(orphan.buildings);
		if (building !== undefined) building.owner = "a-nobody";

		let refusals = [overdrawn, orphan].map((start) => {
			let founded = foundScenario(SMALL_WORLD, { ...ARGENTINA, start });
			return isFailure(founded) ? founded.error.message : null;
		});

		expect(refusals[0]).toContain("balances-solvent");
		expect(refusals[1]).toContain("references");
	});

	test("founds a scenario that starts empty exactly as a plain world", () => {
		let founded = foundScenario(SMALL_WORLD, ARGENTINA, { trackChanges: false });
		if (isFailure(founded)) throw founded.error;
		let plain = Simulation.create(SMALL_WORLD, { scenario: ARGENTINA, trackChanges: false });

		expect(founded.data.snapshot()).toEqual(plain.snapshot());
	});
});
