/**
 * City limits: a new city owns two blocks around the end of the regional highway, the rest of the
 * map is the province's, and only networks cross it, paying a right of way, while open games,
 * small maps and older saves keep the whole map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Command } from "./commands";
import type { Point } from "./geometry";
import type { GameSettings } from "./settings";
import type { WorldStateV48 } from "./types";

import { BUILDING_TYPES, ROAD, TERRAIN } from "./catalog";
import { Simulation } from "./engine";
import {
	inlandCoast,
	insideLimits,
	landWithinLimits,
	RIGHT_OF_WAY_SHARE,
	RURAL_LAND_PRICE,
	START_AREA_TILES,
	territoryAt,
} from "./limits";
import { toCentavos } from "./money";
import { PRESETS } from "./settings";
import { World } from "./world";

const CITY = "g-ar-caba";
const PROVINCE = "g-ar-ba";

/** A new game of `size` tiles square under `settings`, the realistic preset unless given. */
function game(size = 512, settings: GameSettings = PRESETS.realistic): Simulation {
	return Simulation.create({ seed: "limits", width: size, height: size, settings });
}

/** The first land tile on `row` east of `from` that is outside the city's limits. */
function outsideOnRow(sim: Simulation, row: number, from: number): Point {
	for (let x = from; x < sim.world.data.config.width; x++) {
		let tile = { x, y: row };
		let land = sim.world.layers.terrain.get(tile) !== TERRAIN.water;
		if (land && !insideLimits(sim.world, tile)) return tile;
	}
	throw new Error(`No land outside the limits on row ${row}`);
}

/** The city's start area, read back from the territory layer. */
function cityTiles(sim: Simulation): Point[] {
	let tiles: Point[] = [];
	let { width, height } = sim.world.data.config;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) if (insideLimits(sim.world, { x, y })) tiles.push({ x, y });
	}
	return tiles;
}

describe("the start", () => {
	test("a city owns two blocks at the highway's end near the bluff, and the province the rest", () => {
		let sim = game();
		let tiles = cityTiles(sim);
		expect(tiles).toHaveLength(START_AREA_TILES * START_AREA_TILES);
		let xs = tiles.map((tile) => tile.x);
		let ys = tiles.map((tile) => tile.y);
		let row = 256;
		let end = 0;
		while (sim.world.layers.transport.get({ x: end, y: row }) === ROAD.highway) end += 1;
		let highwayEnd = { x: end, y: row };
		expect(end).toBeGreaterThan(512 / 2);
		expect(Math.min(...xs)).toBeLessThanOrEqual(highwayEnd.x);
		expect(Math.max(...xs)).toBeGreaterThan(highwayEnd.x);
		expect(Math.min(...ys)).toBeLessThanOrEqual(highwayEnd.y);
		expect(Math.max(...ys)).toBeGreaterThan(highwayEnd.y);
		expect(Math.min(...xs) % 64).toBe(0);
		expect(Math.min(...ys) % 64).toBe(0);
		expect(territoryAt(game(512, PRESETS.relaxed).world, { x: 0, y: 0 })).toBe("t-ar-ba");
	});

	test("the land figure counts dry land inside the limits and what is still free", () => {
		let sim = game();
		let land = landWithinLimits(sim.world);
		expect(land?.area).toBeGreaterThan(0);
		expect(land?.area).toBeLessThanOrEqual(START_AREA_TILES * START_AREA_TILES);
		expect(land?.free).toBeLessThan(land?.area ?? 0);
		let tile = cityTiles(sim).find(
			(point) =>
				sim.world.layers.transport.get(point) === ROAD.none &&
				sim.world.layers.zoning.get(point) === 0 &&
				sim.world.layers.terrain.get(point) !== TERRAIN.water &&
				sim.world.buildingAt(point) === undefined,
		);
		if (tile === undefined) throw new Error("No free tile in the city");
		sim.world.setTile("zoning", tile, 1);
		expect(landWithinLimits(sim.world)?.free).toBe((land?.free ?? 0) - 1);
		expect(landWithinLimits(game(512, PRESETS.sandbox).world)).toBeNull();
	});

	test("the sea lies within two blocks of the start on the full map", () => {
		let sim = Simulation.create({
			seed: "limits",
			width: 1420,
			height: 1420,
			settings: PRESETS.realistic,
		});
		let tiles = cityTiles(sim);
		let east = Math.max(...tiles.map((tile) => tile.x));
		let row = tiles[0]?.y ?? 0;
		let shore = east;
		while (sim.world.layers.terrain.get({ x: shore, y: row }) !== TERRAIN.water) shore += 1;
		expect(shore - east).toBeLessThanOrEqual(2 * 64);
		let coast = inlandCoast(sim.world);
		expect(coast?.direction).toMatch(/east/);
		expect(coast?.kilometres).toBeGreaterThan(0);
		expect(coast?.kilometres).toBeLessThanOrEqual(1.4);
	});

	test("an open map has no inland coast to point at", () => {
		expect(inlandCoast(game(512, PRESETS.sandbox).world)).toBeNull();
	});

	test("the sandbox, a small town's map and a map the start area covers stay open", () => {
		expect(game(512, PRESETS.sandbox).world.data.limits).toBeUndefined();
		expect(game(128).world.data.limits).toBeUndefined();
		let classic = Simulation.create({ seed: "limits", settings: PRESETS.realistic });
		expect(classic.world.data.limits).toBeUndefined();
		expect(insideLimits(classic.world, { x: 0, y: 0 })).toBe(true);
	});

	test("the relaxed preset limits the city to land the province sells, at half price", () => {
		expect(PRESETS.relaxed.cityLimits).toBe("province");
		expect(PRESETS.relaxed.landPurchase).toBe("half");
		expect(game(512, PRESETS.relaxed).world.data.limits).toBeDefined();
	});
});

