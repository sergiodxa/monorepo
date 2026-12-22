/**
 * Tests for the large benchmark cities: the grid fills with its zones' types and the census
 * grows by the residents they house, the same way for the same seed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";

import { buildMetropolis } from "./metropolis";

/** A small metropolis on the default map, filled with `fill`. */
function small(fill: "apartments" | "towers") {
	let sim = Simulation.create({ seed: "metropolis" }, { trackChanges: false });
	let rejections = buildMetropolis(sim, { columns: 4, rows: 2, fill });
	return { sim, rejections };
}

describe("buildMetropolis", () => {
	test("fills every block with its zone's tallest type and counts its residents", () => {
		let { sim, rejections } = small("towers");
		let types = new Set(sim.world.buildings().map((building) => building.type));
		let housed = sim.world.buildings().reduce((sum, building) => sum + building.residents, 0);

		expect(rejections).toEqual([]);
		expect(types).toContain("residentialTower");
		expect(types).toContain("officeSkyscraper");
		expect(sim.world.data.stats.population).toBeGreaterThan(5_000);
		expect(sim.world.data.stats.population).toBeGreaterThanOrEqual(housed * 0.9);
	});

	test("builds the same city for the same seed", () => {
		let first = small("apartments").sim.snapshot();
		let second = small("apartments").sim.snapshot();
		expect(second.buildings).toEqual(first.buildings);
		expect(second.population).toEqual(first.population);
	});
});
