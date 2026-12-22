/**
 * Tests for the weekly peak hour: the starter city's commutes load its roads with whole
 * passenger-car units, the same on every run, and the loaded roads take longer to cross.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { MONTH } from "../calendar";
import { freeFlowSkims, segmentMeters, travelSkims } from "../zones";

import { COMMUTING_DAYS_PER_MONTH, PEAK_HOUR_SHARE } from "./traffic";

/** The starter city two months in, on a map wide enough to hold several districts. */
function starterCity() {
	let sim = createSmallWorld({ width: 96, height: 64 }, { trackChanges: false });
	layoutStarterCity(sim);
	sim.advanceTo(2 * MONTH);
	return sim;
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
		expect(carKm).toBeGreaterThanOrEqual(month(busier));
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
});
