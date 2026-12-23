/**
 * Tests for city bus lines: drawing one through waypoints with stops and a depot, the refusals,
 * the week's frozen service and the buses it puts on the roads, the month's money, selling a
 * removed line's buses, a game saved mid-week playing on alike, old saves gaining the depot, and
 * what the transport advisor hears: full, empty and late lines and corridors worth a line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity, moneySupply } from "~/app/test/simulation";

import type { Command, RejectionCode } from "./commands";
import type { Simulation } from "./engine";
import type { BusLine, WorldStateV63 } from "./types";

import { adviseCorridor, explainTransit, lineLabel, transitReport } from "./bus-advice";
import { suggestLine } from "./bus-suggestion";
import {
	BUS_MAINTENANCE_PER_KM,
	BUS_OVERHEAD_PER_KM,
	BUS_PCU,
	busFlowOn,
	busKmPerDay,
	busShare,
	busSkims,
	DEFAULT_FARE,
	DEPOT_TYPE,
	lineMonth,
	RIDING_DAYS_PER_MONTH,
	SERVICE_DAYS_PER_MONTH,
	STOP_SPACING_METERS,
} from "./buses";
import { DAY, MONTH, WEEK } from "./calendar";
import { Simulation as Engine } from "./engine";
import { toCentavos } from "./money";
import { TRANSIT_VEHICLES } from "./transit";
import { basicWage } from "./wages";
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

	test("a small town's half-kilometre line stops along its middle, needs one bus and says why nobody rides it yet", () => {
		let sim = createSmallWorld({ width: 96, height: 64 }, { trackChanges: false });
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		sim.world.transfer(sim.world.data.city.external, account, toCentavos(5_000_000), "test-grant");
		let road = { type: "build-road", actor: sim.player } as const;
		sim.execute({ ...road, from: { x: 10, y: 30 }, to: { x: 60, y: 30 } });
		for (let x = 14; x < 60; x += 4) {
			sim.execute({ ...road, from: { x, y: 26 }, to: { x, y: 34 } });
		}
		let depot = placeDepot(sim);
		let nodes = Object.values(sim.world.data.roads.nodes).filter((node) => node.y === 30);
		nodes.sort((a, b) => a.x - b.x);
		let west = nodes[0];
		let east = nodes.at(-1);
		let command = {
			type: "create-bus-line",
			actor: sim.player,
			waypoints: [west?.id ?? "", east?.id ?? ""],
			frequency: 6,
			depot,
		} as const;
		let preview = sim.preview(command);
		if (!isSuccess(preview)) throw new Error("The line was refused");

		expect(preview.data.busLine?.buses).toBe(1);
		expect(preview.data.busLine?.unused).toEqual({
			id: "command.line-unused",
			params: { reason: "no-homes" },
		});
		sim.execute(command);
		let [line] = Object.values(sim.world.data.transit?.lines ?? {});
		let stops = (line?.stops ?? []).map((id) => sim.world.data.roads.nodes[id]?.x ?? 0);
		expect(stops[0]).toBe(west?.x);
		expect(stops.at(-1)).toBe(east?.x);
		expect(stops.length).toBe(3);
		let gaps = stops.slice(1).map((x, index) => (x - (stops[index] ?? 0)) * 10);
		expect(Math.min(...gaps)).toBeGreaterThanOrEqual(STOP_SPACING_METERS / 2);
		expect(Math.max(...gaps)).toBeLessThanOrEqual(STOP_SPACING_METERS);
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

	test("an average ride pays four fifths of the fare, and a town's one bus carries little overhead", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let small = { frequency: 6, cycle: 8, km: 0.5, ridersPerDay: 1000, fleet: 1 };

		let month = lineMonth(sim.world, small);

		expect(month.fares).toBe(toCentavos(1000 * RIDING_DAYS_PER_MONTH * DEFAULT_FARE * 0.8));
		let overhead = busKmPerDay(6, 0.5) * BUS_OVERHEAD_PER_KM * SERVICE_DAYS_PER_MONTH;
		expect(overhead).toBeLessThan(basicWage(sim.world));
		expect(month.maintenance).toBe(
			toCentavos(
				busKmPerDay(6, 0.5) *
					(BUS_MAINTENANCE_PER_KM + BUS_OVERHEAD_PER_KM) *
					SERVICE_DAYS_PER_MONTH,
			),
		);
	});

	test("removing a line sells its buses back at a quarter of their price", () => {
		let { sim, depot } = cityWithDepot();
		sim.execute(acrossTown(sim, depot));
		let [line] = Object.values(sim.world.data.transit?.lines ?? {});
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);
		let removal = { type: "remove-bus-line", actor: sim.player, line: line?.id ?? "" } as const;
		let preview = sim.preview(removal);

		sim.execute(removal);

		let price = toCentavos(TRANSIT_VEHICLES["bus-diesel"]?.price ?? 0);
		expect(sim.world.balance(account) - before).toBe(((line?.fleet ?? 0) * price) / 4);
		expect(isSuccess(preview) ? preview.data.refund : undefined).toBe(
			sim.world.balance(account) - before,
		);
		expect(sim.world.data.transit?.lines).toEqual({});
	});

	test("editing a line that owns more buses than it needs sells the rest, as its preview says", () => {
		let { sim, depot } = cityWithDepot();
		sim.execute(acrossTown(sim, depot));
		let [line] = Object.values(sim.world.data.transit?.lines ?? {});
		if (line === undefined) throw new Error("The line was refused");
		let needed = line.fleet;
		line.fleet = needed + 2;
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);
		let edit = { type: "edit-bus-line", actor: sim.player, line: line.id, frequency: 6 } as const;
		let preview = sim.preview(edit);
		if (!isSuccess(preview)) throw new Error("The edit was refused");

		sim.execute(edit);

		let price = toCentavos(TRANSIT_VEHICLES["bus-diesel"]?.price ?? 0);
		expect(preview.data.busLine?.buses).toBe(needed);
		expect(preview.data.refund).toBe((2 * price) / 4);
		expect(sim.world.data.transit?.lines[line.id]?.fleet).toBe(needed);
		expect(sim.world.balance(account) - before).toBe((2 * price) / 4);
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

	test("a save from before bus lines gains the bus depot, plays without lines and lets only drivers ride", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let saved = structuredClone(sim.snapshot()) as unknown as WorldStateV63;
		let buildings = { ...saved.content.buildings };
		delete buildings[DEPOT_TYPE];
		let old = { ...saved, version: 63, content: { ...saved.content, buildings } } as WorldStateV63;

		let world = World.fromJSON(old);

		expect(world.data.version).toBe(sim.snapshot().version);
		expect(world.data.config.settings.transitRiders).toBe("drivers");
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

/** A line as the week left it, for the advisor's thresholds. */
function lineOf(fields: Partial<BusLine> & { id: string }): BusLine {
	return {
		operator: "",
		depot: "",
		waypoints: [],
		route: [],
		stops: [],
		frequency: 6,
		fleet: 10,
		ridersPerDay: 1000,
		lastMonth: { crew: 0, fuel: 0, maintenance: 0, renewal: 0, fares: 0 },
		load: "fine",
		...fields,
	};
}

