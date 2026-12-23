/**
 * Tests for commute minutes: each home district's commuters averaged over the jobs they reach,
 * split between car, bus and walking or cycling, slower and jammed when its roads are busy, bus
 * riders counted at clock minutes door to door, and people without a car riding where allowed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { GameSettings } from "./settings";

import { ACTIVE_PACES, activeMinutes, busSkims, DEPOT_TYPE, freezeService } from "./buses";
import { DAY, WEEK } from "./calendar";
import { CAR_TERMINAL_MINUTES, commuteMinutes } from "./commute";
import { congestion } from "./congestion";
import { toCentavos } from "./money";
import { CAR_SHARE } from "./systems/traffic";
import { carShareAt } from "./traffic-model";
import { districtOf, travelSkims } from "./zones";

/**
 * A tall map with homes at its north end and jobs at its south, joined by one long road; its
 * peak holds commutes alone unless `traffic` says otherwise.
 */
function corridorCity(
	transitRiders: GameSettings["transitRiders"] = "everyone",
	traffic: GameSettings["traffic"] = "light",
) {
	let sim = createSmallWorld({ width: 64, height: 320 }, { trackChanges: false });
	sim.world.data.config.settings.transitRiders = transitRiders;
	sim.world.data.config.settings.traffic = traffic;
	delete sim.world.data.limits;
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	sim.world.transfer(sim.world.data.city.external, account, toCentavos(5_000_000), "test-grant");
	for (let [from, to] of [
		[4, 120],
		[120, 240],
		[240, 314],
	] as const) {
		sim.execute({
			type: "build-road",
			actor: sim.player,
			from: { x: 20, y: from },
			to: { x: 20, y: to },
		});
	}
	let homes = placeNear(sim, 10);
	let jobs = placeNear(sim, 300);
	let depot = placeNear(sim, 160).id;
	sim.advanceTo(WEEK + DAY);
	homes.residents = 4000;
	sim.world.setWorkers(jobs, 4000);
	return { sim, homes, jobs, depot };
}

/** Places a building at the first free site near row `y`, to stand in for homes or jobs. */
function placeNear(sim: Simulation, y: number) {
	for (let row = y; row < y + 40; row++) {
		for (let x of [21, 16]) {
			let placed = sim.execute({
				type: "place-building",
				actor: sim.player,
				building: DEPOT_TYPE,
				x,
				y: row,
			});
			let building = sim.world.buildingAt({ x, y: row });
			if (isSuccess(placed) && building !== undefined) return building;
		}
	}
	throw new Error(`No site near row ${y}`);
}

