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
import { encodeYard, lotTiles, unusedLand, yardIndexes, yardRects } from "./lots";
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

		let restored = Simulation.restore({ ...state, version: state.version - 1 } as SavedWorldState);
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