/** A world running `lines`, each on a 60-minute round trip. */
function runningLines(lines: BusLine[]) {
	let { world } = createSmallWorld({}, { trackChanges: false });
	world.data.transit = {
		lines: Object.fromEntries(lines.map((line) => [line.id, line])),
		service: lines.map((line) => ({
			line: line.id,
			stops: [],
			legs: [],
			route: [],
			frequency: line.frequency,
			km: 10,
			cycle: 60,
		})),
	};
	return world;
}

/** A tall map with homes at its north end and jobs at its south, joined by one long road. */
function corridorCity() {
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
	return { sim, homes, jobs, depot };
}

describe("the transport advisor", () => {
	test("numbers lines in the order they are built, and shows a player's name after the number", () => {
		let { sim, depot } = cityWithDepot();
		sim.execute(acrossTown(sim, depot));
		sim.execute({ ...acrossTown(sim, depot), frequency: 2, name: "Centro" });

		let labels = Object.values(sim.world.data.transit?.lines ?? {}).map(lineLabel);

		expect(labels).toEqual(["1", "2 - Centro"]);
		expect(lineLabel(lineOf({ id: "tl-17", name: "tl-17" }))).toBe("17");
	});

	test("hears a full line leave riders behind, with the buses it needs, and an empty one's spare buses", () => {
		let world = runningLines([
			lineOf({ id: "tl-1", number: 1, load: "full", ridersPerDay: 3000, wanted: 6000, fleet: 8 }),
			lineOf({ id: "tl-2", number: 2, load: "empty", ridersPerDay: 200, fleet: 10 }),
			lineOf({ id: "tl-3", number: 3, load: "full", ridersPerDay: 3000, wanted: 3100 }),
		]);

		let messages = explainTransit(transitReport(world));

		let full = messages.find((sent) => sent.id === "transit.line-full");
		let empty = messages.find((sent) => sent.id === "transit.line-empty");
		expect(full?.params).toMatchObject({ line: "1", riders: 3000 });
		expect(Number(full?.params && "buses" in full.params ? full.params.buses : 0)).toBeGreaterThan(
			0,
		);
		expect(empty?.params).toMatchObject({ line: "2", riders: 200 });
		expect(
			Number(empty?.params && "buses" in empty.params ? empty.params.buses : 0),
		).toBeGreaterThan(0);
		expect(messages.filter((sent) => sent.id === "transit.line-full")).toHaveLength(1);
	});

	test("calls a line late only when the peak adds more than a fifth of its round trip, or ten minutes", () => {
		let world = runningLines([
			lineOf({ id: "tl-1", number: 1, late: 13 }),
			lineOf({ id: "tl-2", number: 2, late: 9 }),
		]);

		let late = explainTransit(transitReport(world)).filter(
			(sent) => sent.id === "transit.line-late",
		);

		expect(late.map((sent) => sent.params)).toEqual([{ line: "1", minutes: 13 }]);
	});

	test("proposes the busy corridor once, keeps quiet once turned down, and again when its drivers grow by half", () => {
		let { sim, homes, jobs } = corridorCity();

		adviseCorridor(sim.world);
		let proposed = sim.world.data.transit?.corridor;
		expect(proposed?.waypoints.length).toBeGreaterThanOrEqual(2);
		expect(explainTransit(transitReport(sim.world)).map((sent) => sent.id)).toContain(
			"transit.corridor",
		);

		sim.execute({ type: "dismiss-bus-suggestion", actor: sim.player });
		adviseCorridor(sim.world);
		expect(sim.world.data.transit?.corridor).toBeUndefined();

		sim.advanceTo(nextWeek(sim.world.data.time) + DAY);
		homes.residents = 4000;
		sim.world.setWorkers(jobs, 4000);
		adviseCorridor(sim.world);
		expect(sim.world.data.transit?.corridor).toBeUndefined();
		homes.residents = 8000;
		sim.world.setWorkers(jobs, 8000);
		adviseCorridor(sim.world);
		expect(sim.world.data.transit?.corridor?.from).toBe(proposed?.from);
	});

	test("closes the proposal once a line serves the corridor", () => {
		let { sim, depot } = corridorCity();
		adviseCorridor(sim.world);
		let proposed = sim.world.data.transit?.corridor;
		if (proposed === undefined) throw new Error("No corridor was proposed");

		sim.execute({
			type: "create-bus-line",
			actor: sim.player,
			waypoints: proposed.waypoints,
			frequency: proposed.frequency,
			depot,
		});
		adviseCorridor(sim.world);

		expect(sim.world.data.transit?.corridor).toBeUndefined();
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
