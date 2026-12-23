/**
 * Tests for street numbers and names: numbers by direction and position that survive splits and
 * extensions, the name a player gives a stretch, and the names the game suggests.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { Point } from "./geometry";
import type { RoadSegment } from "./road-graph";
import type { StreetNameList } from "./street-names/types";
import type { WorldStateV70 } from "./types";

import { toCentavos } from "./money";
import { STREET_NAMES_AR } from "./street-names/ar";
import {
	parseStreet,
	STREET_NAME_LENGTH,
	streetKindOf,
	streetNamesFor,
	streetNamesOf,
	streetStretch,
	suggestStreetName,
} from "./streets";
import { migrateState } from "./world";

/** A world with room and money to lay streets, its starting roads left as they are. */
function openWorld() {
	let sim = createSmallWorld({ width: 128, height: 128 }, { trackChanges: false });
	delete sim.world.data.limits;
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	sim.world.transfer(sim.world.data.city.external, account, toCentavos(5_000_000), "test-grant");
	return sim;
}

/** Builds a straight street from `from` to `to`, failing the test when it is refused. */
function road(sim: Simulation, from: Point, to: Point) {
	let result = sim.execute({ type: "build-road", actor: sim.player, from, to });
	expect(isSuccess(result)).toBe(true);
}

/** The segment whose path covers `tile`, between its nodes or on one of them. */
function segmentAt(sim: Simulation, tile: Point): RoadSegment {
	let { nodes, segments } = sim.world.data.roads;
	let found = Object.values(segments).find((segment) => {
		let from = nodes[segment.from];
		let to = nodes[segment.to];
		if (from === undefined || to === undefined || segment.via.length > 0) return false;
		let inX = Math.min(from.x, to.x) <= tile.x && tile.x <= Math.max(from.x, to.x);
		let inY = Math.min(from.y, to.y) <= tile.y && tile.y <= Math.max(from.y, to.y);
		return inX && inY;
	});
	if (found === undefined) throw new Error(`no segment at ${tile.x},${tile.y}`);
	return found;
}

/** The ids of the segments lying on row `y` between columns `from` and `to`, in id order. */
function onRow(sim: Simulation, y: number, from: number, to: number): string[] {
	let { nodes, segments } = sim.world.data.roads;
	return Object.values(segments)
		.filter((segment) =>
			[nodes[segment.from], nodes[segment.to]].every(
				(node) => node !== undefined && node.y === y && node.x >= from && node.x <= to,
			),
		)
		.map((segment) => segment.id);
}

describe("street numbers", () => {
	test("go by direction, one every 70 m from the map's north and west edges", () => {
		let sim = openWorld();
		road(sim, { x: 20, y: 30 }, { x: 60, y: 30 });
		road(sim, { x: 40, y: 10 }, { x: 40, y: 50 });

		expect(segmentAt(sim, { x: 25, y: 30 }).street).toBe("eo-5");
		expect(segmentAt(sim, { x: 55, y: 30 }).street).toBe("eo-5");
		expect(segmentAt(sim, { x: 40, y: 15 }).street).toBe("ns-6");
		expect(segmentAt(sim, { x: 40, y: 45 }).street).toBe("ns-6");
		expect(parseStreet("ns-10a")).toEqual({ axis: "ns", number: 10, letter: "a" });
	});

	test("give a street closer than a block a letter, and a gap on the same row the same number", () => {
		let sim = openWorld();
		road(sim, { x: 20, y: 28 }, { x: 40, y: 28 });
		road(sim, { x: 20, y: 30 }, { x: 40, y: 30 });
		road(sim, { x: 50, y: 30 }, { x: 70, y: 30 });

		expect(segmentAt(sim, { x: 25, y: 28 }).street).toBe("eo-5");
		expect(segmentAt(sim, { x: 25, y: 30 }).street).toBe("eo-5a");
		expect(segmentAt(sim, { x: 65, y: 30 }).street).toBe("eo-5a");
	});

	test("stay with a named street that a new crossing splits or a new stretch extends", () => {
		let sim = openWorld();
		road(sim, { x: 20, y: 30 }, { x: 60, y: 30 });
		let street = streetStretch(sim.world.data.roads, segmentAt(sim, { x: 25, y: 30 }).id);
		sim.execute({ type: "name-street", actor: sim.player, segments: street, name: "Rivadavia" });

		road(sim, { x: 40, y: 20 }, { x: 40, y: 40 });
		road(sim, { x: 60, y: 30 }, { x: 80, y: 30 });

		for (let x of [25, 55, 75]) {
			let segment = segmentAt(sim, { x, y: 30 });
			expect([segment.street, segment.name]).toEqual(["eo-5", "Rivadavia"]);
		}
	});

	test("reach every street of a save from before numbers", () => {
		let sim = openWorld();
		road(sim, { x: 20, y: 30 }, { x: 60, y: 30 });
		let fresh = sim.snapshot();
		let segments = Object.fromEntries(
			Object.entries(fresh.roads.segments).map(([id, { street: _street, ...segment }]) => [
				id,
				segment,
			]),
		);
		let save: WorldStateV70 = {
			...fresh,
			version: 70,
			roads: { nodes: fresh.roads.nodes, segments },
		};

		let migrated = migrateState(save);

		expect(migrated.version).toBe(fresh.version);
		for (let segment of Object.values(migrated.roads.segments)) {
			expect(parseStreet(segment.street)).not.toBeNull();
		}
	});
});

