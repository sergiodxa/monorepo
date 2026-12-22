/**
 * Specifies how a placement offers to join a source to the city's networks: what the preview
 * names, what connecting lays and charges, and the refusal when no line of the city's is near.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Command } from "./commands";

import { ROAD } from "./catalog";
import { Simulation } from "./engine";
import { buildStarterUtilities } from "./layouts";
import { DEFAULT_SETTINGS } from "./settings";

/** A town on the bluff, with the river's shore below it at a lot no street or line reaches. */
function bluffTown(): Simulation {
	let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const };
	let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	return sim;
}

/** The first lot, in row order, where a pump may stand with the town's water lines at its edge. */
function joinedPumpLot(sim: Simulation): { x: number; y: number } {
	let { terrain } = sim.world.layers;
	let water = sim.world.utilityNetwork("water");
	let regional = sim.world.regionalUtilityComponent("water");
	for (let y = 0; y < terrain.height; y++) {
		for (let x = 0; x < terrain.width; x++) {
			if (water.accessOf({ x, y, width: 2, height: 2 }) !== regional) continue;
			if (isSuccess(sim.preview(pumpAt(sim, x, y)))) return { x, y };
		}
	}
	throw new Error("no joined pump lot");
}

/**
 * The water developers count as available after a day with a finished pump at (427, 194), the
 * lot below the bluff, joined by buried lines when `connect`, standing alone otherwise.
 */
function availableWaterWithPump(connect: boolean): number {
	let sim = bluffTown();
	expect(isSuccess(sim.execute(pumpAt(sim, 427, 194, connect)))).toBe(true);
	let pump = sim.world.buildings().find((building) => building.x === 427 && building.y === 194);
	if (pump === undefined) throw new Error("no pump");
	pump.status = "operating";
	sim.advance(24);
	let survey = sim
		.diagnostics()
		.development.map((report) => report.survey)
		.find((each) => each !== undefined && each !== null);
	if (survey === undefined || survey === null) throw new Error("no development survey");
	return survey.water.available;
}

/**
 * A starter town whose power lines no longer reach the region's: the highway's lines are lifted
 * between the region's entry and the buildings, so the town runs on its own grid.
 */
function islandGridTown(): Simulation {
	let sim = createSmallWorld({}, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	let { transport } = sim.world.layers;
	let entry = sim.world.regionalUtilityEntry("electricity");
	let near = (x: number, y: number) =>
		(entry !== null && Math.abs(entry.x - x) + Math.abs(entry.y - y) <= 2) ||
		sim.world
			.buildings()
			.some(
				(building) =>
					x >= building.x - 3 &&
					x < building.x + building.width + 3 &&
					y >= building.y - 3 &&
					y < building.y + building.height + 3,
			);
	let highway = [];
	for (let y = 0; y < transport.height; y++) {
		for (let x = 0; x < transport.width; x++) {
			if (transport.get({ x, y }) === ROAD.highway && !near(x, y)) highway.push({ x, y });
		}
	}
	sim.world.setUtilities("electricity", highway, null, sim.player);
	return sim;
}

/** The first lot, in row order, where a generator may stand on the grid `component` alone. */
function townGeneratorLot(sim: Simulation, component: number | null): { x: number; y: number } {
	let lines = sim.world.utilityNetwork("electricity");
	let { height, width } = sim.world.layers.terrain;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (lines.accessOf({ x, y, width: 2, height: 2 }) !== component) continue;
			let command: Command = {
				type: "place-building",
				actor: sim.player,
				building: "generator",
				x,
				y,
			};
			if (isSuccess(sim.preview(command))) return { x, y };
		}
	}
	throw new Error("no generator lot on the town's lines");
}

function pumpAt(sim: Simulation, x: number, y: number, connect?: boolean): Command {
	return { type: "place-building", actor: sim.player, building: "waterPump", x, y, connect };
}

describe("joining a source to the city's networks", () => {
	test("a pump below the bluff is offered water and power lines, charged only when it connects", () => {
		let sim = bluffTown();
		let plain = sim.preview(pumpAt(sim, 427, 194));
		if (isFailure(plain)) throw plain.error;
		let offer = plain.data.connection;

		expect(offer?.networks).toEqual(["electricity", "water"]);
		expect(offer?.length).toBeGreaterThan(0);
		expect(offer?.cost).toBeGreaterThan(0);
		let connected = sim.preview(pumpAt(sim, 427, 194, true));
		if (isFailure(connected)) throw connected.error;
		expect(connected.data.cost).toBe(plain.data.cost + (offer?.cost ?? 0));
	});

	test("connecting lays the lines, so the pump joins the region-supplied water and power", () => {
		let sim = bluffTown();
		expect(isSuccess(sim.execute(pumpAt(sim, 427, 194, true)))).toBe(true);
		let pump = sim.world.buildings().find((building) => building.x === 427 && building.y === 194);
		if (pump === undefined) throw new Error("no pump");

		for (let network of ["water", "electricity"] as const) {
			let access = sim.world.utilityNetwork(network).accessOf(pump);
			expect(access).toBe(sim.world.regionalUtilityComponent(network));
		}
	});

	test("a pump the town's lines already reach is offered nothing", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		let lot = joinedPumpLot(sim);
		let preview = sim.preview(pumpAt(sim, lot.x, lot.y));
		if (isFailure(preview)) throw preview.error;

		expect(preview.data.connection).toBeUndefined();
	});

	test("connecting is refused when no line of the city's lies within reach", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		let lot = joinedPumpLot(sim);
		let layer = sim.world.utilityLayer("water");
		let lines = [];
		for (let y = 0; y < layer.height; y++) {
			for (let x = 0; x < layer.width; x++) if (layer.get({ x, y }) !== 0) lines.push({ x, y });
		}
		sim.world.setUtilities("water", lines, null, sim.player);
		let refused = sim.preview(pumpAt(sim, lot.x, lot.y, true));

		expect(isFailure(refused) && refused.error.code).toBe("no-connection");
	});

	test("developers count a pump joined only by buried lines, and never a stranded one", () => {
		let stranded = availableWaterWithPump(false);
		let joined = availableWaterWithPump(true);

		expect(joined - stranded).toBeGreaterThan(100);
	});

	test("a generator on a town's own grid, apart from the region's, is joined and counted", () => {
		let sim = islandGridTown();
		let town = sim.world.buildings().find((building) => building.type === "generator");
		if (town === undefined) throw new Error("no starter generator");
		let grid = sim.world.utilityNetwork("electricity");
		let own = grid.accessOf(town);
		expect(own).not.toBeNull();
		let regional = sim.world.regionalUtilityComponent("electricity");
		expect(regional).not.toBeNull();
		expect(own).not.toBe(regional);

		let lot = townGeneratorLot(sim, own);
		let command: Command = {
			type: "place-building",
			actor: sim.player,
			building: "generator",
			...lot,
		};
		let preview = sim.preview(command);
		if (isFailure(preview)) throw preview.error;
		expect(preview.data.connection).toBeUndefined();

		sim.advance(24);
		let survey = sim
			.diagnostics()
			.development.map((report) => report.survey)
			.find((each) => each !== undefined && each !== null);
		expect(survey?.electricity.available).toBeGreaterThan(
			sim.world.data.config.connections.electricityImport,
		);
	});
});
