/**
 * Tests for the command interface: buildings occupy exactly their footprint, sites refuse
 * overlaps, water, the map's edge and other jurisdictions, and every refused command names its
 * reason and leaves the saved world byte for byte as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { beforeAll, describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Command, RejectionCode } from "./commands";
import type { Simulation } from "./engine";
import type { Point } from "./geometry";

import { MONTH } from "./calendar";
import { BUILDING_TYPES, ROAD, TERRAIN, ZONE } from "./catalog";
import { renovateBuilding } from "./commands";
import { rectEdgeNeighbors, rectTiles } from "./geometry";
import { toCentavos } from "./money";
import { DEFAULT_SETTINGS } from "./settings";
import { renovationFigures } from "./technology";

/** A grass lot inside the highway corridor, which terrain generation always keeps clear. */
const CORRIDOR_LOT: Point = { x: 2, y: 13 };

/** The rejection code `sim` gives `command`, or null when it is accepted. */
function rejection(sim: Simulation, command: Command): RejectionCode | null {
	let result = sim.execute(command);
	return isFailure(result) ? result.error.code : null;
}

/** The first water tile on the map, scanning row by row. */
function firstWaterTile(sim: Simulation): Point {
	let { terrain } = sim.world.layers;
	for (let y = 0; y < terrain.height; y++) {
		for (let x = 0; x < terrain.width - 1; x++) {
			if (terrain.get({ x, y }) === TERRAIN.water) return { x, y };
		}
	}
	throw new Error("The test map has no water");
}

describe("place-building", () => {
	test("a type whose required technology its era retired is refused", () => {
		let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, startYear: 2050 } });
		let command = { type: "place-building", actor: sim.player, building: "generator" } as const;
		expect(rejection(sim, { ...command, ...CORRIDOR_LOT })).toBe("technology-unavailable");
	});

	test("a new building records the technologies its era offers its type", () => {
		let sim = createSmallWorld();
		sim.execute({ type: "place-building", actor: sim.player, building: "school", ...CORRIDOR_LOT });
		expect(sim.world.buildings()[0]?.technology).toEqual([]);
	});

	test("maps every footprint tile to the building and leaves its neighbours free", () => {
		let sim = createSmallWorld();
		let result = sim.execute({
			type: "place-building",
			actor: sim.player,
			building: "school",
			...CORRIDOR_LOT,
		});

		expect(isSuccess(result)).toBe(true);
		let [school] = sim.world.buildings();
		let type = BUILDING_TYPES.school;
		expect(school).toMatchObject({ ...CORRIDOR_LOT, width: type?.width, height: type?.height });
		if (school === undefined) return;
		let tiles = [...rectTiles(school)];
		expect(tiles).toHaveLength((type?.width ?? 0) * (type?.height ?? 0));
		for (let tile of tiles) expect(sim.world.buildingAt(tile)?.id).toBe(school.id);
		for (let tile of rectEdgeNeighbors(school)) expect(sim.world.buildingAt(tile)).toBeUndefined();
	});

	test("charges the construction cost to the actor and pays it to the external market", () => {
		let sim = createSmallWorld();
		let { account } = sim.world.data.governments[sim.player] ?? { account: "" };
		let treasury = sim.world.balance(account);
		let external = sim.world.balance(sim.world.data.city.external);

		let result = sim.execute({
			type: "place-building",
			actor: sim.player,
			building: "park",
			...CORRIDOR_LOT,
		});

		expect(isSuccess(result) && result.data.cost).toBe(300_000);
		expect(sim.world.balance(account)).toBe(treasury - 300_000);
		expect(sim.world.balance(sim.world.data.city.external)).toBe(external + 300_000);
	});

	test("refuses a building on another building's tiles", () => {
		let sim = createSmallWorld();
		sim.execute({ type: "place-building", actor: sim.player, building: "school", ...CORRIDOR_LOT });

		let overlap = { type: "place-building", actor: sim.player, building: "park" } as const;
		expect(rejection(sim, { ...overlap, x: CORRIDOR_LOT.x + 3, y: CORRIDOR_LOT.y + 2 })).toBe(
			"occupied",
		);
		expect(rejection(sim, { ...overlap, x: CORRIDOR_LOT.x - 1, y: CORRIDOR_LOT.y - 1 })).toBe(
			"occupied",
		);
		expect(sim.world.buildings()).toHaveLength(1);
	});

	test("refuses a building across a road", () => {
		let sim = createSmallWorld();
		let highwayRow = sim.world.data.config.height / 2;

		let code = rejection(sim, {
			type: "place-building",
			actor: sim.player,
			building: "generator",
			x: 2,
			y: highwayRow - 1,
		});

		expect(code).toBe("occupied");
		expect(sim.world.layers.transport.get({ x: 2, y: highwayRow })).toBe(ROAD.highway);
	});

	test("refuses a building on water", () => {
		let sim = createSmallWorld();
		let water = firstWaterTile(sim);

		expect(
			rejection(sim, { type: "place-building", actor: sim.player, building: "park", ...water }),
		).toBe("unbuildable-terrain");
	});

	test("refuses a footprint that extends off the map", () => {
		let sim = createSmallWorld();
		let { width, height } = sim.world.data.config;
		let park = { type: "place-building", actor: sim.player, building: "park" } as const;

		expect(rejection(sim, { ...park, x: width - 1, y: 0 })).toBe("out-of-bounds");
		expect(rejection(sim, { ...park, x: 0, y: height - 1 })).toBe("out-of-bounds");
		expect(rejection(sim, { ...park, x: -1, y: 4 })).toBe("out-of-bounds");
	});

	test("refuses a government building outside the actor's jurisdiction", () => {
		let sim = createSmallWorld();

		expect(
			rejection(sim, {
				type: "place-building",
				actor: "g-ar-ba",
				building: "generator",
				...CORRIDOR_LOT,
			}),
		).toBe("outside-jurisdiction");
	});
});

