/**
 * The metrics an experiment records: money reads in currency units, though the engine keeps
 * whole centavos, so reports compare with prices and the treasury the page shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";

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
});
