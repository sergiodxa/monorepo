/**
 * The page's mirror follows the engine: a view built from a snapshot and fed every change the
 * engine reports ends up matching a fresh snapshot of the same world.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Building, WorldState } from "~/app/services/simulation/types";

import { MONTH } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";
import { toUnits } from "~/app/services/simulation/money";

import {
	applyChanges,
	buildingAt,
	cityCenter,
	createView,
	lastMonthNet,
	parcelAt,
	treasuryBalance,
} from "./view";

/** The layer values, buildings and figures a view mirrors, read from a snapshot. */
function expectViewToMatch(view: ReturnType<typeof createView>, state: WorldState) {
	expect(view.time).toBe(state.time);
	expect(Object.fromEntries(view.buildings)).toEqual(state.buildings);
	expect(view.stats).toEqual(state.stats);
	expect(view.accounts).toEqual(state.accounts);
	expect(view.ledger.previous).toEqual(state.ledger.previous);
	let fresh = createView(state);
	for (let [name, layer] of Object.entries(view.layers)) {
		let expected = fresh.layers[name as keyof WorldState["layers"]];
		for (let y = 0; y < state.config.height; y++) {
			for (let x = 0; x < state.config.width; x++) {
				if (layer.get({ x, y }) !== expected.get({ x, y })) {
					throw new Error(`${name} differs at ${x},${y}`);
				}
			}
		}
	}
}