describe("jurisdiction", () => {
	test("a nation governs the mapped city inside its country", () => {
		let sim = createSmallWorld();
		sim.world.transfer(sim.world.data.city.external, "a-g-ar", toCentavos(1_000_000), "test-grant");

		expect(
			rejection(sim, {
				type: "place-building",
				actor: "g-ar",
				building: "generator",
				...CORRIDOR_LOT,
			}),
		).toBeNull();
	});

	test("a province governs none of the city it does not contain", () => {
		let sim = createSmallWorld();

		expect(
			rejection(sim, {
				type: "place-building",
				actor: "g-ar-ba",
				building: "generator",
				...CORRIDOR_LOT,
			}),
		).toBe("outside-jurisdiction");
	});
});

describe("funds", () => {
	test("a treasury short of the cost is refused with what it holds and what the work costs", () => {
		let sim = createSmallWorld({ startingFunds: 1_000 });
		let treasury = sim.world.balance("a-g-ar-caba");

		let result = sim.execute({
			type: "place-building",
			actor: sim.player,
			building: "school",
			...CORRIDOR_LOT,
		});

		expect(isFailure(result) && result.error.code).toBe("insufficient-funds");
		expect(isFailure(result) && result.error.detail).toEqual({
			measured: treasury,
			allowed: toCentavos(BUILDING_TYPES.school?.constructionCost ?? 0),
			unit: "centavos",
		});
	});
});

