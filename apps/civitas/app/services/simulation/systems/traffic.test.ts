/**
 * Tests for the peak hour: the starter city's commutes load its roads with whole passenger-car
 * units, the same on every run; a large city's week of junction assignment switches by size,
 * survives a save and load, and leaves travel times to follow the roads at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { World } from "../world";

import { HOUR, MONTH, WEEK } from "../calendar";
import { Simulation } from "../engine";
import { peakFactor } from "../traffic-model";
import { EXACT_BELOW, JUNCTION_ABOVE } from "../traffic-run";
import { freeFlowSkims, segmentMeters, travelSkims } from "../zones";

import { advanceTraffic, COMMUTING_DAYS_PER_MONTH, PEAK_HOUR_SHARE } from "./traffic";

/** The starter city two months in, on a map wide enough to hold several districts. */
function starterCity() {
	let sim = createSmallWorld({ width: 96, height: 64 }, { trackChanges: false });
	layoutStarterCity(sim);
	sim.advanceTo(2 * MONTH);
	return sim;
}

/** Runs the traffic system alone over hours `from` to `to` of the week starting at `start`. */
function runHours(world: World, start: number, from: number, to: number) {
	for (let hour = from; hour < to; hour++) {
		world.data.time = start + hour * HOUR;
		advanceTraffic(world);
	}
}

/** The next week's start after `time`. */
function nextWeek(time: number): number {
	return (Math.floor(time / WEEK) + 1) * WEEK;
}

/** The flows, car-km and traffic state a world ends with, to compare runs. */
function outcome(world: World) {
	return JSON.stringify({
		flows: Object.values(world.data.roads.segments).map((segment) => segment.flow),
		carKm: world.data.stats.commuteCarKm,
		traffic: world.data.traffic,
	});
}