describe("WorldView", () => {
	test("centres the opening view on the buildings, or on the highway's end", () => {
		let view = createView(
			Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot(),
		);
		view.buildings.clear();
		expect(cityCenter(view)).toEqual({ x: 48 * 0.3, y: 16 });

		let lot = {
			owner: "a-city",
			status: "operating",
			network: null,
			connected: true,
			service: { electricity: 1, water: 1 },
			residents: 0,
			workers: 0,
		} satisfies Omit<Building, "id" | "type" | "x" | "y" | "width" | "height">;
		view.buildings.set("b-1", {
			...lot,
			id: "b-1",
			type: "house",
			x: 10,
			y: 4,
			width: 2,
			height: 2,
		});
		view.buildings.set("b-2", {
			...lot,
			id: "b-2",
			type: "house",
			x: 20,
			y: 10,
			width: 2,
			height: 2,
		});
		expect(cityCenter(view)).toEqual({ x: 16, y: 8 });
	});

	test("keeps the snapshot's own objects, so mirroring a large city copies nothing", () => {
		let state = Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot();
		let view = createView(state);

		expect(view.stats).toBe(state.stats);
		expect(view.history).toBe(state.history);
		expect(view.roads).toBe(state.roads);
	});

	test("names the city the way players call it, from the scenario for older saves", () => {
		let state = Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot();
		expect(createView(state).cityName).toBe("Buenos Aires");

		let jurisdiction = state.governments[state.player.government]?.jurisdiction ?? "";
		let { shortName: _, ...formal } = state.territories[jurisdiction]!;
		state.territories[jurisdiction] = formal;
		expect(createView(state).cityName).toBe("Buenos Aires");

		state.territories[jurisdiction] = { ...formal, id: "t-elsewhere" };
		state.governments[state.player.government]!.jurisdiction = "t-elsewhere";
		state.territories["t-elsewhere"] = { ...formal, id: "t-elsewhere" };
		expect(createView(state).cityName).toBe("Ciudad Autónoma de Buenos Aires");
	});

	test("finds the lot under a tile and follows its lease back to the city", () => {
		let view = createView(
			Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot(),
		);
		let lease = {
			holder: "a-households",
			startsAt: 0,
			expiresAt: 1000,
			premium: 500_00,
			instalment: 0,
		};
		let parcel = { id: "l-1", x: 4, y: 4, width: 2, height: 2, use: "residential" as const, lease };

		applyChanges(view, [{ type: "parcel", parcel }]);
		expect(parcelAt(view, { x: 5, y: 5 })?.lease?.holder).toBe("a-households");

		applyChanges(view, [{ type: "parcel", parcel: { ...parcel, lease: null } }]);
		expect(parcelAt(view, { x: 5, y: 5 })?.lease).toBeNull();
		expect(parcelAt(view, { x: 9, y: 9 })).toBeUndefined();
	});

	test("follows schools and clinics as they change operator and close", () => {
		let view = createView(
			Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot(),
		);
		let provider = {
			id: "p-school",
			kind: "education" as const,
			account: "a-businesses",
			operator: "private" as const,
			regulator: view.player,
			buildings: ["b-school"],
			founded: 0,
		};

		applyChanges(view, [{ type: "provider", provider }]);
		expect(view.providers["p-school"]?.operator).toBe("private");

		applyChanges(view, [{ type: "provider-removed", id: "p-school" }]);
		expect(view.providers["p-school"]).toBeUndefined();
	});

	test("follows the block green the engine reports", () => {
		let view = createView(
			Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot(),
		);
		expect(view.blockGreen).toBeNull();

		applyChanges(view, [{ type: "block-green", tiles: [5, 6, 53] }]);
		expect(view.blockGreen).toEqual([5, 6, 53]);
	});

	test("follows the dredges under way the engine reports, and drops them when done", () => {
		let view = createView(
			Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot(),
		);
		expect(view.riverDredging).toEqual([]);
		let dredge = { from: 2, to: 4, done: 90, columns: { from: 22, to: 36 } };

		applyChanges(view, [{ type: "river-dredging", dredges: [dredge] }]);
		expect(view.riverDredging).toEqual([dredge]);
		applyChanges(view, [{ type: "river-dredging", dredges: [] }]);
		expect(view.riverDredging).toEqual([]);
	});

	test("follows the city's bus lines as they are drawn and removed", () => {
		let view = createView(
			Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot(),
		);
		let line = {
			id: "tl-1",
			operator: view.player,
			depot: "b-depot",
			waypoints: ["rn-1", "rn-2"],
			route: ["rs-1"],
			stops: ["rn-1", "rn-2"],
			frequency: 6,
			fleet: 3,
			ridersPerDay: 0,
			lastMonth: { crew: 0, fuel: 0, maintenance: 0, renewal: 0, fares: 0 },
			load: "empty" as const,
		};
		expect(view.busLines).toEqual({});

		applyChanges(view, [{ type: "transit-line", line }]);
		expect(view.busLines["tl-1"]?.fleet).toBe(3);

		applyChanges(view, [{ type: "transit-line-removed", id: "tl-1" }]);
		expect(view.busLines["tl-1"]).toBeUndefined();
	});

	test("follows the bus line the streets advisor proposes until it closes", () => {
		let view = createView(
			Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot(),
		);
		let corridor = {
			from: 0,
			to: 1,
			drivers: 120,
			minutes: 9,
			waypoints: ["rn-1", "rn-5"],
			frequency: 6,
		};
		expect(view.busCorridor).toBeNull();

		applyChanges(view, [{ type: "transit-corridor", corridor }]);
		expect(view.busCorridor?.waypoints).toEqual(["rn-1", "rn-5"]);

		applyChanges(view, [{ type: "transit-corridor", corridor: null }]);
		expect(view.busCorridor).toBeNull();
	});

	test("starts as a copy of the snapshot", () => {
		let simulation = Simulation.create({ seed: "view-test", width: 48, height: 32 });
		let state = simulation.snapshot();

		let view = createView(state);

		expectViewToMatch(view, state);
		expect(view.player).toBe(simulation.player);
		expect(treasuryBalance(view)).toBe(
			toUnits(state.accounts[state.city.municipality]?.balance ?? 0),
		);
		expect(treasuryBalance(view)).toBe(400_000);
	});

	test("tracks commands and a month of ticks through changes alone", () => {
		let simulation = Simulation.create({ seed: "view-test", width: 48, height: 32 });
		let view = createView(simulation.snapshot());
		let actor = simulation.player;

		simulation.execute({ type: "build-road", actor, from: { x: 11, y: 16 }, to: { x: 11, y: 4 } });
		simulation.execute({
			type: "zone",
			actor,
			zone: "residential",
			area: { x: 12, y: 5, width: 4, height: 10 },
		});
		simulation.execute({ type: "place-building", actor, building: "park", x: 8, y: 6 });
		applyChanges(view, simulation.takeChanges());
		simulation.advance(MONTH / 60 + 24);
		applyChanges(view, simulation.takeChanges());

		expectViewToMatch(view, simulation.snapshot());
		expect(buildingAt(view, { x: 9, y: 7 })?.type).toBe("park");
		expect(lastMonthNet(view)).not.toBe(0);
	});

	test("drops a demolished building", () => {
		let simulation = Simulation.create({ seed: "view-test", width: 48, height: 32 });
		let actor = simulation.player;
		simulation.execute({ type: "place-building", actor, building: "park", x: 8, y: 6 });
		let view = createView(simulation.snapshot());
		simulation.takeChanges();

		simulation.execute({ type: "demolish", actor, x: 8, y: 6 });
		applyChanges(view, simulation.takeChanges());

		expect(view.buildings.size).toBe(0);
		expect(buildingAt(view, { x: 8, y: 6 })).toBeUndefined();
	});

	test("bumps its revision only when a change arrives", () => {
		let view = createView(
			Simulation.create({ seed: "view-test", width: 48, height: 32 }).snapshot(),
		);

		applyChanges(view, []);
		applyChanges(view, [{ type: "time", time: 60 }]);

		expect(view.revision).toBe(1);
	});
});

describe("streetNames", () => {
	test("offers the city's country's street names, so the road card can suggest one", () => {
		let view = createView(
			Simulation.create({ seed: "street-names", width: 32, height: 32 }).snapshot(),
		);

		expect(view.streetNames?.groups.length).toBeGreaterThan(0);
	});
});