describe("street names", () => {
	test("name the segments given, and an empty name leaves the number alone", () => {
		let sim = openWorld();
		road(sim, { x: 20, y: 30 }, { x: 60, y: 30 });
		road(sim, { x: 40, y: 20 }, { x: 40, y: 40 });
		let west = onRow(sim, 30, 20, 40);
		let east = onRow(sim, 30, 40, 60);

		sim.execute({ type: "name-street", actor: sim.player, segments: west, name: "  Mitre " });

		expect(segmentAt(sim, { x: 25, y: 30 }).name).toBe("Mitre");
		expect(segmentAt(sim, { x: 55, y: 30 }).name).toBeUndefined();
		expect(streetStretch(sim.world.data.roads, west[0] ?? "")).toEqual(west);
		expect(streetStretch(sim.world.data.roads, east[0] ?? "")).toEqual(east);

		sim.execute({ type: "name-street", actor: sim.player, segments: west, name: "" });

		expect(segmentAt(sim, { x: 25, y: 30 }).name).toBeUndefined();
		expect(streetStretch(sim.world.data.roads, east[0] ?? "")).toEqual(onRow(sim, 30, 20, 60));
	});

	test("refuse a name too long and a road the city does not own", () => {
		let sim = openWorld();
		road(sim, { x: 20, y: 30 }, { x: 60, y: 30 });
		let street = segmentAt(sim, { x: 25, y: 30 });
		let foreign = Object.values(sim.world.data.roads.segments).find(
			(segment) => segment.owner !== sim.player,
		);

		let long = sim.execute({
			type: "name-street",
			actor: sim.player,
			segments: [street.id],
			name: "x".repeat(STREET_NAME_LENGTH + 1),
		});
		let national = sim.execute({
			type: "name-street",
			actor: sim.player,
			segments: [foreign?.id ?? ""],
			name: "Ruta",
		});

		expect(isFailure(long) && long.error.code).toBe("invalid-street-name");
		expect(isFailure(national) && national.error.code).toBe("not-owner");
	});

	test("suggest a name that suits the road and no stretch uses, another each time", () => {
		let sim = openWorld();
		road(sim, { x: 20, y: 30 }, { x: 60, y: 30 });
		let list: StreetNameList = {
			country: "zz",
			groups: [
				{ id: "trees", prefer: ["street"], names: ["Ceibo", "Tala"] },
				{ id: "dates", prefer: ["avenue"], names: ["25 de Mayo", "9 de Julio"] },
			],
		};
		let street = segmentAt(sim, { x: 25, y: 30 });
		sim.execute({ type: "name-street", actor: sim.player, segments: [street.id], name: "Ceibo" });
		let roads = sim.world.data.roads;

		expect(suggestStreetName(roads, list, "avenue")).toBe("25 de Mayo");
		expect(suggestStreetName(roads, list, "avenue", 1)).toBe("9 de Julio");
		expect(suggestStreetName(roads, list, "street")).toBe("Tala");
		expect(suggestStreetName(roads, list, streetKindOf("street-2"), 2)).toBe("9 de Julio");
		expect(streetNamesOf(sim.world)).toBe(STREET_NAMES_AR);
		let state = sim.snapshot();
		let municipality = state.governments[state.player.government]?.jurisdiction ?? "";
		expect(streetNamesFor(state.territories, municipality)).toBe(STREET_NAMES_AR);
		expect(streetNamesFor(state.territories, "nowhere")).toBeNull();
	});
});