describe("commuteMinutes", () => {
	test("averages the home district's drivers and walkers over the road to their jobs", () => {
		let { sim, homes, jobs } = corridorCity();
		let from = districtOf(sim.world, homes);
		let to = districtOf(sim.world, jobs);
		let skims = travelSkims(sim.world);

		let row = commuteMinutes(sim.world).find((commute) => commute.district === from);

		expect(row?.residents).toBe(4000);
		expect(row?.shares).toEqual({ car: CAR_SHARE, bus: 0, walk: 1 - CAR_SHARE });
		expect(row?.byMode.car).toBeCloseTo((skims.minutes[from]?.[to] ?? 0) + CAR_TERMINAL_MINUTES, 6);
		expect(row?.jammed).toBeCloseTo(0, 9);
		let km = skims.km[from]?.[to] ?? 0;
		let walking = ACTIVE_PACES.reduce(
			(sum, pace) => sum + pace.share * activeMinutes(km, pace.kmh),
			0,
		);
		expect(row?.byMode.walk).toBeCloseTo(walking, 6);
		expect(row?.minutes).toBeCloseTo(
			CAR_SHARE * (row?.byMode.car ?? 0) + (1 - CAR_SHARE) * (row?.byMode.walk ?? 0),
			6,
		);
	});

	test("lengthens the drive when the road is busy", () => {
		let { sim, homes } = corridorCity();
		let from = districtOf(sim.world, homes);
		let before = commuteMinutes(sim.world).find((commute) => commute.district === from);
		for (let segment of Object.values(sim.world.data.roads.segments)) segment.flow = 2_000;
		sim.world.data.time += 1;

		let after = commuteMinutes(sim.world).find((commute) => commute.district === from);

		expect(after?.byMode.car).toBeGreaterThan((before?.byMode.car ?? 0) * 1.5);
		expect(after?.byMode.walk).toBe(before?.byMode.walk);
		expect(after?.jammed).toBeCloseTo(
			(after?.shares.car ?? 0) * ((after?.byMode.car ?? 0) - (before?.byMode.car ?? 0)),
			6,
		);
	});

	test("drives more of a long commute under the calibrated traffic", () => {
		let { sim, homes, jobs } = corridorCity("everyone", "calibrated");
		let from = districtOf(sim.world, homes);
		let km = travelSkims(sim.world).km[from]?.[districtOf(sim.world, jobs)] ?? 0;

		let row = commuteMinutes(sim.world).find((commute) => commute.district === from);

		expect(row?.shares.car).toBeCloseTo(carShareAt(sim.world, km), 9);
		expect(row?.shares.car).toBeGreaterThan(CAR_SHARE);
	});

	test("reads the jams from the delay the peak's flows put on every driver", () => {
		let { sim, homes, jobs } = corridorCity("everyone", "calibrated");
		let from = districtOf(sim.world, homes);
		let to = districtOf(sim.world, jobs);
		let flows: Record<string, [number, number]> = {};
		for (let segment of Object.values(sim.world.data.roads.segments)) {
			segment.flow = 1_200;
			flows[segment.id] = [1_200, 0];
		}
		sim.world.data.traffic = { method: "exact", flows, rounds: 1, run: null };
		sim.world.data.time += 1;

		let row = commuteMinutes(sim.world).find((commute) => commute.district === from);
		let ratio = congestion(sim.world).ratio;

		expect(ratio).toBeGreaterThan(1);
		let free = travelSkims(sim.world).free[from]?.[to] ?? 0;
		expect(row?.jammed).toBeCloseTo((row?.shares.car ?? 0) * (ratio - 1) * free, 6);
	});

	test("counts bus riders at clock minutes, shorter than the minutes they weigh", () => {
		let { sim, homes, jobs, depot } = corridorCity();
		drawLine(sim, [homes, jobs], depot, 10);
		let from = districtOf(sim.world, homes);
		let to = districtOf(sim.world, jobs);
		let skims = busSkims(sim.world);
		let count = skims?.count ?? 0;

		let row = commuteMinutes(sim.world).find((commute) => commute.district === from);

		expect(row?.shares.bus).toBeGreaterThan(0);
		expect(row?.byMode.bus).toBeCloseTo(skims?.real[from * count + to] ?? 0, 4);
		expect(skims?.real[from * count + to]).toBeLessThan(skims?.minutes[from * count + to] ?? 0);
		expect(row?.byMode.bus).toBeGreaterThan(row?.byMode.car ?? 0);
	});

	test("a frequent line shortens the average commute once people without a car may ride", () => {
		let before = corridorCity();
		let from = districtOf(before.sim.world, before.homes);
		let alone = commuteMinutes(before.sim.world).find((commute) => commute.district === from);
		let served = corridorCity();
		drawLine(served.sim, [served.homes, served.jobs], served.depot, 20);

		let row = commuteMinutes(served.sim.world).find((commute) => commute.district === from);

		expect(alone?.noBus).toBe(1);
		expect(row?.noBus).toBe(0);
		expect(row?.shares.walk).toBeLessThan(1 - CAR_SHARE);
		expect(row?.minutes).toBeLessThan((alone?.minutes ?? 0) - 1);
	});

	test("leaves everyone without a car on foot in a game where only drivers ride", () => {
		let { sim, homes, jobs, depot } = corridorCity("drivers");
		drawLine(sim, [homes, jobs], depot, 20);
		let from = districtOf(sim.world, homes);

		let row = commuteMinutes(sim.world).find((commute) => commute.district === from);

		expect(row?.shares.bus).toBeGreaterThan(0);
		expect(row?.shares.walk).toBeCloseTo(1 - CAR_SHARE, 9);
	});
});

/** Draws a bus line between the road nodes nearest `ends`, at `frequency` an hour, and freezes the week's service. */
function drawLine(
	sim: Simulation,
	ends: ReadonlyArray<{ x: number; y: number }>,
	depot: string,
	frequency: number,
) {
	let nearest = (building: { x: number; y: number }) =>
		Object.values(sim.world.data.roads.nodes).sort(
			(a, b) => Math.abs(a.y - building.y) - Math.abs(b.y - building.y),
		)[0]?.id ?? "";
	sim.execute({
		type: "create-bus-line",
		actor: sim.player,
		waypoints: ends.map(nearest),
		frequency,
		depot,
	});
	freezeService(sim.world);
	sim.world.data.time += 1;
}
