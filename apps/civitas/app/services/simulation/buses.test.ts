/**
 * Tests for city bus lines: drawing one through waypoints with stops and a depot, the refusals,
 * the week's frozen service and the buses it puts on the roads, the month's money, selling a
 * removed line's buses, a game saved mid-week playing on alike, and old saves gaining the depot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity, moneySupply } from "~/app/test/simulation";

import type { Command, RejectionCode } from "./commands";
import type { Simulation } from "./engine";
import type { WorldStateV63 } from "./types";

import { suggestLine } from "./bus-suggestion";
import { BUS_PCU, busFlowOn, busShare, busSkims, DEPOT_TYPE } from "./buses";
import { DAY, MONTH, WEEK } from "./calendar";
import { Simulation as Engine } from "./engine";
import { toCentavos } from "./money";
import { TRANSIT_VEHICLES } from "./transit";
import { World } from "./world";

/** The starter city a month in, with money for a depot and buses, and a finished depot. */
function cityWithDepot() {
	let sim = createSmallWorld({ width: 96, height: 64 }, { trackChanges: false });
	layoutStarterCity(sim);
	sim.advanceTo(MONTH);
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	sim.world.transfer(sim.world.data.city.external, account, toCentavos(5_000_000), "test-grant");
	let depot = placeDepot(sim);
	return { sim, depot };
}

/** Places a bus depot at the first free site from the map's corner, and returns its id. */
function placeDepot(sim: Simulation): string {
	for (let y = 1; y < sim.world.data.config.height - 4; y++) {
		for (let x = 1; x < sim.world.data.config.width - 3; x++) {
			let placed = sim.execute({
				type: "place-building",
				actor: sim.player,
				building: DEPOT_TYPE,
				x,
				y,
			});
			if (isSuccess(placed)) {
				let depot = sim.world.buildingAt({ x, y });
				if (depot !== undefined) return depot.id;
			}
		}
	}
	throw new Error("No site for a bus depot");
}

/** The road nodes farthest west and east, for a line across the town. */
function ends(sim: Simulation): [string, string] {
	let nodes = Object.values(sim.world.data.roads.nodes).sort((a, b) => a.x - b.x || a.y - b.y);
	return [nodes[0]?.id ?? "", nodes.at(-1)?.id ?? ""];
}

/** A line across the town at six buses an hour from `depot`. */
function acrossTown(sim: Simulation, depot: string): Extract<Command, { type: "create-bus-line" }> {
	return {
		type: "create-bus-line",
		actor: sim.player,
		waypoints: ends(sim),
		frequency: 6,
		depot,
	};
}

/** The rejection code `sim` gives `command`, or null when it is accepted. */
function rejection(sim: Simulation, command: Command): RejectionCode | null {
	let result = sim.execute(command);
	return isFailure(result) ? result.error.code : null;
}

/** The next week's start after `time`. */
function nextWeek(time: number): number {
	return (Math.floor(time / WEEK) + 1) * WEEK;
}

