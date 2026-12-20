/**
 * Tests for the monthly history: one record per closed month, taken from the stats, ledger and
 * population flows that month closed with, capped at the world's `historyMonths`, and carried in
 * saves so a restored run continues the same series.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { WorldOverrides } from "~/app/test/simulation";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH } from "../calendar";
import { Simulation } from "../engine";

/** The starter city with its utilities, founded with `config`. */
function starterCity(config: WorldOverrides = {}, trackChanges = false): Simulation {
	let sim = createSmallWorld(config, { trackChanges });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	return sim;
}

describe("history", () => {
	test("records each closed month from that month's stats, books and flows", () => {
		let sim = starterCity();
		sim.advanceTo(4 * MONTH);

		let history = sim.world.data.history;
		expect(history.map((record) => record.month)).toEqual([1, 2, 3, 4]);
		let last = history.at(-1);
		let { stats, populationFlows, ledger, city } = sim.world.data;
		expect(last?.population).toBe(stats.population);
		expect(last?.jobs).toBe(stats.jobs);
		expect(last?.inboundCommuters).toBe(stats.inboundCommuters);
		expect(last?.electricity).toEqual({
			supply: stats.electricity.supply,
			demand: stats.electricity.demand,
		});
		expect(last?.demand).toEqual(stats.demand);
		expect(last?.arrivals).toBe(populationFlows.previous.arrivals ?? 0);
		expect(last?.treasury).toBe(sim.world.balance(city.municipality));
		let rent = ledger.previous[city.households]?.rent ?? 0;
		expect(rent).toBeLessThan(0);
		expect(last?.accounts.households.expenses).toBeGreaterThanOrEqual(-rent);
		expect(last?.households).toBeGreaterThan(0);
	});

	test("keeps only the latest `historyMonths` months", () => {
		let sim = starterCity({ historyMonths: 3 });
		sim.advanceTo(5 * MONTH);

		expect(sim.world.data.history.map((record) => record.month)).toEqual([3, 4, 5]);
	});

	test("survives a save and restore, continuing the same series", () => {
		let straight = starterCity();
		straight.advanceTo(6 * MONTH);
		let first = starterCity();
		first.advanceTo(3 * MONTH);
		let resumed = Simulation.restore(first.snapshot(), { trackChanges: false });
		resumed.advanceTo(6 * MONTH);

		expect(resumed.world.data.history).toEqual(straight.world.data.history);
	});

	test("reaches the page as one change per closed month", () => {
		let sim = starterCity({}, true);
		sim.takeChanges();
		sim.advanceTo(MONTH);

		let records = sim.takeChanges().filter((change) => change.type === "history");
		expect(records).toHaveLength(1);
		expect(records[0]).toEqual({ type: "history", record: sim.world.data.history[0] });
	});
});