describe("build-road", () => {
	test("charges only the new tiles and clears their zoning", () => {
		let sim = createSmallWorld();
		sim.execute({
			type: "zone",
			actor: sim.player,
			zone: "residential",
			area: { x: 12, y: 14, width: 4, height: 1 },
		});
		let treasury = sim.world.balance("a-g-ar-caba");

		let result = sim.execute({
			type: "build-road",
			actor: sim.player,
			from: { x: 10, y: 14 },
			to: { x: 15, y: 14 },
		});

		let price = sim.world.data.config.prices.road;
		let perTile = price + (price * (6 + 9)) / 22;
		expect(isSuccess(result) && result.data.cost).toBe(toCentavos(6 * perTile));
		expect(sim.world.balance("a-g-ar-caba")).toBe(treasury - toCentavos(6 * perTile));
		expect(sim.world.layers.zoning.get({ x: 13, y: 14 })).toBe(ZONE.none);
		let again = sim.execute({
			type: "build-road",
			actor: sim.player,
			from: { x: 10, y: 14 },
			to: { x: 16, y: 14 },
		});
		expect(isSuccess(again) && again.data.cost).toBe(toCentavos(perTile));
	});

	test("climbs one elevation step a tile and refuses anything steeper", () => {
		let sim = createSmallWorld();
		let row = 2;
		for (let x = 2; x <= 6; x++) {
			sim.world.setTile("terrain", { x, y: row }, TERRAIN.grass);
			sim.world.setTile("elevation", { x, y: row }, 10 + Math.min(x - 2, 2));
		}
		let gentle: Command = {
			type: "build-road",
			actor: sim.player,
			from: { x: 2, y: row },
			to: { x: 6, y: row },
		};
		expect(isSuccess(sim.preview(gentle))).toBe(true);

		sim.world.setTile("elevation", { x: 5, y: row }, 14);
		let before = JSON.stringify(sim.snapshot());
		let steep = sim.execute(gentle);
		expect(isFailure(steep) && steep.error.code).toBe("uneven-ground");
		expect(isFailure(steep) && steep.error.detail).toEqual({
			measured: 4,
			allowed: 2,
			unit: "m",
			at: { x: 5, y: row },
		});
		expect(JSON.stringify(sim.snapshot())).toBe(before);
	});

	test("the steepest climb a street takes is the world's own setting", () => {
		let sim = createSmallWorld({ roadMaxClimb: 4 });
		for (let x = 2; x <= 6; x++) {
			sim.world.setTile("terrain", { x, y: 2 }, TERRAIN.grass);
			sim.world.setTile("elevation", { x, y: 2 }, 10 + 2 * (x - 2));
		}

		expect(
			rejection(sim, {
				type: "build-road",
				actor: sim.player,
				from: { x: 2, y: 2 },
				to: { x: 6, y: 2 },
			}),
		).toBeNull();
	});

	test("refuses a road across water or through a building", () => {
		let sim = createSmallWorld();
		let water = firstWaterTile(sim);
		sim.execute({ type: "place-building", actor: sim.player, building: "park", ...CORRIDOR_LOT });

		expect(rejection(sim, { type: "build-road", actor: sim.player, from: water, to: water })).toBe(
			"unbuildable-terrain",
		);
		expect(
			rejection(sim, {
				type: "build-road",
				actor: sim.player,
				from: { x: 0, y: 14 },
				to: { x: 6, y: 14 },
			}),
		).toBe("occupied");
	});
});

describe("zone", () => {
	test("zones land and skips roads and water", () => {
		let sim = createSmallWorld();
		let water = firstWaterTile(sim);
		let highwayRow = sim.world.data.config.height / 2;
		sim.execute({
			type: "zone",
			actor: sim.player,
			zone: "industrial",
			area: { ...water, width: 1, height: 1 },
		});
		sim.execute({
			type: "zone",
			actor: sim.player,
			zone: "commercial",
			area: { x: 0, y: highwayRow - 1, width: 3, height: 3 },
		});

		expect(sim.world.layers.zoning.get(water)).toBe(ZONE.none);
		expect(sim.world.layers.zoning.get({ x: 1, y: highwayRow })).toBe(ZONE.none);
		expect(sim.world.layers.zoning.get({ x: 1, y: highwayRow - 1 })).toBe(ZONE.commercial);
	});
});