describe("work outside the limits", () => {
	test("zoning and buildings are refused with the limits as the reason", () => {
		let sim = game();
		let tile = outsideOnRow(sim, 200, 0);
		let zoning: Command = {
			type: "zone",
			actor: CITY,
			zone: "residential",
			area: { ...tile, width: 2, height: 2 },
		};
		let refused = sim.execute(zoning);
		expect(isFailure(refused) && refused.error.code).toBe("outside-limits");
		let school: Command = { type: "place-building", actor: CITY, building: "school", ...tile };
		let placed = sim.execute(school);
		expect(isFailure(placed) && placed.error.code).toBe("outside-limits");
	});

	test("a street stops at the limits, and an avenue crosses them paying the province", () => {
		let sim = game();
		let row = 256 - 10;
		let inside = { x: 200, y: row };
		let outside = outsideOnRow(sim, row, inside.x);
		let to = { x: outside.x + 9, y: row };
		let street: Command = { type: "build-road", actor: CITY, from: inside, to };
		let refused = sim.execute(street);
		expect(isFailure(refused) && refused.error.code).toBe("outside-limits");

		let province = sim.world.balance("a-g-ar-ba");
		let avenue: Command = { ...street, design: "avenue-4" };
		let plan = unwrap(sim.execute(avenue));
		let crossed = to.x - outside.x + 1;
		let owed = toCentavos(crossed * RURAL_LAND_PRICE * 100 * RIGHT_OF_WAY_SHARE);
		expect(plan.rightOfWay).toBe(owed);
		expect(sim.world.balance("a-g-ar-ba") - province).toBe(owed);
		expect(plan.cost).toBeGreaterThan(owed);
		expect(sim.world.data.ledger.current["a-g-ar-caba"]?.["right-of-way"]).toBe(-owed);
	});

	test("power lines cross the limits", () => {
		let sim = game();
		let row = 256 - 20;
		let outside = outsideOnRow(sim, row, 200);
		let line: Command = {
			type: "build-line",
			actor: CITY,
			network: "electricity",
			from: { x: 200, y: row },
			to: { x: outside.x + 4, y: row },
		};
		expect(isSuccess(sim.execute(line))).toBe(true);
	});

	test("a water intake may stand outside the limits, on the water's edge", () => {
		let sim = game(512, { ...PRESETS.realistic, resourceDiscovery: "revealed" });
		let pump = BUILDING_TYPES.waterPump;
		let placed = false;
		let { width, height } = sim.world.data.config;
		for (let y = 0; y < height && !placed; y += 2) {
			for (let x = 0; x < width && !placed; x += 2) {
				if (insideLimits(sim.world, { x, y })) continue;
				let command: Command = { type: "place-building", actor: CITY, building: "waterPump", x, y };
				let result = sim.execute(command);
				if (isSuccess(result)) placed = true;
				else expect(result.error.code).not.toBe("outside-limits");
			}
		}
		expect(pump?.waterSource).toBe("intake");
		expect(placed).toBe(true);
	});

	test("a water plant built to a major scale needs land the city owns", () => {
		let sim = game(512, { ...PRESETS.realistic, resourceDiscovery: "revealed" });
		sim.world.data.stats.population = 10_000_000;
		let tile = outsideOnRow(sim, 200, 0);
		let plant: Command = {
			type: "place-building",
			actor: CITY,
			building: "estuaryPlantStarter",
			...tile,
		};
		let refused = sim.execute(plant);
		expect(BUILDING_TYPES.estuaryPlantStarter?.scale).toBe("major");
		expect(isFailure(refused) && refused.error.code).toBe("outside-limits");
	});

	test("the province builds on its own land", () => {
		let sim = game();
		let tile = outsideOnRow(sim, 200, 0);
		let zoning: Command = {
			type: "zone",
			actor: PROVINCE,
			zone: "residential",
			area: { ...tile, width: 1, height: 1 },
		};
		let result = sim.execute(zoning);
		expect(isFailure(result) && result.error.code).not.toBe("outside-limits");
		expect(isFailure(result) && result.error.code).not.toBe("outside-jurisdiction");
	});
});

describe("saves", () => {
	test("a game with limits keeps them through a save", () => {
		let sim = game();
		let restored = World.fromJSON(sim.world.toJSON());
		expect(restored.data.limits).toEqual(sim.world.data.limits);
		expect(cityTiles({ world: restored } as Simulation)).toHaveLength(START_AREA_TILES ** 2);
	});

	test("a save from before limits keeps its whole map open", () => {
		let sim = game(512, PRESETS.sandbox);
		let { cityLimits, landPurchase, mapSize, ...settings } = sim.world.data.config.settings;
		let state = sim.world.toJSON();
		let old: WorldStateV48 = { ...state, version: 48, config: { ...state.config, settings } };
		let migrated = World.fromJSON(old);
		expect(migrated.data.limits).toBeUndefined();
		expect(migrated.data.config.settings.cityLimits).toBe("open");
		expect(migrated.data.config.settings.mapSize).toBe("medium");
		expect([cityLimits, landPurchase, mapSize]).toEqual(["open", "full", "full"]);
	});
});
