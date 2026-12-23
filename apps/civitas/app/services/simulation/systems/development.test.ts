/**
 * Tests for private development against infrastructure capacity: developers build only where
 * the networks have room for the new load, so a city with no power stays empty, imports let it
 * start, and a generator beside the road lets it grow once the imports are spent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { coreContent } from "~/app/services/content/core";
import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { GameSettings } from "../settings";

import { DAY, MONTH } from "../calendar";
import { BUILDING_TYPES, TERRAIN } from "../catalog";
import { checkSite } from "../commands";
import { creditOf } from "../developer-credit";
import { elevationAt } from "../elevation";
import { rectsOverlap, rectTiles } from "../geometry";
import { households } from "../indicators";
import { landAccount, parcelsOf } from "../land";
import { toCentavos } from "../money";
import { DEFAULT_SETTINGS } from "../settings";

import { occupied, paidLevel, VALUATION_FULL, VALUATION_START } from "./development";

/** Private buildings started so far, at any stage. */
function privateBuildings(sim: ReturnType<typeof createSmallWorld>) {
	return sim.world
		.buildings()
		.filter((building) => BUILDING_TYPES[building.type]?.developer === "zone");
}

describe("development", () => {
	test("developers lease each site from the nation and pay its premium monthly", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);
		let nation = landAccount(sim.world.data);
		let start = sim.world.balance(nation);

		sim.advanceTo(3 * MONTH);

		let built = privateBuildings(sim);
		let parcels = Object.values(parcelsOf(sim.world.data));
		expect(built.length).toBeGreaterThan(0);
		for (let building of built) {
			let parcel = parcels.find((each) => rectsOverlap(each, building));
			expect(parcel).toMatchObject({ x: building.x, y: building.y });
			expect(parcel?.lease?.holder).toBe(sim.world.data.city.businesses);
			expect(parcel?.lease?.instalment).toBeGreaterThan(0);
		}
		expect(sim.world.balance(nation)).toBeGreaterThan(start);
	});

	test("the survey settles a footprint as occupied exactly when the site check refuses it so or a yard holds it", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let { world } = sim;
		let road = [...world.layers.transport.nonFill()][0]?.point ?? expect.fail("no road");
		world.layers.terrain.set(road, TERRAIN.water);
		sim.advanceTo(3 * MONTH);
		let { width, height } = world.data.config;
		let settled = 0;
		for (let y = 0; y + 2 <= height; y++) {
			for (let x = 0; x + 2 <= width; x++) {
				let rect = { x, y, width: 2, height: 2 };
				let site = checkSite(world, null, rect);
				let yard = [...rectTiles(rect)].some((tile) => world.yardAt(tile) !== undefined);
				let water = [...rectTiles(rect)].some(
					(tile) => world.layers.terrain.get(tile) === TERRAIN.water,
				);
				let refused = (isFailure(site) && site.error.code === "occupied") || (yard && !water);
				expect(occupied(world, rect), `${x},${y}`).toBe(refused);
				if (refused) settled += 1;
			}
		}
		expect(settled).toBeGreaterThan(0);
	});

	test("nothing develops without electricity, however much demand there is", () => {
		let sim = createSmallWorld({ connections: { electricityImport: 0 } }, { trackChanges: false });
		layoutStarterCity(sim);

		sim.advanceTo(6 * MONTH);

		expect(sim.world.data.stats.demand.residential).toBeGreaterThan(0);
		expect(privateBuildings(sim)).toEqual([]);
	});

	test("nothing develops without water", () => {
		let sim = createSmallWorld({ connections: { waterImport: 0 } }, { trackChanges: false });
		layoutStarterCity(sim);

		sim.advanceTo(6 * MONTH);

		expect(privateBuildings(sim)).toEqual([]);
	});

	test("developers never build on a lot steeper than the type allows", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let layout = layoutStarterCity(sim);
		let residential = layout.blocks.find((block) => block.zone === "residential")?.area;
		if (residential === undefined) throw new Error("The starter layout has a residential block");
		for (let tile of rectTiles(residential)) {
			sim.world.setTile("elevation", tile, (tile.x + tile.y) % 2 === 0 ? 10 : 12);
		}

		sim.advanceTo(6 * MONTH);

		let built = privateBuildings(sim);
		expect(built.length).toBeGreaterThan(0);
		for (let building of built) {
			let heights = [...rectTiles(building)].map((tile) => elevationAt(sim.world, tile));
			let slope = Math.max(...heights) - Math.min(...heights);
			expect(slope).toBeLessThanOrEqual(BUILDING_TYPES[building.type]?.site?.maxSlope ?? Infinity);
			expect(rectsOverlap(building, residential)).toBe(false);
		}
	});

	test("under a growing pace developers build on credit once they hold 30% of a building", () => {
		let cheapest = Math.min(
			...Object.values(BUILDING_TYPES)
				.filter((type) => type.developer === "zone")
				.map((type) => type.constructionCost),
		);
		let startWith = (growthPace: GameSettings["growthPace"]) => {
			let sim = createSmallWorld(
				{ settings: { ...DEFAULT_SETTINGS, growthPace } },
				{ trackChanges: false },
			);
			layoutStarterCity(sim);
			let { businesses, external } = sim.world.data.city;
			sim.world.transfer(businesses, external, sim.world.balance(businesses), "test-drain");
			sim.world.transfer(external, businesses, toCentavos(cheapest * 0.4), "test-funds");
			sim.advanceTo(10 * DAY);
			return { built: privateBuildings(sim).length, owed: creditOf(sim.world).outstanding };
		};

		expect(startWith("fixed")).toEqual({ built: 0, owed: 0 });
		let normal = startWith("normal");
		expect(normal.built).toBeGreaterThan(0);
		expect(normal.owed).toBeGreaterThan(0);
	});

	test("buildings appear once the networks have capacity", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(sim);

		sim.advanceTo(2 * MONTH);

		let built = privateBuildings(sim);
		expect(built.length).toBeGreaterThan(0);
		for (let building of built) expect(building.connected).toBe(true);
		expect(sim.world.data.stats.population).toBeGreaterThan(0);
	});

	test("development never commits more load than the networks supply", () => {
		let sim = createSmallWorld({ connections: { electricityImport: 60 } }, { trackChanges: false });
		layoutStarterCity(sim);

		for (let month = 1; month <= 12; month++) {
			sim.advanceTo(month * MONTH);
			let load = privateBuildings(sim).reduce(
				(sum, building) =>
					sum + (BUILDING_TYPES[building.type]?.capabilities.electricityDemand ?? 0),
				0,
			);
			expect(load).toBeLessThanOrEqual(60);
			expect(sim.world.data.stats.electricity.satisfaction).toBe(1);
		}
	});

	test("a generator beside the road raises growth once imports are saturated", () => {
		let saturated = () => {
			let sim = createSmallWorld(
				{ connections: { electricityImport: 20 } },
				{ trackChanges: false },
			);
			let layout = layoutStarterCity(sim);
			sim.advanceTo(3 * MONTH);
			return { sim, layout };
		};
		let without = saturated();
		let withPlant = saturated();
		let stalled = privateBuildings(without.sim).length;
		expect(without.sim.world.data.stats.electricity.imported).toBeGreaterThan(15);

		withPlant.sim.execute({
			type: "place-building",
			actor: withPlant.sim.player,
			building: "generator",
			...withPlant.layout.plantSite,
		});
		without.sim.advanceTo(9 * MONTH);
		withPlant.sim.advanceTo(9 * MONTH);

		expect(privateBuildings(without.sim)).toHaveLength(stalled);
		expect(privateBuildings(withPlant.sim).length).toBeGreaterThan(stalled);
		expect(withPlant.sim.world.data.stats.electricity.demand).toBeGreaterThan(20);
		expect(withPlant.sim.world.data.stats.electricity.satisfaction).toBe(1);
	});

	test("mixed use develops on housing demand alone, every dwelling let while its shops stand empty", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let layout = layoutStarterCity(sim);
		for (let block of layout.blocks.filter((block) => block.zone !== "mixed")) {
			sim.execute({ type: "zone", actor: sim.player, zone: "none", area: block.area });
		}

		sim.advanceTo(6 * MONTH);

		let mixed = privateBuildings(sim).filter((building) => building.type === "mixedUse");
		expect(mixed.length).toBeGreaterThan(0);
		let dwellings = BUILDING_TYPES.mixedUse?.capabilities.dwellings ?? 0;
		let full = mixed.filter((building) => households(building, coreContent()) === dwellings);
		expect(full.length).toBeGreaterThan(0);
		let shopWorkers = mixed.reduce((sum, building) => sum + building.workers, 0);
		let jobs = mixed.length * (BUILDING_TYPES.mixedUse?.capabilities.jobs ?? 0);
		expect(shopWorkers).toBeLessThan(jobs);
	});
});

