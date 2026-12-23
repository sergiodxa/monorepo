/**
 * Checks the city's peak delay and the stretch the streets advisor names: read from the assigned
 * flows, queuing past capacity under the calibrated traffic, and named by the street it lies on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { congestion } from "./congestion";
import { explain } from "./diagnostics";
import { toCentavos } from "./money";
import { streetLabel } from "./streets";
import { delayFactor } from "./traffic";
import { segmentTimes } from "./zones";

/** A small city with one long street, every segment carrying `cars` an hour one way. */
function streetCity(cars: number, traffic: "calibrated" | "light" = "calibrated") {
	let sim = createSmallWorld({ width: 64, height: 128 }, { trackChanges: false });
	sim.world.data.config.settings.traffic = traffic;
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	sim.world.transfer(sim.world.data.city.external, account, toCentavos(1_000_000), "test-grant");
	sim.execute({
		type: "build-road",
		actor: sim.player,
		from: { x: 20, y: 4 },
		to: { x: 20, y: 100 },
	});
	let flows: Record<string, [number, number]> = {};
	for (let segment of Object.values(sim.world.data.roads.segments)) {
		segment.flow = cars;
		flows[segment.id] = [cars, 0];
	}
	sim.world.data.traffic = { method: "exact", flows, rounds: 1, run: null };
	return sim;
}

describe("delayFactor", () => {
	test("follows the BPR curve up to capacity and queues in a straight line past it", () => {
		expect(delayFactor(0.5, 0.15, 4, 2)).toBeCloseTo(1 + 0.15 * 0.5 ** 4, 12);
		expect(delayFactor(1.5, 0.15, 4, 2)).toBeCloseTo(1 + 0.15 + 2 * 0.5, 12);
		expect(delayFactor(1.5, 0.15, 4, 0)).toBeCloseTo(1 + 0.15 * 1.5 ** 4, 12);
	});
});

describe("congestion", () => {
	test("reads empty roads as no delay and names no stretch", () => {
		let { ratio, worst } = congestion(streetCity(0).world);

		expect(ratio).toBe(1);
		expect(worst).toBeNull();
	});

	test("names the street of the stretch that queues the most, once it carries more than it takes", () => {
		let sim = streetCity(1_200);
		let segments = Object.values(sim.world.data.roads.segments);
		let longest = segments.reduce((found, segment) =>
			segmentTimes(sim.world, segment, 1).free > segmentTimes(sim.world, found, 1).free
				? segment
				: found,
		);

		let { ratio, worst } = congestion(sim.world);

		expect(ratio).toBeGreaterThan(1.5);
		expect(worst?.segment).toBe(longest.id);
		expect(worst?.street).toBe(streetLabel(longest));
		expect(worst?.cars).toBe(1_200);
		expect(worst?.capacity).toBe(800);
	});

	test("leaves a street below its capacity unnamed", () => {
		expect(congestion(streetCity(700).world).worst).toBeNull();
	});

	test("queues in a straight line past capacity where the light curve climbs to the fourth power", () => {
		let timesOn = (traffic: "calibrated" | "light") => {
			let sim = streetCity(1_600, traffic);
			let street = Object.values(sim.world.data.roads.segments).find(
				(segment) => segment.design === "street-2" && segmentTimes(sim.world, segment, 1).free > 0,
			);
			if (street === undefined) throw new Error("No street to measure");
			let { free, peak } = segmentTimes(sim.world, street, 1_600);
			return peak / free;
		};

		expect(timesOn("calibrated")).toBeCloseTo(1 + 0.15 + 2 * (1_600 / 800 - 1), 9);
		expect(timesOn("light")).toBeCloseTo(1 + 0.15 * (1_600 / 800) ** 4, 9);
	});

	test("the day's report tells the player the street, its cars and the minutes lost", () => {
		let sim = streetCity(1_200);
		let worst = congestion(sim.world).worst;
		let diagnostics = { ...sim.world.diagnostics, traffic: { worst } };

		let messages = explain(diagnostics).filter((line) => line.id === "traffic.worst-stretch");

		expect(messages).toEqual([
			{
				id: "traffic.worst-stretch",
				params: {
					street: worst?.street,
					cars: 1_200,
					capacity: 800,
					minutes: worst?.minutes,
				},
			},
		]);
	});
});
