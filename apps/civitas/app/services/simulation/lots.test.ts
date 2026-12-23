/**
 * Tests for building lots: developers pack blocks along their streets and give the zoned land no
 * building could use to the lots beside it, roads and rezoning take tiles back, a replacement may
 * stand anywhere on its lot, and an old save settles its leftover strips on loading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Building, SavedWorldState } from "./types";

import { MONTH } from "./calendar";
import { ROAD, TERRAIN, ZONE } from "./catalog";
import { construction } from "./construction";
import { Simulation } from "./engine";
import { rectTiles } from "./geometry";
import { TileLayer } from "./layer";
import {
	applyClaims,
	blockGreenAt,
	claimYards,
	reportBlockGreen,
	blockGreenTiles,
	coreCap,
	coreReach,
	encodeYard,
	gardenScale,
	lotTiles,
	unusedLand,
	yardIndexes,
	yardRects,
} from "./lots";
import { World } from "./world";

/** A starter city grown for `months`, with its lots as developers left them. */
function grownCity(months: number) {
	let sim = createSmallWorld({}, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(months * MONTH);
	return sim;
}

/** Every unused tile the world's zones hold, all zones together. */
function unusedTiles(world: World): number {
	return [...unusedLand(world).values()].reduce((sum, count) => sum + count, 0);
}

/** The buildings whose lot reaches past their footprint. */
function withYards(world: World): Building[] {
	return world.buildings().filter((building) => building.yard !== undefined);
}

/**
 * A blank world with one residential block of `side` by `side` tiles ringed by streets from
 * (10, 5), and a house along each street every two tiles, the last one placed at `last`.
 */
function deepBlock(side: number) {
	let { world } = createSmallWorld({ width: 48, height: 40 }, { trackChanges: false });
	world.layers.terrain = new TileLayer(48, 40, TERRAIN.grass);
	for (let building of world.buildings()) world.removeBuilding(building.id);
	let x0 = 11;
	let y0 = 6;
	let ring = [];
	for (let i = -1; i <= side; i++) {
		ring.push({ x: x0 + i, y: y0 - 1 }, { x: x0 + i, y: y0 + side });
		ring.push({ x: x0 - 1, y: y0 + i }, { x: x0 + side, y: y0 + i });
	}
	world.setRoads(ring, ROAD.street);
	let block = { x: x0, y: y0, width: side, height: side };
	world.setTiles("zoning", rectTiles(block), ZONE.residential);
	let spots = [];
	for (let x = x0; x + 2 <= x0 + side; x += 2) spots.push({ x, y: y0 }, { x, y: y0 + side - 2 });
	for (let y = y0 + 2; y + 4 <= y0 + side; y += 2)
		spots.push({ x: x0, y }, { x: x0 + side - 2, y });
	let houses = spots.map((spot, index) => {
		let house: Building = {
			id: `b-house-${String(index).padStart(3, "0")}`,
			type: "house",
			...spot,
			width: 2,
			height: 2,
			owner: world.data.city.businesses,
			status: "operating",
			network: null,
			connected: false,
			service: { electricity: 1, water: 1 },
			residents: 0,
			workers: 0,
		};
		world.addBuilding(house);
		return house;
	});
	return { world, block, houses };
}

/**
 * A blank world with a residential lane four tiles wide and 24 deep off one street, and two
 * houses on that street whose residents are `classes`, poorest first.
 */
function laneOfTwo(classes?: number[]) {
	let { world } = createSmallWorld({ width: 48, height: 40 }, { trackChanges: false });
	world.layers.terrain = new TileLayer(48, 40, TERRAIN.grass);
	for (let building of world.buildings()) world.removeBuilding(building.id);
	let lane = { x: 30, y: 6, width: 4, height: 24 };
	world.setRoads(
		Array.from({ length: 6 }, (_, index) => ({ x: 29 + index, y: 5 })),
		ROAD.street,
	);
	world.setTiles("zoning", rectTiles(lane), ZONE.residential);
	let houses = [30, 32].map((x, index) => {
		let house: Building = {
			id: `b-lane-${index}`,
			type: "house",
			x,
			y: 6,
			width: 2,
			height: 2,
			owner: world.data.city.businesses,
			status: "operating",
			network: null,
			connected: false,
			service: { electricity: 1, water: 1 },
			residents: classes?.reduce((sum, count) => sum + count, 0) ?? 0,
			...(classes === undefined ? {} : { classes }),
			workers: 0,
		};
		world.addBuilding(house);
		return house;
	});
	return { world, lane, houses };
}

describe("lots", () => {
	test("a yard packs its tiles into rectangles that cover them exactly once", () => {
		let width = 10;
		let tiles = [0, 1, 2, 10, 11, 12, 20, 33, 34];
		let yard = encodeYard(tiles, width);
		expect(yardRects({ yard })).toEqual([
			{ x: 0, y: 0, width: 3, height: 2 },
			{ x: 0, y: 2, width: 1, height: 1 },
			{ x: 3, y: 3, width: 2, height: 1 },
		]);
		expect(yardIndexes({ yard }, width).sort((a, b) => a - b)).toEqual(tiles);
	});

	test("developers leave no zoned strip between buildings: what none could use joins a lot", () => {
		let { world } = grownCity(12);
		expect(withYards(world).length).toBeGreaterThan(0);
		expect(unusedTiles(world)).toBe(0);
	});

	test("a yard reaches one footprint side past its building and adds at most twice its area", () => {
		let { world } = grownCity(12);
		for (let building of withYards(world)) {
			let reach = Math.max(building.width, building.height);
			let area = building.width * building.height;
			expect(lotTiles(building) - area).toBeLessThanOrEqual(2 * area);
			for (let rect of yardRects(building)) {
				expect(rect.x).toBeGreaterThanOrEqual(building.x - reach);
				expect(rect.y).toBeGreaterThanOrEqual(building.y - reach);
				expect(rect.x + rect.width).toBeLessThanOrEqual(building.x + building.width + reach);
				expect(rect.y + rect.height).toBeLessThanOrEqual(building.y + building.height + reach);
			}
		}
	});

	test("the lots around a deep block reach into its core until they meet, as back gardens", () => {
		let { world, block, houses } = deepBlock(16);
		let last = houses.at(-1);
		if (last === undefined) return expect.fail("no house");
		let first = claimYards(world, ZONE.residential, block, null);
		applyClaims(world, first);

		expect(unusedLand(world, block).get(ZONE.residential) ?? 0).toBe(0);
		for (let house of houses) {
			let reach = coreReach(house);
			expect(lotTiles(house) - 4).toBeLessThanOrEqual(coreCap(house));
			for (let rect of yardRects(house)) {
				expect(rect.x).toBeGreaterThanOrEqual(house.x - reach);
				expect(rect.y).toBeGreaterThanOrEqual(house.y - reach);
				expect(rect.x + rect.width).toBeLessThanOrEqual(house.x + 2 + reach);
				expect(rect.y + rect.height).toBeLessThanOrEqual(house.y + 2 + reach);
			}
		}
	});

	test("a house placed beside a deep core reaches past its own window into the core", () => {
		let { world, houses } = deepBlock(16);
		let last = houses.at(-1);
		if (last === undefined) return expect.fail("no house");
		let window = { x: last.x - 2, y: last.y - 2, width: 6, height: 6 };
		applyClaims(world, claimYards(world, ZONE.residential, window, last));

		let far = (index: number) => {
			let x = index % world.data.config.width;
			let y = Math.floor(index / world.data.config.width);
			return x < window.x || y < window.y || x >= window.x + 6 || y >= window.y + 6;
		};
		let claimed = houses.flatMap((house) => yardIndexes(house, world.data.config.width));
		expect(claimed.some(far)).toBe(true);
	});

	test("a deep lawn beside only two houses stays block green instead of one huge garden", () => {
		let { world, lane, houses } = laneOfTwo();
		applyClaims(world, claimYards(world, ZONE.residential, lane, null));

		for (let house of houses) expect(lotTiles(house) - 4).toBeLessThanOrEqual(8);
		expect(blockGreenAt(world, { x: 31, y: 28 })).toBe(true);
	});

	test("gardens grow up to twice as large where the better-off live", () => {
		let poor = laneOfTwo([10, 0, 0, 0, 0, 0, 0, 0]);
		let rich = laneOfTwo([0, 0, 0, 0, 10, 0, 0, 0]);
		expect(gardenScale(poor.world, poor.houses[0] ?? expect.fail())).toBe(1);
		expect(gardenScale(rich.world, rich.houses[0] ?? expect.fail())).toBe(2);
		for (let { world, lane } of [poor, rich]) {
			applyClaims(world, claimYards(world, ZONE.residential, lane, null));
		}
		let yard = (houses: ReadonlyArray<Building>) =>
			houses.reduce((sum, house) => sum + lotTiles(house) - 4, 0);
		expect(yard(rich.houses)).toBeGreaterThan(yard(poor.houses));
		expect(yard(rich.houses)).toBeLessThanOrEqual(32);
	});

	test("the page hears of the block green once, and again only when it changes", () => {
		let { world } = deepBlock(4);
		let strip = Array.from({ length: 6 }, (_, index) => ({ x: 40, y: 8 + index }));
		world.setRoads(
			Array.from({ length: 8 }, (_, index) => [
				{ x: 39, y: 7 + index },
				{ x: 41, y: 7 + index },
			]).flat(),
			ROAD.street,
		);
		world.setTiles("zoning", strip, ZONE.residential);
		world.changes.enabled = true;
		world.changes.flush();
		let reported = () =>
			world.changes.flush().filter((change) => change.type === "block-green").length;

		reportBlockGreen(world);
		expect(reported()).toBe(1);
		reportBlockGreen(world);
		expect(reported()).toBe(0);

		world.setTiles("zoning", strip.slice(0, 3), ZONE.none);
		reportBlockGreen(world);
		expect(reported()).toBe(1);
		expect(blockGreenTiles(world)).toHaveLength(3);
	});

	test("zoned land no lot can take is block green, and buildable or held land is not", () => {
		let { world, block, houses } = deepBlock(16);
		let strip = Array.from({ length: 6 }, (_, index) => ({ x: 40, y: 8 + index }));
		world.setRoads(
			Array.from({ length: 8 }, (_, index) => [
				{ x: 39, y: 7 + index },
				{ x: 41, y: 7 + index },
			]).flat(),
			ROAD.street,
		);
		world.setTiles("zoning", strip, ZONE.residential);
		applyClaims(world, claimYards(world, ZONE.residential, block, null));

		expect(strip.every((point) => blockGreenAt(world, point))).toBe(true);
		let yard = houses.flatMap((house) => yardRects(house))[0];
		if (yard === undefined) return expect.fail("no yard");
		expect(blockGreenAt(world, yard)).toBe(false);
		expect(blockGreenAt(world, { x: block.x + 2, y: block.y })).toBe(false);
	});

	test("a road, water or a new zone on a yard takes the tile out of the lot", () => {
		let { world } = grownCity(12);
		let [first, second, third] = withYards(world)
			.flatMap((building) => yardRects(building))
			.map((rect) => ({ x: rect.x, y: rect.y }));
		if (first === undefined || second === undefined || third === undefined)
			return expect.fail("too few yards");
		world.setTile("transport", first, ROAD.street);
		world.setTile("terrain", second, TERRAIN.water);
		world.setTile("zoning", third, ZONE.none);
		for (let tile of [first, second, third]) {
			expect(world.yardAt(tile)).toBeUndefined();
			for (let building of world.buildings()) {
				let taken = yardRects(building).some((rect) =>
					[...rectTiles(rect)].some((each) => each.x === tile.x && each.y === tile.y),
				);
				expect(taken).toBe(false);
			}
		}
	});

	test("a replacement may stand anywhere on its lot, and keeps the rest of the lot as its yard", () => {
		let { world } = grownCity(2);
		let width = world.data.config.width;
		let found = world
			.buildings()
			.filter((building) => building.type === "house" && building.status === "operating")
			.flatMap((house) =>
				[0, 1].flatMap((dy) =>
					[0, 1].map((dx) => ({
						house,
						spot: { x: house.x - dx, y: house.y - dy, width: 3, height: 3 },
					})),
				),
			)
			.find(({ spot }) =>
				[...rectTiles(spot)].every(
					(tile) =>
						world.layers.zoning.get(tile) === ZONE.residential &&
						world.layers.transport.get(tile) === ROAD.none,
				),
			);
		if (found === undefined) return expect.fail("no house with zoned land around it");
		let { house, spot } = found;
		for (let tile of rectTiles(spot)) {
			for (let other of [world.buildingAt(tile), world.yardAt(tile)]) {
				if (other !== undefined && other !== house) world.removeBuilding(other.id);
			}
		}
		let yard = [...rectTiles(spot)]
			.filter((tile) => world.buildingAt(tile) !== house)
			.map((tile) => tile.y * width + tile.x);
		yard.push(...yardIndexes(house, width));
		world.setYard(house, yard);
		world.transfer(world.data.city.external, house.owner, 1e12, "test");

		let outside = { x: house.x + 5, y: house.y + 5, width: 3, height: 3 };
		let refused = construction.resolve(world, {
			kind: "redevelop",
			building: house.id,
			type: "apartments",
			footprint: outside,
		});
		expect(isSuccess(refused)).toBe(false);

		let answer = construction.resolve(world, {
			kind: "redevelop",
			building: house.id,
			type: "apartments",
			footprint: spot,
		});
		if (!isSuccess(answer) || answer.data === null) return expect.fail("redevelopment refused");
		expect(answer.data).toMatchObject(spot);
		expect(lotTiles(answer.data)).toBe(new Set(yard).size + house.width * house.height);
	});

	test("an old save keeps its buildings where they stand and gives only unusable land to its lots", () => {
		let sim = grownCity(12);
		let state = sim.snapshot();
		for (let building of Object.values(state.buildings)) delete building.yard;
		let bare = World.fromJSON(state);
		let unused = unusedTiles(bare);
		expect(unused).toBeGreaterThan(0);

		let restored = Simulation.restore({ ...state, version: 69 } as SavedWorldState);
		let world = restored.world;
		let yards = withYards(world).reduce(
			(sum, building) => sum + lotTiles(building) - building.width * building.height,
			0,
		);
		expect(yards).toBeGreaterThan(0);
		expect(unused - unusedTiles(world)).toBe(yards);
		for (let building of world.buildings()) {
			expect(building).toMatchObject({
				x: state.buildings[building.id]?.x,
				y: state.buildings[building.id]?.y,
			});
		}
	});
});
