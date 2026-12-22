/**
 * Tests for the city's air and noise: a generator fouls the air downwind more than upwind and
 * goes quiet when it stops, busy roads are louder than quiet ones, fields kept up to date change
 * by change equal ones rebuilt from a restored save, and residents' exposure weighs each home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test, vi } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Pollution } from "./pollution";
import type { Building } from "./types";

import { DAY, HOUR, MONTH } from "./calendar";
import { BUILDING_TYPES, VEGETATION } from "./catalog";
import { Simulation } from "./engine";
import { decibels, Field } from "./environment";
import {
	buildingEmission,
	cellOf,
	exposureBySource,
	exposureInCell,
	exposureAt,
	AIR_TURN_MINUTES,
	noiseAt,
	NOX_BACKGROUND,
	PM25_BACKGROUND,
	pollutionOf,
	populationExposure,
	segmentEmission,
	SOURCE_KINDS,
} from "./pollution";
import { World } from "./world";

/** The starter city's utilities running for a few days, with its generator. */
function cityWithGenerator(): { sim: Simulation; generator: Building } {
	let sim = createSmallWorld({}, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(3 * DAY);
	let generator = sim.world.buildings().find((building) => building.type === "generator");
	if (generator === undefined) throw new Error("no generator in the starter city");
	sim.world.data.stats.electricity = {
		...sim.world.data.stats.electricity,
		supply: 400,
		demand: 200,
	};
	return { sim, generator };
}

/** Every cell's values, for comparing two worlds' fields exactly. */
function valuesOf(pollution: Pollution): number[] {
	let values: number[] = [];
	let fields = SOURCE_KINDS.flatMap((kind) => {
		let { pm25, nox, noise } = pollution.sources[kind];
		return [pm25, nox, noise];
	});
	for (let field of [...fields, pollution.trees]) {
		for (let y = 0; y < field.height; y++) {
			for (let x = 0; x < field.width; x++) values.push(field.get(x, y));
		}
	}
	return values;
}

describe("emissions", () => {
	test("every industrial, power and port type says how loud it is", () => {
		let loud = Object.values(BUILDING_TYPES).filter(
			(type) =>
				["industrial", "power", "port"].includes(type.category) &&
				(type.capabilities.electricityProduction === undefined ||
					type.requires?.includes("diesel-generation")),
		);

		expect(loud.length).toBeGreaterThan(0);
		for (let type of loud) expect(type.capabilities.soundPower, type.id).toBeGreaterThan(0);
	});

	test("a working generator burns diesel into PM2.5 and NOx; a stopped one emits nothing", () => {
		let { sim, generator } = cityWithGenerator();
		sim.world.data.stats.electricity = {
			...sim.world.data.stats.electricity,
			supply: 400,
			demand: 200,
		};
		let running = buildingEmission(sim.world, generator);
		expect(running.pm25).toBeGreaterThan(0);
		expect(running.nox).toBeGreaterThan(running.pm25);
		expect(running.sound).toBeGreaterThan(0);

		generator.flooded = { until: sim.world.data.time + DAY };
		expect(buildingEmission(sim.world, generator)).toEqual({ pm25: 0, nox: 0, sound: 0 });
	});

	test("a road with more vehicles is louder and dirtier", () => {
		let { sim } = cityWithGenerator();
		let segment = Object.values(sim.world.data.roads.segments)[0];
		if (segment === undefined) throw new Error("no road");
		sim.world.data.stats.commuteCarKm = 1;
		segment.flow = 100;
		let quiet = segmentEmission(sim.world, segment);
		segment.flow = 1_000;
		let busy = segmentEmission(sim.world, segment);

		expect(busy.pm25).toBeGreaterThan(quiet.pm25);
		expect(busy.sound).toBeGreaterThan(quiet.sound);
	});

	test("a motorway is loud with through traffic even when no commuter uses it", () => {
		let { sim } = cityWithGenerator();
		let segment = Object.values(sim.world.data.roads.segments)[0];
		if (segment === undefined) throw new Error("no road");
		sim.world.data.stats.commuteCarKm = 1;
		segment.flow = 0;
		segment.design = "street-2";
		expect(segmentEmission(sim.world, segment).sound).toBe(0);

		segment.design = "motorway-6";
		expect(decibels(segmentEmission(sim.world, segment).sound)).toBeGreaterThan(80);
	});
});

describe("fields", () => {
	test("the air near a generator is dirtier than the background, more downwind than upwind", () => {
		let { sim, generator } = cityWithGenerator();
		sim.world.data.weather = { ...sim.world.data.weather, windSpeed: 4, windFrom: 270 };
		let pollution = pollutionOf(sim.world);
		let cell = cellOf({ x: generator.x, y: generator.y });

		let air = (at: { x: number; y: number }) => exposureInCell(pollution, at);
		expect(air(cell).pm25).toBeGreaterThan(PM25_BACKGROUND);
		expect(air(cell).nox).toBeGreaterThan(NOX_BACKGROUND);
		expect(air({ x: cell.x + 3, y: cell.y }).pm25).toBeGreaterThan(
			air({ x: cell.x - 3, y: cell.y }).pm25,
		);
		expect(noiseAt(pollution, cell)).toBeGreaterThan(
			noiseAt(pollution, { x: cell.x + 6, y: cell.y }),
		);
	});

	test("fields kept up to date change by change equal those of a restored save", () => {
		let { sim, generator } = cityWithGenerator();
		pollutionOf(sim.world);
		generator.flooded = { until: sim.world.data.time + DAY };
		pollutionOf(sim.world);
		delete generator.flooded;
		let segment = Object.values(sim.world.data.roads.segments)[0];
		if (segment !== undefined) segment.flow += 37;
		sim.world.data.stats.commuteCarKm = 1;
		let kept = valuesOf(pollutionOf(sim.world));

		let restored = World.fromJSON(sim.world.toJSON());

		expect(valuesOf(pollutionOf(restored))).toEqual(kept);
	});

	test("a new month's wind spreads the air again and leaves the noise as it was", () => {
		let { sim } = cityWithGenerator();
		let segment = Object.values(sim.world.data.roads.segments)[0];
		if (segment !== undefined) segment.flow += 37;
		sim.world.data.weather = { ...sim.world.data.weather, windSpeed: 4, windFrom: 270 };
		pollutionOf(sim.world);
		let stamp = vi.spyOn(Field.prototype, "stamp");
		sim.world.data.weather = { ...sim.world.data.weather, windSpeed: 7, windFrom: 90 };
		let pollution = pollutionOf(sim.world);
		let blown = valuesOf(pollution);
		let noise = SOURCE_KINDS.map((kind) => pollution.sources[kind].noise);
		let restamped = stamp.mock.contexts.filter((field) => noise.includes(field as Field));
		stamp.mockRestore();

		expect(restamped).toHaveLength(0);
		expect(blown).toEqual(valuesOf(pollutionOf(World.fromJSON(sim.world.toJSON()))));
	});

	test("next month's wind is spread a slice an hour through the month's last day", () => {
		let { sim } = cityWithGenerator();
		let months = sim.world.data.config.climate.months;
		months.forEach((month, index) => {
			month.windSpeed = index % 2 === 0 ? 4 : 7;
			month.windFrom = index % 2 === 0 ? 270 : 90;
		});
		sim.advanceTo(MONTH - AIR_TURN_MINUTES - HOUR);
		let whole = vi.spyOn(Field.prototype, "stamp");
		pollutionOf(World.fromJSON(sim.world.toJSON()));
		let wholeMap = whole.mock.calls.length;
		whole.mockRestore();

		let busiest = 0;
		while (sim.world.data.time < MONTH) {
			let stamp = vi.spyOn(Field.prototype, "stamp");
			sim.advance(1);
			busiest = Math.max(busiest, stamp.mock.calls.length);
			stamp.mockRestore();
		}

		expect(sim.world.data.weather).toMatchObject({ windSpeed: 7, windFrom: 90 });
		expect(busiest).toBeLessThan(wholeMap);
		expect(valuesOf(pollutionOf(sim.world))).toEqual(
			valuesOf(pollutionOf(World.fromJSON(sim.world.toJSON()))),
		);
	});

	test("a game loaded in a month's last day switches to the same air at the month's start", () => {
		let { sim } = cityWithGenerator();
		let months = sim.world.data.config.climate.months;
		months.forEach((month, index) => {
			month.windSpeed = index % 2 === 0 ? 4 : 7;
			month.windFrom = index % 2 === 0 ? 270 : 90;
		});
		sim.advanceTo(MONTH - AIR_TURN_MINUTES / 2);
		let restored = Simulation.restore(sim.world.toJSON());
		sim.advanceTo(MONTH + HOUR);
		restored.advanceTo(MONTH + HOUR);

		expect(valuesOf(pollutionOf(restored.world))).toEqual(valuesOf(pollutionOf(sim.world)));
	});

	test("new trees redraw only what the trees take out of the air", () => {
		let { sim, generator } = cityWithGenerator();
		pollutionOf(sim.world);
		let stamp = vi.spyOn(Field.prototype, "stamp");
		for (let x = 0; x < 6; x++) {
			sim.world.setTile("vegetation", { x: generator.x + x, y: generator.y + 8 }, VEGETATION.trees);
		}
		let planted = valuesOf(pollutionOf(sim.world));
		let stamps = stamp.mock.calls.length;
		stamp.mockRestore();

		expect(stamps).toBe(1);
		expect(planted).toEqual(valuesOf(pollutionOf(World.fromJSON(sim.world.toJSON()))));
	});

	test("a stopped generator leaves the air as it was without it", () => {
		let { sim, generator } = cityWithGenerator();
		let cell = cellOf({ x: generator.x, y: generator.y });
		let running = exposureInCell(pollutionOf(sim.world), cell).pm25;
		generator.flooded = { until: sim.world.data.time + DAY };

		expect(exposureInCell(pollutionOf(sim.world), cell).pm25).toBeLessThan(running);
	});
});

describe("exposure", () => {
	test("tells a generator's air and noise apart from traffic's", () => {
		let { sim, generator } = cityWithGenerator();
		let near = exposureBySource(sim.world, { x: generator.x, y: generator.y });

		expect(near.industry.pm25).toBeGreaterThan(0);
		expect(near.industry.noise).toBeGreaterThan(near.other.noise);
		expect(near.traffic.noise).toBeGreaterThan(0);
	});

	test("a park cleans a little of its own air", () => {
		let { sim, generator } = cityWithGenerator();
		let tile = { x: generator.x + 8, y: generator.y + 8 };
		let before = exposureAt(sim.world, tile).pm25;
		sim.world.addBuilding({
			id: "park-test",
			type: "park",
			x: tile.x,
			y: tile.y,
			width: 2,
			height: 2,
			owner: "government",
			status: "operating",
			network: null,
			connected: true,
			service: { electricity: 1, water: 1 },
			residents: 0,
			workers: 0,
		});

		expect(exposureAt(sim.world, tile).pm25).toBeLessThan(before);
	});

	test("is null with nobody home, and weighs each home by its residents", () => {
		let { sim } = cityWithGenerator();
		expect(populationExposure(sim.world)).toBeNull();

		let homes = sim.world.buildings().filter((building) => building.type !== "generator");
		let home = homes[0];
		if (home === undefined) throw new Error("no building");
		home.residents = 10;
		let exposure = populationExposure(sim.world);

		expect(exposure?.pm25).toBeGreaterThanOrEqual(PM25_BACKGROUND);
		expect(exposure?.noise).toBeGreaterThanOrEqual(0);
	});

	test("the month's exposure is reported once people live in the city", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let home = sim.world.buildings()[0];
		if (home === undefined) throw new Error("no building");
		home.residents = 5;
		sim.advanceTo(31 * DAY);

		expect(sim.world.data.stats.exposure?.pm25).toBeGreaterThan(0);
	});
});
