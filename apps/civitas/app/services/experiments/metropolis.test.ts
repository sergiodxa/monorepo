/**
 * Tests for the large benchmark cities: the grid fills with its zones' types and the census
 * grows by the residents they house, the same way for the same seed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DAY } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";
import { starterLayout } from "~/app/services/simulation/layouts";
import { DEFAULT_SETTINGS } from "~/app/services/simulation/settings";

import { METROPOLIS_SETTINGS, buildMetropolis } from "./metropolis";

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

	test("puts every filled building on the street network", () => {
		let { sim } = small("apartments");
		let filled = sim.world.buildings().filter((building) => building.type === "apartments");
		expect(filled.length).toBeGreaterThan(0);
		expect(filled.every((building) => building.network !== null)).toBe(true);
	});
});

describe("a balanced metropolis", () => {
	/** A balanced grid large enough to hold a hospital, a week after it was built. */
	function balanced() {
		let settings = { ...DEFAULT_SETTINGS, wageLevel: "city" as const };
		let sim = Simulation.create({ seed: "metropolis", settings }, { trackChanges: false });
		let rejections = buildMetropolis(sim, { columns: 10, rows: 5, fill: "balanced" });
		sim.advanceTo(sim.time + 7 * DAY);
		return { sim, rejections };
	}

	test("falls from towers at its centre to houses at its edge", () => {
		let { sim, rejections } = balanced();
		let types = new Set(sim.world.buildings().map((building) => building.type));
		expect(rejections).toEqual([]);
		expect(types).toContain("residentialTower");
		expect(types.has("midrise") || types.has("apartments")).toBe(true);
		expect(types).toContain("house");
	});

	test("lays avenues through its streets", () => {
		let { sim } = balanced();
		let designs = Object.values(sim.world.data.roads.segments).map((segment) => segment.design);
		expect(designs).toContain("avenue-4");
		expect(designs).toContain("street-2");
	});

	test("teaches its pupils, treats every kind of care and serves power and water", () => {
		let { sim } = balanced();
		let { education, healthcare, electricity, water } = sim.world.data.stats;
		expect(education.enrolled / education.students).toBeGreaterThan(0.9);
		for (let kind of Object.values(healthcare.byKind ?? {})) {
			if (kind.need > 0) expect(kind.treated / kind.need).toBeGreaterThan(0.9);
		}
		expect(electricity.satisfaction).toBeGreaterThan(0.99);
		expect(water.satisfaction).toBeGreaterThan(0.99);
	});

	test("employs nearly every resident who works", () => {
		let { stats } = balanced().sim.world.data;
		expect(stats.employed / stats.laborForce).toBeGreaterThan(0.95);
	});
});

describe("a balanced metropolis on major supply", () => {
	/** Two rows of blocks each side of the main street, from the coast back past the highway. */
	let built: Simulation | undefined;
	function coastal() {
		if (built !== undefined) return built;
		let config = {
			seed: "civitas-bench",
			width: 1420,
			height: 1420,
			settings: METROPOLIS_SETTINGS,
		};
		built = Simulation.create(config, { trackChanges: false });
		buildMetropolis(built, { columns: 20, rows: 2, fill: "balanced", supply: "major" });
		built.advanceTo(built.time + 2 * DAY);
		return built;
	}

	test("builds estuary plants and grid contracts in place of wells and generators", () => {
		let sim = coastal();
		let types = sim.world.buildings().map((building) => building.type);
		let regional = sim.world.regionalComponent();
		let grid = starterLayout(sim).origin.x;
		let local = sim.world
			.buildings()
			.filter((building) => building.network === regional && building.x > grid)
			.filter((building) => building.type === "well" || building.type === "generator");
		expect(types).toContain("estuaryPlantLarge");
		expect(types).toContain("gridContractMedium");
		expect(local).toEqual([]);
	});

	test("serves the city's power and water from them, importing none", () => {
		let sim = coastal();
		for (let report of sim.diagnostics().utilities) {
			let regional = report.components.find((component) => component.regional);
			expect(regional?.served).toBe(1);
			expect(regional?.imported).toBe(0);
		}
	});
});