describe("traffic", () => {
	test("stores each segment's peak flow as whole passenger-car units, the same every run", () => {
		let flows = (sim: ReturnType<typeof starterCity>) =>
			Object.values(sim.world.data.roads.segments).map((segment) => segment.flow);
		let first = flows(starterCity());

		expect(first.every((flow) => Number.isInteger(flow) && flow >= 0)).toBe(true);
		expect(flows(starterCity())).toEqual(first);
	});

	test("no district pair is quicker congested than at free flow", () => {
		let sim = starterCity();
		let free = freeFlowSkims(sim.world).minutes.flat();
		let congested = travelSkims(sim.world).minutes.flat();
		congested.forEach((minutes, index) => {
			expect(minutes).toBeGreaterThanOrEqual(free[index] ?? 0);
		});
	});

	test("a one-district town's regional commuters load the road to the highway", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		sim.advanceTo(2 * MONTH);
		let { commuters, inboundCommuters } = sim.world.data.stats;
		expect(commuters + inboundCommuters).toBeGreaterThan(0);

		let row = sim.world.data.config.height / 2;
		let [highway] = sim.world.network().segmentsAt({ x: 2, y: row });
		expect(sim.world.data.roads.segments[highway ?? ""]?.flow).toBeGreaterThan(0);
	});

	test("counts a month of commuting car-km from the peak hour's assigned trips", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		expect(sim.world.data.stats.commuteCarKm ?? 0).toBe(0);
		layoutStarterCity(sim);
		sim.advanceTo(2 * MONTH);

		let busier = 0;
		for (let segment of Object.values(sim.world.data.roads.segments)) {
			let km = segmentMeters(sim.world, segment) / 1000;
			busier += Math.max(0, segment.flow - 0.5) * km;
		}
		let month = (peakKm: number) => (peakKm / PEAK_HOUR_SHARE) * 2 * COMMUTING_DAYS_PER_MONTH;
		let carKm = sim.world.data.stats.commuteCarKm ?? 0;
		expect(carKm).toBeGreaterThan(0);
		expect(carKm).toBeGreaterThanOrEqual(month(busier) / peakFactor(sim.world));
	});

	test("a one-district town's commutes load its own streets, not only the highway", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		sim.advanceTo(2 * MONTH);
		let streets = Object.values(sim.world.data.roads.segments).filter(
			(segment) => segment.design === "street-2",
		);
		expect(streets.some((segment) => segment.flow > 0)).toBe(true);
	});

	test("a city switches to junctions at its size and back only clearly below it", () => {
		let { world } = starterCity();
		let start = nextWeek(world.data.time);
		let methodAt = (week: number, population: number) => {
			world.data.stats.population = population;
			runHours(world, start + week * WEEK, 0, 1);
			return world.data.traffic?.method;
		};
		expect(methodAt(0, JUNCTION_ABOVE - 1)).toBe("exact");
		expect(methodAt(1, JUNCTION_ABOVE)).toBe("junction");
		expect(methodAt(2, EXACT_BELOW)).toBe("junction");
		expect(methodAt(3, EXACT_BELOW - 1)).toBe("exact");
	});

	test("a junction week saved and loaded halfway publishes what an unbroken week does", () => {
		let sim = starterCity();
		let world = sim.world;
		world.data.stats.population = JUNCTION_ABOVE;
		let start = nextWeek(world.data.time);
		runHours(world, start, 0, WEEK / HOUR);
		runHours(world, start + WEEK, 0, WEEK / HOUR / 2);
		expect(world.data.traffic?.run?.done).toBeGreaterThan(0);
		let loaded = Simulation.restore(sim.snapshot(), { trackChanges: false }).world;

		runHours(world, start + WEEK, WEEK / HOUR / 2, WEEK / HOUR + 1);
		runHours(loaded, start + WEEK, WEEK / HOUR / 2, WEEK / HOUR + 1);

		expect(outcome(loaded)).toBe(outcome(world));
		expect(world.data.traffic?.method).toBe("junction");
	});

	test("junction assignment drives about as far as the exact one", () => {
		let exact = starterCity().world;
		let junction = starterCity().world;
		junction.data.stats.population = JUNCTION_ABOVE;
		let start = nextWeek(junction.data.time);
		runHours(exact, start, 0, 1);
		runHours(junction, start, 0, 2 * (WEEK / HOUR) + 1);

		let exactKm = exact.data.stats.commuteCarKm ?? 0;
		expect(exactKm).toBeGreaterThan(0);
		expect(Math.abs((junction.data.stats.commuteCarKm ?? 0) / exactKm - 1)).toBeLessThan(0.1);
	});

	test("during a junction week closed roads empty and change travel times at once", () => {
		let { world } = starterCity();
		world.data.stats.population = JUNCTION_ABOVE;
		let start = nextWeek(world.data.time);
		runHours(world, start, 0, WEEK / HOUR);
		runHours(world, start + WEEK, 0, 10);
		let segments = Object.values(world.data.roads.segments);
		let streets = segments.filter((segment) => segment.design === "street-2");
		let open = segments.filter((segment) => segment.design !== "street-2");
		let flows = open.map((segment) => segment.flow);
		let before = freeFlowSkims(world).minutes.flat();
		expect(streets.some((segment) => segment.flow > 0)).toBe(true);
		for (let segment of streets) {
			segment.outage = { since: world.data.time, until: world.data.time + 3 * WEEK };
		}

		expect(freeFlowSkims(world).minutes.flat()).not.toEqual(before);
		runHours(world, start + WEEK, 10, 11);
		expect(streets.map((segment) => segment.flow).every((flow) => flow === 0)).toBe(true);
		expect(open.map((segment) => segment.flow)).toEqual(flows);
		runHours(world, start + 2 * WEEK, 0, 1);
		expect(streets.map((segment) => segment.flow).every((flow) => flow === 0)).toBe(true);
	});

	test("a road closed in a small city empties within the hour", () => {
		let { world } = starterCity();
		let start = nextWeek(world.data.time);
		runHours(world, start, 0, 1);
		let busy = Object.values(world.data.roads.segments).find((segment) => segment.flow > 0);
		expect(busy).toBeDefined();
		if (busy === undefined) return;
		busy.outage = { since: world.data.time, until: world.data.time + WEEK };
		runHours(world, start, 1, 2);
		expect(busy.flow).toBe(0);
	});
});
