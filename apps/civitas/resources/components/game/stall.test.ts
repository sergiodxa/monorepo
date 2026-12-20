/**
 * The stall check names what keeps a city from growing: unzoned land, lots with no road to
 * the highway, or electricity and water with no room for another building.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Building } from "~/app/services/simulation/types";

import { Simulation } from "~/app/services/simulation/engine";

import { findStall } from "./stall";
import { createView } from "./view";

/** A view of a fresh world with the stats a test sets. */
function setup(stats: {
	residential?: number;
	commercial?: number;
	industrial?: number;
	electricity?: { supply: number; demand: number };
	water?: { supply: number; demand: number };
}) {
	let view = createView(
		Simulation.create({ seed: "stall-test", width: 32, height: 24 }).snapshot(),
	);
	view.stats.demand = {
		residential: stats.residential ?? 0,
		commercial: stats.commercial ?? 0,
		industrial: stats.industrial ?? 0,
	};
	Object.assign(view.stats.electricity, stats.electricity ?? { supply: 600, demand: 0 });
	Object.assign(view.stats.water, stats.water ?? { supply: 200, demand: 0 });
	return view;
}

/** A house standing on the map, in the given state. */
function house(status: Building["status"]): Building {
	return {
		id: `b-${status}`,
		type: "house",
		x: 2,
		y: 2,
		width: 2,
		height: 2,
		owner: "a-businesses",
		status,
		network: 0,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 0,
		workers: 0,
	};
}

describe("findStall", () => {
	test("is quiet with no demand", () => {
		expect(findStall(setup({}))).toBeNull();
	});

	test("is quiet while something is being built", () => {
		let view = setup({ residential: 50 });
		view.buildings.set("b", house("construction"));

		expect(findStall(view)).toBeNull();
	});

	test("asks for zoning before any land is zoned", () => {
		expect(findStall(setup({ residential: 50 }))).toEqual({
			zones: [],
			electricity: false,
			water: false,
		});
	});

	test("names the zones whose demand waits once the city has buildings", () => {
		let view = setup({ residential: 50, industrial: 10 });
		view.buildings.set("b", house("operating"));

		expect(findStall(view)).toEqual({
			zones: ["residential", "industrial"],
			electricity: false,
			water: false,
		});
	});

	test("flags electricity when the spare supply is below the smallest waiting building", () => {
		let view = setup({ residential: 50, electricity: { supply: 600, demand: 597 } });
		view.buildings.set("b", house("operating"));

		expect(findStall(view)).toMatchObject({ electricity: true, water: false });
	});

	test("flags water when the spare supply is below the smallest waiting building", () => {
		let view = setup({ industrial: 30, water: { supply: 200, demand: 196 } });
		view.buildings.set("b", house("operating"));

		expect(findStall(view)).toMatchObject({ electricity: false, water: true });
	});
});