describe("demolish", () => {
	test("frees every tile of the building", () => {
		let sim = createSmallWorld();
		sim.execute({ type: "place-building", actor: sim.player, building: "school", ...CORRIDOR_LOT });

		let result = sim.execute({
			type: "demolish",
			actor: sim.player,
			x: CORRIDOR_LOT.x + 1,
			y: CORRIDOR_LOT.y + 1,
		});

		expect(isSuccess(result)).toBe(true);
		expect(sim.world.buildings()).toHaveLength(0);
		expect(sim.world.isFree({ ...CORRIDOR_LOT, width: 4, height: 3 })).toBe(true);
	});

	test("refuses the regional highway and empty land", () => {
		let sim = createSmallWorld();
		let highwayRow = sim.world.data.config.height / 2;

		expect(rejection(sim, { type: "demolish", actor: sim.player, x: 3, y: highwayRow })).toBe(
			"not-owner",
		);
		expect(rejection(sim, { type: "demolish", actor: sim.player, ...CORRIDOR_LOT })).toBe(
			"nothing-to-demolish",
		);
	});
});

describe("rejected commands", () => {
	let sim: Simulation;

	beforeAll(() => {
		sim = createSmallWorld();
		layoutStarterCity(sim);
		sim.advanceTo(2 * MONTH);
	});

	let lot = { x: 2, y: 13 };
	let cases: Array<{ name: string; command: (player: string) => Command; code: RejectionCode }> = [
		{
			name: "an unknown actor",
			command: () => ({
				type: "zone",
				actor: "g-atlantis",
				zone: "residential",
				area: { ...lot, width: 2, height: 2 },
			}),
			code: "unknown-actor",
		},
		{
			name: "an unknown building type",
			command: (actor) => ({ type: "place-building", actor, building: "stadium", ...lot }),
			code: "unknown-building-type",
		},
		{
			name: "a type only developers build",
			command: (actor) => ({ type: "place-building", actor, building: "house", ...lot }),
			code: "private-building-type",
		},
		{
			name: "zoning by a government without urban planning",
			command: () => ({
				type: "zone",
				actor: "g-ar",
				zone: "residential",
				area: { ...lot, width: 2, height: 2 },
			}),
			code: "unauthorized",
		},
		{
			name: "a road by a government without transportation",
			command: () => ({ type: "build-road", actor: "g-ar", from: lot, to: { x: 5, y: 13 } }),
			code: "unauthorized",
		},
		{
			name: "a tax rate above the ceiling",
			command: (actor) => ({ type: "set-tax-rate", actor, tax: "business", rate: 0.9 }),
			code: "invalid-rate",
		},
		{
			name: "a negative tax rate",
			command: (actor) => ({ type: "set-tax-rate", actor, tax: "business", rate: -0.1 }),
			code: "invalid-rate",
		},
		{
			name: "a tax rate that is not a number",
			command: (actor) => ({ type: "set-tax-rate", actor, tax: "business", rate: Number.NaN }),
			code: "invalid-rate",
		},
		{
			name: "an empty zoned area",
			command: (actor) => ({
				type: "zone",
				actor,
				zone: "residential",
				area: { ...lot, width: 0, height: 3 },
			}),
			code: "invalid-area",
		},
		{
			name: "an actor named after an Object.prototype member",
			command: () => ({
				type: "zone",
				actor: "constructor",
				zone: "residential",
				area: { ...lot, width: 1, height: 1 },
			}),
			code: "unknown-actor",
		},
		{
			name: "a building type named after an Object.prototype member",
			command: (actor) => ({ type: "place-building", actor, building: "toString", ...lot }),
			code: "unknown-building-type",
		},
		{
			name: "a zone named after an Object.prototype member",
			command: (actor) => ({
				type: "zone",
				actor,
				zone: "toString" as "residential",
				area: { ...lot, width: 1, height: 1 },
			}),
			code: "invalid-area",
		},
		{
			name: "a tax the government does not levy",
			command: (actor) => ({ type: "set-tax-rate", actor, tax: "vat" as "income", rate: 0.1 }),
			code: "invalid-rate",
		},
		{
			name: "a building on a fractional tile",
			command: (actor) => ({ type: "place-building", actor, building: "park", x: 2.5, y: 13 }),
			code: "out-of-bounds",
		},
		{
			name: "a road from a fractional tile, which would otherwise never reach its end",
			command: (actor) => ({
				type: "build-road",
				actor,
				from: { x: 1.5, y: 13 },
				to: { x: 4, y: 13 },
			}),
			code: "out-of-bounds",
		},
		{
			name: "a zoned area of fractional tiles",
			command: (actor) => ({
				type: "zone",
				actor,
				zone: "mixed",
				area: { ...lot, width: 1.5, height: 1 },
			}),
			code: "invalid-area",
		},
	];

	test.each(cases)("refuses $name with $code and changes nothing", ({ command, code }) => {
		let before = JSON.stringify(sim.snapshot());
		let preview = sim.preview(command(sim.player));
		let executed = sim.execute(command(sim.player));

		expect(isFailure(preview) && preview.error.code).toBe(code);
		expect(isFailure(executed) && executed.error.code).toBe(code);
		expect(JSON.stringify(sim.snapshot())).toBe(before);
	});

	test("refuses what the treasury cannot pay and changes nothing", () => {
		let poor = createSmallWorld({ startingFunds: 1_000 });
		let before = JSON.stringify(poor.snapshot());

		expect(
			rejection(poor, { type: "place-building", actor: poor.player, building: "school", ...lot }),
		).toBe("insufficient-funds");
		expect(
			rejection(poor, { type: "build-road", actor: poor.player, from: lot, to: { x: 10, y: 13 } }),
		).toBe("insufficient-funds");
		expect(JSON.stringify(poor.snapshot())).toBe(before);
	});
});

