/**
 * Tests for the care long exposure adds: a home in clean air adds none, one downwind of a plant
 * adds care its source is named for, the burden follows exposure over years, and a game that
 * ignores exposure needs only what its residents' ages call for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Building } from "./types";
import type { World } from "./world";

import { DAY } from "./calendar";
import { AGE_BANDS } from "./demography";
import {
	BURDEN_MONTHS,
	exposureFactors,
	exposureTarget,
	MAX_EXPOSURE_BURDEN,
	nextBurden,
	noBurden,
	sewageFactors,
} from "./exposure-care";
import { seedQualified } from "./qualifications";
import { PRESETS } from "./settings";
import { healthcare } from "./systems/healthcare";

/** A town of `residents` people under `exposureCare`, with nobody housed in any building yet. */
function town(residents: number, exposureCare: "counted" | "ignored" = "counted"): World {
	let settings = { ...PRESETS.realistic, staffing: "any" as const, exposureCare };
	let world = createSmallWorld({ settings }).world;
	let shares = [0.07, 0.13, 0.15, 0.3, 0.23, 0.09, 0.03];
	let cohorts = shares.map((share) => Math.round(share * residents));
	world.data.population[world.municipality] = {
		cohorts,
		qualified: seedQualified(cohorts, AGE_BANDS),
	};
	return world;
}

/** An operating, served building of `type` at `x`, `y` housing `residents`. */
function place(world: World, type: string, x: number, y: number, residents = 0): Building {
	let building: Building = {
		id: world.nextId("b"),
		type,
		x,
		y,
		width: 1,
		height: 1,
		owner: world.data.governments[world.data.player.government]?.account ?? "",
		status: "operating",
		network: 0,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents,
		workers: 0,
	};
	world.addBuilding(building);
	return building;
}

/** The month's need of every kind once healthcare has allocated a day. */
function needOf(world: World) {
	healthcare.phases.allocate?.({ world, request: (() => 0) as never });
	return world.data.stats.healthcare.byKind;
}

describe("the burden", () => {
	test("is none for homes that breathe the region's background air in quiet streets", () => {
		let world = town(100);
		place(world, "house", 60, 10, 100);

		expect(exposureTarget(world)).toEqual(noBurden());
	});

	test("is none in a city nobody lives in", () => {
		expect(exposureTarget(town(0))).toBeNull();
	});

	test("follows exposure over years, its sources adding up to it", () => {
		let target = { burden: 0.24, bySource: { traffic: 0.12, industry: 0.12, other: 0 } };
		let burden = nextBurden(undefined, target);

		expect(burden.burden).toBeCloseTo(0.24 / BURDEN_MONTHS);
		expect(burden.bySource.traffic + burden.bySource.industry).toBeCloseTo(burden.burden);

		for (let month = 1; month < 5 * 12; month++) burden = nextBurden(burden, target);

		expect(burden.burden).toBeGreaterThan(0.2);
		expect(burden.burden).toBeLessThan(0.24);
	});

	test("raises emergencies and beds by the burden, visits by half and operations not at all", () => {
		let factors = exposureFactors({ ...noBurden(), burden: 0.2 });

		expect(factors.emergency).toBeCloseTo(1.2);
		expect(factors.inpatient).toBeCloseTo(1.2);
		expect(factors.primary).toBeCloseTo(1.1);
		expect(factors.surgery).toBe(1);
	});

	test("names the power plant beside a home, an industrial source, as the source of what it adds, within the cap", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		sim.advanceTo(3 * DAY);
		let world = sim.world;
		world.data.stats.electricity = { ...world.data.stats.electricity, supply: 400, demand: 200 };
		let plant = world.buildings().find((building) => building.type === "generator");
		if (plant === undefined) throw new Error("no generator in the starter city");
		for (let building of world.buildings()) building.residents = 0;
		place(world, "house", plant.x, plant.y, 100);
		let target = exposureTarget(world);

		expect(target?.burden).toBeGreaterThan(0);
		expect(target?.burden).toBeLessThanOrEqual(MAX_EXPOSURE_BURDEN);
		expect(target?.bySource.industry).toBeGreaterThan(target?.bySource.traffic ?? 0);
		expect(target?.bySource.industry).toBeGreaterThan(target?.bySource.other ?? 0);
	});
});

describe("sewage at the door", () => {
	test("raises visits by up to a tenth and leaves operations as they are", () => {
		expect(sewageFactors(0, 1000).primary).toBe(1);
		expect(sewageFactors(1000, 1000).primary).toBeCloseTo(1.1);
		expect(sewageFactors(500, 1000).primary).toBeCloseTo(1.05);
		expect(sewageFactors(1000, 1000).emergency).toBeCloseTo(1.05);
		expect(sewageFactors(1000, 1000).surgery).toBe(1);
		expect(sewageFactors(10, 0).primary).toBe(1);
	});
});

describe("care need", () => {
	/** Each kind's need with no burden and with a burden of `burden`, under `rules`. */
	function needs(burden: number, rules: "counted" | "ignored") {
		let world = town(20_000, rules);
		let clean = needOf(world);
		world.data.stats.healthcare.exposure = {
			burden,
			bySource: { traffic: burden, industry: 0, other: 0 },
		};
		return { clean, exposed: needOf(world) };
	}

	test("rises with the burden in a game that counts exposure", () => {
		let { clean, exposed } = needs(0.2, "counted");

		expect(exposed?.emergency.need).toBeCloseTo((clean?.emergency.need ?? 0) * 1.2, -1);
		expect(exposed?.primary.need).toBeCloseTo((clean?.primary.need ?? 0) * 1.1, -1);
		expect(exposed?.surgery.need).toBe(clean?.surgery.need);
	});

	test("stays what the residents' ages call for in a game that ignores exposure", () => {
		let { clean, exposed } = needs(0.2, "ignored");

		expect(exposed).toEqual(clean);
	});

	test("carries the burden from day to day until the month moves it", () => {
		let world = town(1_000);
		world.data.stats.healthcare.exposure = { ...noBurden(), burden: 0.1 };
		needOf(world);

		expect(world.data.stats.healthcare.exposure?.burden).toBe(0.1);
	});
});