describe("land valued on the rent paid", () => {
	/** A small world of `population` whose households last paid `paid` of list rent. */
	function valued(population: number, paid: number, settings: Partial<GameSettings> = {}) {
		let sim = createSmallWorld({
			settings: { ...DEFAULT_SETTINGS, wageLevel: "city", ...settings },
		});
		sim.world.data.stats.population = population;
		sim.world.data.stats.paidRentShare = paid;
		return paidLevel(sim.world);
	}

	test("leaves a small town's land at list rent, and moves to the rent paid as it grows", () => {
		let middle = (VALUATION_START + VALUATION_FULL) / 2;
		expect(valued(VALUATION_START, 0.6)).toBe(1);
		expect(valued(middle, 0.6)).toBeCloseTo(0.8);
		expect(valued(VALUATION_FULL, 0.6)).toBeCloseTo(0.6);
		expect(valued(4 * VALUATION_FULL, 0.6)).toBeCloseTo(0.6);
	});

	test("follows a town's wage level, and keeps list rent in a game valuing land on it", () => {
		expect(valued(VALUATION_FULL, 0.6, { wageLevel: "town" })).toBeCloseTo(0.6 * 0.65);
		expect(valued(VALUATION_FULL, 0.6, { landValuation: "list-rent" })).toBe(1);
	});
});
