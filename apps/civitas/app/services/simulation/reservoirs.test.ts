/**
 * Specifies the river reservoir: what surveying riverside land says it would hold and drown,
 * the refusal that keeps homes from flooding unannounced, and how a working reservoir fills in
 * wet months and raises the river pumps' allowance in dry ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Command, RejectionCode } from "./commands";
import type { Simulation } from "./engine";
import type { Rect } from "./geometry";
import type { Building, WorldStateV54 } from "./types";

import { BUILDING_TYPES, TERRAIN } from "./catalog";
import { startConstruction } from "./commands";
import { isSea } from "./elevation";
import { rectTiles } from "./geometry";
import { toCentavos } from "./money";
import {
	DRY_SEASON_DAYS,
	FLOOD_CAPTURE_SHARE,
	RESERVOIR_COST_PER_CUBIC_METRE,
	RESERVOIR_DEPTH,
	stepReservoirs,
	surveyReservoir,
} from "./reservoirs";
import { firmRiver } from "./water-sources";
import { World } from "./world";

/** Flat riverside land, 4 m up, with the river along its southern edge 2 m up. */
const LAND: Rect = { x: 20, y: 2, width: 30, height: 20 };

const RIVER: Rect = { x: 20, y: 22, width: 30, height: 2 };

/** The basin the tests mark out: the land's southern half, beside the river. */
const BASIN: Rect = { x: 20, y: 12, width: 30, height: 10 };

/** What the basin holds: its 300 flat tiles of 100 m² under water to the embankment's crest. */
const STORAGE = 300 * 100 * RESERVOIR_DEPTH;

function riversideWorld(): Simulation {
	let sim = createSmallWorld({ width: 64, height: 48 });
	for (let tile of rectTiles(LAND)) {
		sim.world.setTile("terrain", tile, TERRAIN.grass);
		sim.world.setTile("elevation", tile, 2);
		sim.world.setTile("vegetation", tile, 0);
	}
	for (let tile of rectTiles(RIVER)) {
		sim.world.setTile("terrain", tile, TERRAIN.water);
		sim.world.setTile("elevation", tile, 1);
	}
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	sim.world.transfer(sim.world.data.city.external, account, toCentavos(100_000_000), "grant");
	return sim;
}

function reservoir(sim: Simulation, area: Rect, floodHomes?: boolean): Command {
	return { type: "build-reservoir", actor: sim.player, area, floodHomes };
}

function rejection(sim: Simulation, command: Command): RejectionCode | null {
	let result = sim.preview(command);
	return isFailure(result) ? result.error.code : null;
}

/** A working reservoir holding `stored` of `capacity` m³, as if its two years of works had run. */
function workingReservoir(sim: Simulation, capacity: number, stored: number): Building {
	let type = BUILDING_TYPES.riverReservoir;
	if (type === undefined) throw new Error("no reservoir type");
	let building = startConstruction(sim.world, type, BASIN, "a-test", []);
	building.status = "operating";
	delete building.completesAt;
	building.reservoir = { capacity, stored };
	return building;
}

describe("surveying a reservoir", () => {
	test("says what riverside land holds four metres deep, costs and releases", () => {
		let sim = riversideWorld();
		let survey = surveyReservoir(sim.world, BASIN);
		if (isFailure(survey)) throw survey.error;
		let storage = 300 * 100 * RESERVOIR_DEPTH;

		expect(survey.data).toMatchObject({
			hectares: 3,
			storage,
			release: Math.round(storage / DRY_SEASON_DAYS),
			cost: storage * RESERVOIR_COST_PER_CUBIC_METRE,
			lost: { buildings: [], homes: 0, residents: 0, roadTiles: 0, lineTiles: 0 },
			feeder: null,
		});
	});

	test("away from the river, is fed by a trunk main from the nearest bank priced by its length", () => {
		let sim = riversideWorld();
		let area = { ...BASIN, y: 2 };
		let survey = surveyReservoir(sim.world, area);
		if (isFailure(survey)) throw survey.error;
		let route = Array.from({ length: 10 }, (_, step) => ({ x: 20, y: 21 - step }));
		let feeder = { from: { x: 20, y: 22 }, route, length: 100, cost: 100 * 35 };

		expect(survey.data.feeder).toEqual(feeder);
		expect(survey.data.cost).toBe(STORAGE * RESERVOIR_COST_PER_CUBIC_METRE + feeder.cost);
		let preview = sim.preview(reservoir(sim, area));
		if (isFailure(preview)) throw preview.error;
		expect(preview.data.reservoir?.feeder).toEqual({ from: feeder.from, length: 100, cost: 3_500 });
	});

	test("floods the low part of a valley side up to the crest and leaves the slope above dry", () => {
		let sim = riversideWorld();
		for (let tile of rectTiles(BASIN)) {
			sim.world.setTile("elevation", tile, 2 + (BASIN.y + BASIN.height - 1 - tile.y));
		}
		let survey = surveyReservoir(sim.world, BASIN);
		if (isFailure(survey)) throw survey.error;
		let depths = [15, 13, 11, 9, 7, 5, 3, 1];

		expect(survey.data.storage).toBe(30 * 100 * depths.reduce((sum, depth) => sum + depth, 0));
	});

	test("refuses land with no river within reach of a feeder", () => {
		let sim = riversideWorld();
		let { width, height } = sim.world.layers.terrain;
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				let tile = { x, y };
				if (sim.world.layers.terrain.get(tile) !== TERRAIN.water || isSea(sim.world, tile))
					continue;
				sim.world.setTile("terrain", tile, TERRAIN.grass);
			}
		}
		let survey = surveyReservoir(sim.world, BASIN);

		expect(isFailure(survey) && survey.error.code).toBe("needs-water");
	});

	test("refuses land over the river's water, or too small to be worth it", () => {
		let sim = riversideWorld();
		let code = (area: Rect) => {
			let survey = surveyReservoir(sim.world, area);
			return isFailure(survey) ? survey.error.code : null;
		};

		expect(code({ ...BASIN, height: 11 })).toBe("unbuildable-terrain");
		expect(code({ ...BASIN, y: 20, height: 2 })).toBe("reservoir-too-small");
	});

	test("is never placed like a building, only marked out", () => {
		let sim = riversideWorld();
		let command: Command = {
			type: "place-building",
			actor: sim.player,
			building: "riverReservoir",
			x: BASIN.x,
			y: BASIN.y,
		};

		expect(rejection(sim, command)).toBe("drawn-not-placed");
	});
});

