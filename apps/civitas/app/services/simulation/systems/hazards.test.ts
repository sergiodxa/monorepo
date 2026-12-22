/**
 * Tests for the hazards system: a storm ponds in a land pit and a surge spreads from the sea,
 * flooded buildings lose condition by the water's depth through the condition owner, hazards
 * off draws nothing, and a restored save meets the same storms a straight run does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { SystemContext } from "../system";
import type { World } from "../world";

import { DAY, HOUR, MONTH, YEAR } from "../calendar";
import { condition } from "../condition";
import { Simulation } from "../engine";
import { efficiency } from "../indicators";
import { starterLayout } from "../layouts";
import { conditionAt, FULL_CONDITION } from "../reliability";
import { PRESETS } from "../settings";

import { damageFlooded, damageFor, floodOf, stormFlood } from "./hazards";

/** A city whose diesel generator stands in a pit: its footprint 2–4 m up, ringed by 6 m ground. */
function cityWithPit() {
	let sim = createSmallWorld({}, { trackChanges: false });
	let layout = layoutStarterCity(sim);
	buildStarterUtilities(sim, layout);
	let site = starterLayout(sim).plantSite;
	for (let y = site.y - 1; y <= site.y + 2; y++) {
		for (let x = site.x - 1; x <= site.x + 2; x++) {
			let inside = x >= site.x && x <= site.x + 1 && y >= site.y && y <= site.y + 1;
			let corner = x === site.x && y === site.y;
			sim.world.layers.elevation.set({ x, y }, 3 - Number(inside) - Number(corner));
		}
	}
	return { sim, site };
}

/** A context whose requests go straight to the condition owner. */
function contextOf(world: World): SystemContext {
	return {
		world,
		request: ((_owner: "condition", request: Parameters<typeof condition.resolve>[1]) =>
			condition.resolve(world, request)) as SystemContext["request"],
	};
}

/** Every building and road segment some hazard has damaged. */
function damaged(world: World): number {
	let assets = [...world.buildings(), ...Object.values(world.data.roads.segments)];
	return assets.filter((asset) => asset.condition?.damage !== undefined).length;
}

describe("hazards", () => {
	test("a pit filled in by grading no longer ponds", () => {
		let { sim, site } = cityWithPit();
		expect(stormFlood(sim.world, 100, 3).some((tile) => tile.x === site.x)).toBe(true);
		for (let y = site.y - 1; y <= site.y + 2; y++) {
			for (let x = site.x - 1; x <= site.x + 2; x++) sim.world.setTile("elevation", { x, y }, 3);
		}

		expect(
			stormFlood(sim.world, 100, 3).some((tile) => tile.x === site.x && tile.y === site.y),
		).toBe(false);
	});

	test("a heavy storm ponds in a land pit, and the building there loses condition", () => {
		let { sim, site } = cityWithPit();
		let flooded = stormFlood(sim.world, 100, 3);

		expect(flooded.some((tile) => tile.x === site.x && tile.y === site.y)).toBe(true);
		damageFlooded(contextOf(sim.world), "storm", flooded);
		let plant = sim.world.buildingAt(site);
		if (plant?.condition === undefined) throw new Error("the plant kept a full condition");
		expect(conditionAt(plant.condition, sim.world.data.time)).toBeLessThan(FULL_CONDITION);
		expect(plant?.condition?.damage?.cause).toBe("flood");
	});

	test("a flooded building stops working until its water drains, longer for deeper water", () => {
		let { sim, site } = cityWithPit();
		let plant = sim.world.buildingAt(site);
		if (plant === undefined) throw new Error("no plant in the pit");
		let produced = () => sim.world.data.stats.electricity.produced;
		sim.advanceTo(DAY);
		expect(produced()).toBeGreaterThan(0);

		damageFlooded(contextOf(sim.world), "storm", [{ ...site, depth: 0.5 }]);
		expect(plant.flooded?.until).toBe(sim.world.data.time + 4 * DAY);
		expect(efficiency(plant, sim.world.content)).toBe(0);
		sim.advanceTo(DAY + HOUR);
		expect(produced()).toBe(0);

		sim.advanceTo(6 * DAY);
		expect(plant.flooded).toBeUndefined();
		expect(produced()).toBeGreaterThan(0);
	});

	test("a surge floods only ground below its level", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let low = floodOf(sim.world, { kind: "surge", start: 0, magnitude: 1, duration: 24 });
		let high = floodOf(sim.world, { kind: "surge", start: 0, magnitude: 7, duration: 24 });

		expect(low.length).toBeLessThanOrEqual(high.length);
		for (let tile of high) expect(tile.depth).toBeGreaterThan(0);
	});

	test("deeper water costs more condition, never more than all of it", () => {
		expect(damageFor(0.5)).toBeLessThan(damageFor(2));
		expect(damageFor(100)).toBe(FULL_CONDITION);
	});

	test("with hazards off nothing is ever damaged", () => {
		let sim = createSmallWorld(
			{ settings: { ...PRESETS.realistic, hazards: "off" } },
			{ trackChanges: false },
		);
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * YEAR);

		expect(damaged(sim.world)).toBe(0);
		expect(sim.snapshot().random.hazards).toBeUndefined();
	});

	test("a restored save meets the same hazards a straight run does", () => {
		let settings = { ...PRESETS.realistic, hazardFrequency: "frequent" as const };
		let start = () => {
			let sim = createSmallWorld({ settings }, { trackChanges: false });
			buildStarterUtilities(sim, layoutStarterCity(sim));
			return sim;
		};
		let straight = start();
		straight.advanceTo(2 * YEAR);
		let first = start();
		first.advanceTo(7 * MONTH);
		let resumed = Simulation.restore(first.snapshot(), { trackChanges: false });
		resumed.advanceTo(2 * YEAR);

		expect(resumed.snapshot()).toEqual(straight.snapshot());
	});
});
