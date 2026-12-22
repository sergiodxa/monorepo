/**
 * Tests for the river's quality: an outfall dirties the stretches below it and not those above,
 * and what settles on the bed keeps the water above clean for years after it stops.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { layoutStarterCity } from "~/app/test/simulation";

import type { Command } from "./commands";

import { DAY, MONTH } from "./calendar";
import { shoreSiteNear } from "./commands";
import { Simulation } from "./engine";
import { buildStarterUtilities } from "./layouts";
import { BACKGROUND_BOD, riverCourse, riverDay, riverGrade, riverReaches } from "./river-quality";
import { DEFAULT_SETTINGS } from "./settings";

/** The growth seed's starter town on an open map, three months in, before any outfall. */
function town(): Simulation {
	let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const };
	let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(3 * MONTH);
	return sim;
}

/** A spot for `building` on the river's north bank at column `x`, or null when none fits. */
function bank(sim: Simulation, building: string, x: number): { x: number; y: number } | null {
	let top = Math.min(
		...riverCourse(sim.world)
			.tiles.filter((tile) => tile.x === x)
			.map((tile) => tile.y),
	);
	return shoreSiteNear(sim.world, sim.player, building, { x, y: top - 2 });
}

/** Sends `command`, failing the test with its refusal when it is refused. */
function run(sim: Simulation, command: Command) {
	let result = sim.execute(command);
	if (isFailure(result)) throw new Error(`refused: ${JSON.stringify(result.error)}`);
}

describe("river quality", () => {
	test("reads each stretch by its oxygen demand", () => {
		expect(riverGrade(2)).toBe("good");
		expect(riverGrade(5)).toBe("fair");
		expect(riverGrade(10)).toBe("poor");
		expect(riverGrade(20)).toBe("foul");
	});

	test("an outfall on the river dirties the stretches below it and leaves those above clean", () => {
		let sim = town();
		let spot = shoreSiteNear(sim.world, sim.player, "sewageOutfall", { x: 364, y: 302 });
		if (spot === null) throw new Error("no river bank near the town");
		run(sim, {
			type: "place-building",
			actor: sim.player,
			building: "sewageOutfall",
			...spot,
			connect: true,
		});
		run(sim, { type: "sewer-neighbourhood", actor: sim.player });
		for (let building of sim.world.buildings()) {
			if (building.status === "construction") building.status = "operating";
		}
		sim.advanceTo(sim.world.data.time + 60 * DAY);

		let reaches = riverReaches(sim.world);
		let below = reaches.findIndex((reach) => reach.from <= spot.x && spot.x <= reach.to);
		expect(below).toBeGreaterThan(0);
		for (let reach of reaches.slice(0, below)) expect(reach.bod).toBeCloseTo(BACKGROUND_BOD, 6);
		expect(reaches[below]?.bod).toBeGreaterThan(BACKGROUND_BOD + 0.05);
		expect(sim.world.data.riverQuality?.bed[below]).toBeGreaterThan(0);
		expect(sim.world.data.stats.sanitation?.river).toBeGreaterThan(BACKGROUND_BOD);
	});

	test("a town is warned before drawing water below its own outfall, or discharging above it", () => {
		let sim = town();
		let near = (x: number) => bank(sim, "waterPump", x);
		let outfall = bank(sim, "sewageOutfall", 364);
		let below = near(400);
		let above = near(320);
		if (outfall === null || below === null || above === null) throw new Error("no river bank");
		let pump = (at: { x: number; y: number }): Command => ({
			type: "place-building",
			actor: sim.player,
			building: "waterPump",
			...at,
		});
		run(sim, { type: "place-building", actor: sim.player, building: "sewageOutfall", ...outfall });

		let downstream = sim.preview(pump(below));
		if (isFailure(downstream)) throw new Error(JSON.stringify(downstream.error));
		expect(downstream.data.warnings?.map((each) => each.id)).toEqual([
			"command.intake-below-outfall",
		]);
		let upstream = sim.preview(pump(above));
		if (isFailure(upstream)) throw new Error(JSON.stringify(upstream.error));
		expect(upstream.data.warnings).toBeUndefined();

		run(sim, pump(below));
		let second = bank(sim, "sewageOutfall", 340);
		if (second === null) throw new Error("no river bank");
		let discharge = sim.preview({
			type: "place-building",
			actor: sim.player,
			building: "sewageOutfall",
			...second,
		});
		if (isFailure(discharge)) throw new Error(JSON.stringify(discharge.error));
		expect(discharge.data.warnings?.map((each) => each.id)).toEqual([
			"command.outfall-above-intake",
		]);
	});

	test("what lies on the bed keeps the water above clean for years after the source stops", () => {
		let sim = town();
		riverDay(sim.world);
		let quality = sim.world.data.riverQuality;
		if (quality === undefined) throw new Error("no river quality");
		quality.bed[0] = 2_000_000;
		let after = (days: number) => {
			for (let day = 0; day < days; day++) riverDay(sim.world);
			return sim.world.data.riverQuality?.bod[0] ?? 0;
		};
		let weeks = after(60);
		let years = after(3 * 365);
		expect(riverGrade(weeks)).not.toBe("good");
		expect(years).toBeGreaterThan(BACKGROUND_BOD);
		expect(years).toBeLessThan(weeks);
		expect(years - BACKGROUND_BOD).toBeGreaterThan((weeks - BACKGROUND_BOD) / 3);
	});

	test("a game without sanitation keeps no river quality", () => {
		let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const, sanitation: "off" as const };
		let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
		sim.advanceTo(2 * MONTH);
		expect(riverCourse(sim.world).reaches).toBeGreaterThan(0);
		expect(sim.world.data.riverQuality).toBeUndefined();
		expect(riverReaches(sim.world)).toEqual([]);
	});
});