describe("building a reservoir", () => {
	test("pays the survey's cost and starts two years of works holding nothing yet", () => {
		let sim = riversideWorld();
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);

		expect(isSuccess(sim.execute(reservoir(sim, BASIN)))).toBe(true);
		let built = sim.world.buildings().find((building) => building.type === "riverReservoir");
		expect(built).toMatchObject({ ...BASIN, status: "construction" });
		expect(built?.reservoir).toEqual({ capacity: STORAGE, stored: 0 });
		expect(before - sim.world.balance(account)).toBe(
			toCentavos(STORAGE * RESERVOIR_COST_PER_CUBIC_METRE),
		);
	});

	test("floods homes only once the player has seen them, and drowns them then", () => {
		let sim = riversideWorld();
		let house = BUILDING_TYPES.house;
		if (house === undefined) throw new Error("no house type");
		let home = startConstruction(sim.world, house, { x: 30, y: 14, ...size(house) }, "a-test", []);
		home.status = "operating";
		let survey = surveyReservoir(sim.world, BASIN);

		expect(isSuccess(survey) && survey.data.lost).toMatchObject({
			buildings: [home.id],
			homes: 1,
		});
		expect(rejection(sim, reservoir(sim, BASIN))).toBe("floods-homes");
		expect(isSuccess(sim.execute(reservoir(sim, BASIN, true)))).toBe(true);
		expect(sim.world.data.buildings[home.id]).toBeUndefined();
	});
});

describe("the preview a page shows", () => {
	test("carries what the reservoir holds, releases and drowns", () => {
		let sim = riversideWorld();
		let preview = sim.preview(reservoir(sim, BASIN));

		expect(isSuccess(preview) && preview.data.reservoir).toEqual({
			hectares: 3,
			storage: STORAGE,
			release: Math.round(STORAGE / DRY_SEASON_DAYS),
			lost: { buildings: [], homes: 0, residents: 0, roadTiles: 0, lineTiles: 0 },
		});
	});

	test("carries the homes it drowns on the refusal that waits for the player to confirm", () => {
		let sim = riversideWorld();
		let house = BUILDING_TYPES.house;
		if (house === undefined) throw new Error("no house type");
		let home = startConstruction(sim.world, house, { x: 30, y: 14, ...size(house) }, "a-test", []);
		home.status = "operating";
		let preview = sim.preview(reservoir(sim, BASIN));

		expect(isFailure(preview) && preview.error.reservoir?.lost).toMatchObject({
			buildings: [home.id],
			homes: 1,
		});
	});
});

describe("a working reservoir", () => {
	test("tops up the river pumps' allowance from what it holds when they want more", () => {
		let sim = riversideWorld();
		let basin = workingReservoir(sim, 900_000, 600_000);
		let river = stepReservoirs(sim.world, { flow: 10_000, allowance: 3_000 }, 8_000, 30);

		expect(river.allowance).toBe(8_000);
		expect(basin.reservoir?.stored).toBe(600_000 - 5_000 * 30);
	});

	test("releases no faster than spreads a full basin over a dry season", () => {
		let sim = riversideWorld();
		let basin = workingReservoir(sim, 900_000, 900_000);
		let river = stepReservoirs(sim.world, { flow: 10_000, allowance: 0 }, 50_000, 30);

		expect(river.allowance).toBe(900_000 / DRY_SEASON_DAYS);
		expect(basin.reservoir?.stored).toBe(900_000 - 300_000);
	});

	test("fills in a wet month from what the pumps leave and a share of the flood", () => {
		let sim = riversideWorld();
		let basin = workingReservoir(sim, 900_000, 0);
		let river = stepReservoirs(sim.world, { flow: 20_000, allowance: 6_000 }, 4_000, 30);

		expect(river.allowance).toBe(6_000);
		expect(basin.reservoir?.stored).toBe(20_000 * FLOOD_CAPTURE_SHARE * 30 + 2_000 * 30);
	});

	test("lets developers count on its dry-season release", () => {
		let sim = riversideWorld();
		let before = firmRiver(sim.world);
		workingReservoir(sim, 900_000, 0);

		expect(firmRiver(sim.world)).toBeCloseTo(before + 900_000 / DRY_SEASON_DAYS);
	});
});

describe("saves", () => {
	test("a game saved before reservoirs gets them to build", () => {
		let sim = createSmallWorld();
		let state = sim.world.toJSON();
		let buildings = { ...state.content.buildings };
		delete buildings.riverReservoir;
		let old: WorldStateV54 = { ...state, version: 54, content: { ...state.content, buildings } };

		expect(World.fromJSON(old).content.buildings.riverReservoir).toEqual(
			BUILDING_TYPES.riverReservoir,
		);
	});
});

function size(type: { width: number; height: number }): { width: number; height: number } {
	return { width: type.width, height: type.height };
}
