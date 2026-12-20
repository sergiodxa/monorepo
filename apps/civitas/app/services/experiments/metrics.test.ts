/**
 * The metrics an experiment records: money reads in currency units, though the engine keeps
 * whole centavos, and the newcomer's budget explains why households arrive.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { MONTH } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";
import { arrivingHousehold } from "~/app/services/simulation/households";
import { buildStarterUtilities, layoutStarterCity } from "~/app/services/simulation/layouts";

import { collectMetrics } from "./metrics";

describe("collectMetrics", () => {
	test("reads every balance in currency units", () => {
		let sim = Simulation.create(
			{ seed: "metrics-test", width: 64, height: 48, startingFunds: 400_000 },
			{ trackChanges: false },
		);

		let metrics = collectMetrics(sim);

		expect(metrics.treasury).toBe(400_000);
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		expect(metrics[`balance.${account}`]).toBe(400_000);
	});

	test("records inbound commuters and, with a vacant home, a newcomer's budget", () => {
		let sim = Simulation.create(
			{ seed: "metrics-test", width: 64, height: 48 },
			{ trackChanges: false },
		);
		layoutStarterCity(sim);
		buildStarterUtilities(sim);
		sim.advanceTo(2 * MONTH);

		let metrics = collectMetrics(sim);

		expect(metrics.inboundCommuters).toBe(sim.world.data.stats.inboundCommuters);
		let newcomer = arrivingHousehold(sim.world);
		if (newcomer === null) {
			expect(metrics["newcomer.value"]).toBeUndefined();
			return;
		}
		expect(metrics["newcomer.value"]).toBeCloseTo(newcomer.value, 2);
		expect(metrics["newcomer.rent"]).toBeCloseTo(newcomer.rent, 2);
	});
});