describe("renovate", () => {
	/** A solar farm built in 2029, a year before tracking panels arrive. */
	function solarBefore2030() {
		let sim = createSmallWorld({
			settings: { ...DEFAULT_SETTINGS, startYear: 2029 },
			startingFunds: 1_000_000,
		});
		sim.execute({ type: "place-building", actor: sim.player, building: "solar", x: 2, y: 12 });
		let solar = sim.world.buildings().find((building) => building.type === "solar")!;
		return { sim, solar };
	}

	test("refuses a building that already has today's technology, or none at all", () => {
		let { sim, solar } = solarBefore2030();
		expect(rejection(sim, { type: "renovate", actor: sim.player, building: solar.id })).toBe(
			"nothing-to-renovate",
		);
		expect(rejection(sim, { type: "renovate", actor: sim.player, building: "b-404" })).toBe(
			"unknown-building",
		);
	});

	test("records the new era's technology and pays its share of the new cost", () => {
		let { sim, solar } = solarBefore2030();
		sim.advanceTo(12 * MONTH);
		let before = sim.world.balance(solar.owner);
		let renovated = sim.execute({ type: "renovate", actor: sim.player, building: solar.id });
		expect(isSuccess(renovated)).toBe(true);
		expect(solar.technology).toContain("tracking-bifacial-pv");
		expect(before - sim.world.balance(solar.owner)).toBe(toCentavos(330_000 * 1.1 * 0.35));
	});

	test("a building with construction days stops working until its renovation completes", () => {
		let settings = { ...DEFAULT_SETTINGS, startYear: 2029 };
		let sim = createSmallWorld({ settings });
		layoutStarterCity(sim);
		sim.advanceTo(6 * MONTH);
		let house = sim.world.buildings().find((building) => building.type === "house")!;
		sim.advanceTo(13 * MONTH);
		expect(rejection(sim, { type: "renovate", actor: sim.player, building: house.id })).toBe(
			"unauthorized",
		);
		let type = sim.world.content.buildings.house!;
		let figures = renovationFigures(type, house.technology ?? [], settings, 13 * MONTH);
		renovateBuilding(sim.world, house, { ...figures!, days: 10 }, 0);
		expect(house.status).toBe("renovating");
		sim.advanceTo(house.completesAt!);
		expect(house.status).toBe("operating");
	});
});