describe("bus lines", () => {
	test("a drawn line runs the roads through its waypoints, stops at both ends and buys its buses", () => {
		let { sim, depot } = cityWithDepot();
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);
		let command = acrossTown(sim, depot);
		let preview = sim.preview(command);
		if (!isSuccess(preview)) throw new Error("The line was refused");
		let figures = preview.data.busLine;

		let result = sim.execute(command);

		expect(isSuccess(result)).toBe(true);
		let [line] = Object.values(sim.world.data.transit?.lines ?? {});
		let [west, east] = ends(sim);
		expect(line?.stops[0]).toBe(west);
		expect(line?.stops.at(-1)).toBe(east);
		expect(line?.route).toEqual(figures?.route);
		expect(line?.fleet).toBe(figures?.buses);
		let price = toCentavos(TRANSIT_VEHICLES["bus-diesel"]?.price ?? 0);
		expect(before - sim.world.balance(account)).toBe((figures?.buses ?? 0) * price);
		expect(figures?.monthly.total).toBe(
			(figures?.monthly.crew ?? 0) +
				(figures?.monthly.fuel ?? 0) +
				(figures?.monthly.maintenance ?? 0) +
				(figures?.monthly.renewal ?? 0),
		);
		expect(figures?.subsidy).toBe((figures?.monthly.total ?? 0) - (figures?.fares ?? 0));
	});

	test("refuses a line without a depot, off the roads, with no road between, or at no frequency", () => {
		let { sim, depot } = cityWithDepot();
		let line = acrossTown(sim, depot);
		let [west] = ends(sim);

		expect(rejection(sim, { ...line, depot: "b-0" })).toBe("no-depot");
		expect(rejection(sim, { ...line, waypoints: [west, "rn-999999"] })).toBe("stop-off-network");
		expect(rejection(sim, { ...line, frequency: 0 })).toBe("invalid-frequency");
		expect(rejection(sim, { ...line, frequency: 2.5 })).toBe("invalid-frequency");
		expect(
			rejection(sim, { type: "edit-bus-line", actor: sim.player, line: "tl-0", frequency: 3 }),
		).toBe("unknown-line");
	});

	test("a week's service puts each bus on its route's roads and nowhere else", () => {
		let { sim, depot } = cityWithDepot();
		sim.execute(acrossTown(sim, depot));
		sim.advanceTo(nextWeek(sim.world.data.time) + 1);

		let [line] = Object.values(sim.world.data.transit?.lines ?? {});
		let [service] = sim.world.data.transit?.service ?? [];
		expect(service?.line).toBe(line?.id);
		let route = new Set(line?.route);
		for (let id of Object.keys(sim.world.data.roads.segments)) {
			let expected = route.has(id) ? (service?.frequency ?? 0) * BUS_PCU : 0;
			expect(busFlowOn(sim.world, id)).toBe(expected);
		}
	});

	test("a month pays crews, fuel and maintenance and collects fares, and money is kept", () => {
		let { sim, depot } = cityWithDepot();
		sim.execute(acrossTown(sim, depot));
		let supply = moneySupply(sim);
		sim.advanceTo(3 * MONTH);

		let [line] = Object.values(sim.world.data.transit?.lines ?? {});
		expect(line?.lastMonth.crew).toBeGreaterThan(0);
		expect(line?.lastMonth.fuel).toBeGreaterThan(0);
		expect(line?.lastMonth.maintenance).toBeGreaterThan(0);
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let ledger = sim.world.data.ledger.previous[account] ?? {};
		expect(ledger["transit-wages"]).toBe(-(line?.lastMonth.crew ?? 0));
		expect(ledger["transit-maintenance"]).toBe(-(line?.lastMonth.maintenance ?? 0));
		expect(moneySupply(sim)).toBe(supply);
	});

	test("removing a line sells its buses back at a quarter of their price", () => {
		let { sim, depot } = cityWithDepot();
		sim.execute(acrossTown(sim, depot));
		let [line] = Object.values(sim.world.data.transit?.lines ?? {});
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);

		sim.execute({ type: "remove-bus-line", actor: sim.player, line: line?.id ?? "" });

		let price = toCentavos(TRANSIT_VEHICLES["bus-diesel"]?.price ?? 0);
		expect(sim.world.balance(account) - before).toBe(((line?.fleet ?? 0) * price) / 4);
		expect(sim.world.data.transit?.lines).toEqual({});
	});

	test("a game saved mid-week with a line plays on as the running one", () => {
		let { sim, depot } = cityWithDepot();
		sim.execute(acrossTown(sim, depot));
		sim.advanceTo(nextWeek(sim.world.data.time) + 3 * 24 * 60);
		let loaded = Engine.restore(structuredClone(sim.snapshot()), { trackChanges: false });
		let end = sim.world.data.time + 2 * MONTH;

		sim.advanceTo(end);
		loaded.advanceTo(end);

		expect(loaded.snapshot()).toEqual(sim.snapshot());
	});

	test("a city without lines keeps no transit state and measures no bus trips", () => {
		let sim = createSmallWorld({ width: 96, height: 64 }, { trackChanges: false });
		layoutStarterCity(sim);
		sim.advanceTo(2 * MONTH);

		expect(sim.world.data.transit).toBeUndefined();
		expect(busSkims(sim.world)).toBeNull();
	});

	test("commuters weigh the bus against the car: an even trade splits them, a far cheaper bus wins", () => {
		let car = { minutes: 20, km: 0 };
		let even = 20 + 0.8 / 0.07;

		expect(busShare(even, car.minutes, car.km, 0.25)).toBeCloseTo(0.5, 6);
		expect(busShare(even - 30, car.minutes, car.km, 0.25)).toBeGreaterThan(0.9);
		expect(busShare(Infinity, car.minutes, car.km, 0.25)).toBe(0);
	});

	test("a save from before bus lines gains the bus depot and plays without lines", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let saved = structuredClone(sim.snapshot()) as unknown as WorldStateV63;
		let buildings = { ...saved.content.buildings };
		delete buildings[DEPOT_TYPE];
		let old = { ...saved, version: 63, content: { ...saved.content, buildings } } as WorldStateV63;

		let world = World.fromJSON(old);

		expect(world.data.version).toBe(65);
		expect(world.content.buildings[DEPOT_TYPE]?.capabilities.busBerths).toBe(40);
		expect(world.data.transit).toBeUndefined();
	});

	test("suggests the corridor where drivers would ride, sized to its riders, and then the next one", () => {
		let sim = createSmallWorld({ width: 64, height: 320 }, { trackChanges: false });
		delete sim.world.data.limits;
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		sim.world.transfer(sim.world.data.city.external, account, toCentavos(5_000_000), "test-grant");
		for (let [from, to] of [
			[4, 120],
			[120, 240],
			[240, 314],
		] as const) {
			let road = { type: "build-road", actor: sim.player, from: { x: 20, y: from } } as const;
			sim.execute({ ...road, to: { x: 20, y: to } });
		}
		let homes = placeDepotNear(sim, 10);
		let jobs = placeDepotNear(sim, 300);
		let depot = placeDepotNear(sim, 160).id;
		sim.advanceTo(WEEK + DAY);
		homes.residents = 4000;
		sim.world.setWorkers(jobs, 4000);

		let suggestion = suggestLine(sim.world);
		expect(suggestion).not.toBeNull();
		if (suggestion === null) return;
		expect(suggestion.preview.ridersPerDay).toBeGreaterThan(0);
		expect(suggestion.preview.km).toBeGreaterThan(2);
		expect(suggestLine(sim.world)).toEqual(suggestion);

		let built = sim.execute({
			type: "create-bus-line",
			actor: sim.player,
			waypoints: suggestion.waypoints,
			frequency: suggestion.frequency,
			depot,
		});
		expect(isSuccess(built)).toBe(true);
		sim.advanceTo(nextWeek(sim.world.data.time) + 60);
		expect(suggestLine(sim.world)).toBeNull();
	});

	test("suggests nothing in a town too small for a bus to win riders", () => {
		let { sim } = cityWithDepot();

		expect(suggestLine(sim.world)).toBeNull();
	});
});

/** Places a bus depot beside the road down column 20, at the first free site from row `y` on. */
function placeDepotNear(sim: Simulation, y: number) {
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
	throw new Error(`No site for a depot near row ${y}`);
}
