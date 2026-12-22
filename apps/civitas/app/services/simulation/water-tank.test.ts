/**
 * Specifies the water storage tank: it fills from what its network's sources have to spare, is
 * drawn on only when they fall short, and keeps the buildings on its network served through an
 * outage for as long as it holds water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "./engine";
import type { Building, WorldStateV56 } from "./types";

import { DAY } from "./calendar";
import { BUILDING_TYPES, ROAD } from "./catalog";
import { demolishBuilding } from "./commands";
import { rectEdgeNeighbors } from "./geometry";
import { toCentavos } from "./money";
import { checkRepeatedHours } from "./systems/utilities";
import { networkListings } from "./utility-networks";
import { World } from "./world";

/** A starter town with no regional water, so its pump is its only source. */
function town(): Simulation {
	let sim = createSmallWorld({ connections: { waterImport: 0 } }, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	sim.world.transfer(sim.world.data.city.external, account, toCentavos(100_000_000), "grant");
	return sim;
}

/** Places `building` on the first lot beside a street, where the street's mains reach it. */
function placeOnStreet(sim: Simulation, building: string): void {
	let type = sim.world.content.buildings[building];
	if (type === undefined) throw new Error(`no ${building} type`);
	let { transport } = sim.world.layers;
	for (let y = 0; y < transport.height; y++) {
		for (let x = 0; x < transport.width; x++) {
			let command = { type: "place-building" as const, actor: sim.player, building, x, y };
			if (isFailure(sim.preview(command))) continue;
			let edge = rectEdgeNeighbors({ x, y, width: type.width, height: type.height });
			let onStreet = edge.some(
				(tile) => transport.inBounds(tile) && transport.get(tile) !== ROAD.none,
			);
			if (!onStreet) continue;
			expect(isSuccess(sim.execute(command))).toBe(true);
			return;
		}
	}
	throw new Error(`no street lot for ${building}`);
}

function only(sim: Simulation, type: string): Building {
	let found = sim.world.buildings().find((building) => building.type === type);
	if (found === undefined) throw new Error(`no ${type}`);
	return found;
}

describe("a water storage tank", () => {
	test("fills from what the pump has to spare and stays full while it keeps up", () => {
		let sim = town();
		placeOnStreet(sim, "waterTank");
		placeOnStreet(sim, "clinic");
		sim.advanceTo(140 * DAY);

		expect(only(sim, "waterTank").tank?.stored).toBe(5_000);
		sim.advance(48);
		expect(only(sim, "waterTank").tank?.stored).toBe(5_000);
	});

	test("keeps the clinic on its network served when the pump is lost, drawing down", () => {
		let sim = town();
		placeOnStreet(sim, "waterTank");
		placeOnStreet(sim, "clinic");
		sim.advanceTo(140 * DAY);
		demolishBuilding(sim.world, only(sim, "waterPump"));
		sim.advance(24);

		expect(only(sim, "clinic").service.water).toBe(1);
		expect(only(sim, "waterTank").tank?.stored).toBeLessThan(5_000);
		expect(only(sim, "waterTank").tank?.stored).toBeGreaterThan(0);
	});

	test("hours repeated while it fills, stays full and draws down book what fresh solves book", () => {
		let sim = town();
		let differences = checkRepeatedHours(sim.world);
		placeOnStreet(sim, "waterTank");
		placeOnStreet(sim, "clinic");
		sim.advanceTo(140 * DAY);
		demolishBuilding(sim.world, only(sim, "waterPump"));
		sim.advance(24);

		expect(only(sim, "waterTank").tank?.stored).toBeLessThan(5_000);
		expect(differences).toEqual([]);
	});

	test("without one, the same clinic goes dry when the pump is lost", () => {
		let sim = town();
		placeOnStreet(sim, "clinic");
		sim.advanceTo(140 * DAY);
		demolishBuilding(sim.world, only(sim, "waterPump"));
		sim.advance(24);

		expect(only(sim, "clinic").service.water).toBe(0);
	});

	test("is offered among the water network's builds", () => {
		let sim = town();
		let water = networkListings(sim.world.content).find((network) => network.id === "water");

		expect(water?.producers).toContain("waterTank");
	});

	test("a game saved before tanks gets them to build", () => {
		let state = createSmallWorld().world.toJSON();
		let buildings = { ...state.content.buildings };
		delete buildings.waterTank;
		let old: WorldStateV56 = { ...state, version: 56, content: { ...state.content, buildings } };

		expect(World.fromJSON(old).content.buildings.waterTank).toEqual(BUILDING_TYPES.waterTank);
	});
});
