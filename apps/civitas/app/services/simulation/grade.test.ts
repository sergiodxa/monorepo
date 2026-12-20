/**
 * Tests for grading: cutting and filling ground to a height in metres, priced by the earth
 * moved, reclaiming water as land, and refusing anything a building or road stands on.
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

import { BUILDING_TYPES, ROAD, TERRAIN, VEGETATION } from "./catalog";
import { checkSite } from "./commands";
import { elevationAt } from "./elevation";
import { rectTiles } from "./geometry";
import { toCentavos } from "./money";

/** A 2 by 2 patch away from the highway and the generated water. */
const AREA: Rect = { x: 3, y: 3, width: 2, height: 2 };

/** Paints every tile of `area` as `terrain` at `level` elevation steps. */
function paint(sim: Simulation, area: Rect, terrain: number, level: number) {
	for (let tile of rectTiles(area)) {
		sim.world.setTile("terrain", tile, terrain);
		sim.world.setTile("elevation", tile, level);
		sim.world.setTile("vegetation", tile, VEGETATION.none);
	}
}

/** A grade command for the player. */
function grade(sim: Simulation, elevation: number, area: Rect = AREA): Command {
	return { type: "grade", actor: sim.player, area, elevation };
}

/** The rejection code `command` gets, or null when it is accepted. */
function rejection(sim: Simulation, command: Command): RejectionCode | null {
	let result = sim.execute(command);
	return isFailure(result) ? result.error.code : null;
}

/** m³ of earth moved per tile for each metre of height, at the world's tile size. */
function tileArea(sim: Simulation): number {
	return sim.world.data.config.tileSizeMeters ** 2;
}

describe("grade", () => {
	test("cutting charges the earth removed and lowers every tile to the height", () => {
		let sim = createSmallWorld();
		paint(sim, AREA, TERRAIN.grass, 10);
		let treasury = sim.world.balance("a-g-ar-caba");
		let expected = toCentavos(4 * 6 * tileArea(sim) * sim.world.data.config.prices.earthworks);

		let result = sim.execute(grade(sim, 14));

		expect(isSuccess(result) && result.data.cost).toBe(expected);
		expect(sim.world.balance("a-g-ar-caba")).toBe(treasury - expected);
		for (let tile of rectTiles(AREA)) expect(elevationAt(sim.world, tile)).toBe(14);
	});

	test("filling charges the earth added, tile by tile", () => {
		let sim = createSmallWorld();
		paint(sim, AREA, TERRAIN.grass, 5);
		paint(sim, { x: 3, y: 3, width: 1, height: 1 }, TERRAIN.grass, 8);
		let price = toCentavos(tileArea(sim) * sim.world.data.config.prices.earthworks);

		let result = sim.preview(grade(sim, 16));

		expect(isSuccess(result) && result.data.cost).toBe((3 * 6 + 0) * price);
		expect(isSuccess(result) && result.data.tiles).toHaveLength(3);
	});

	test("heights round to the nearest elevation step", () => {
		let sim = createSmallWorld();
		paint(sim, AREA, TERRAIN.grass, 5);

		sim.execute(grade(sim, 14.9));

		expect(elevationAt(sim.world, AREA)).toBe(14);
	});

	test("reclaiming water turns it into land above the surface, priced by the fill", () => {
		let sim = createSmallWorld();
		paint(sim, AREA, TERRAIN.water, 0);
		let { reclamation } = sim.world.data.config.prices;
		let depth = sim.world.data.config.reclaimedWaterDepth;
		let expected = toCentavos(4 * (depth + 4) * tileArea(sim) * reclamation);

		let result = sim.execute(grade(sim, 4));

		expect(isSuccess(result) && result.data.cost).toBe(expected);
		for (let tile of rectTiles(AREA)) {
			expect(sim.world.layers.terrain.get(tile)).toBe(TERRAIN.grass);
			expect(elevationAt(sim.world, tile)).toBe(4);
		}
	});

	test("deeper water costs more to reclaim, at the world's own bed depth", () => {
		let shallow = createSmallWorld({ reclaimedWaterDepth: 2 });
		let deep = createSmallWorld({ reclaimedWaterDepth: 10 });
		paint(shallow, AREA, TERRAIN.water, 0);
		paint(deep, AREA, TERRAIN.water, 0);
		let price = toCentavos(tileArea(deep) * deep.world.data.config.prices.reclamation);

		let low = shallow.preview(grade(shallow, 2));
		let high = deep.preview(grade(deep, 2));

		expect(isSuccess(low) && low.data.cost).toBe(4 * 4 * price);
		expect(isSuccess(high) && high.data.cost).toBe(4 * 12 * price);
	});

	test("water stays water unless the fill rises above its surface", () => {
		let sim = createSmallWorld();
		paint(sim, AREA, TERRAIN.water, 3);

		let under = sim.preview(grade(sim, 6));
		expect(isFailure(under) && under.error.detail).toEqual({
			measured: 6,
			allowed: 8,
			unit: "m",
			at: { x: 3, y: 3 },
		});
		expect(rejection(sim, grade(sim, 6))).toBe("elevation-out-of-range");
		expect(rejection(sim, grade(sim, 8))).toBeNull();
	});

	test("refuses heights below sea level or above what the map holds", () => {
		let sim = createSmallWorld();
		paint(sim, AREA, TERRAIN.grass, 5);

		expect(rejection(sim, grade(sim, -2))).toBe("elevation-out-of-range");
		expect(rejection(sim, grade(sim, 600))).toBe("elevation-out-of-range");
		let high = sim.preview(grade(sim, 600));
		expect(isFailure(high) && high.error.detail).toEqual({
			measured: 600,
			allowed: 510,
			unit: "m",
		});
		expect(rejection(sim, grade(sim, Number.NaN))).toBe("elevation-out-of-range");
	});

	test("refuses ground under a building or a road and changes nothing", () => {
		let sim = createSmallWorld();
		paint(sim, { x: 2, y: 2, width: 6, height: 6 }, TERRAIN.grass, 5);
		sim.execute({ type: "place-building", actor: sim.player, building: "park", x: 4, y: 4 });
		let before = JSON.stringify(sim.snapshot());

		expect(rejection(sim, grade(sim, 20))).toBe("occupied");
		expect(JSON.stringify(sim.snapshot())).toBe(before);

		sim.world.setTile("transport", { x: 3, y: 3 }, ROAD.street);
		expect(rejection(sim, grade(sim, 20, { x: 2, y: 2, width: 2, height: 2 }))).toBe("occupied");
	});

	test("needs the urban-planning or infrastructure power", () => {
		let sim = createSmallWorld();
		paint(sim, AREA, TERRAIN.grass, 5);

		expect(rejection(sim, { ...grade(sim, 12), actor: "g-ar-amba-rail" } as Command)).toBe(
			"unauthorized",
		);
	});

	test("a preview prices the work and changes nothing", () => {
		let sim = createSmallWorld();
		paint(sim, AREA, TERRAIN.grass, 5);
		let before = JSON.stringify(sim.snapshot());

		let result = sim.preview(grade(sim, 20));

		expect(isSuccess(result) && result.data.cost).toBeGreaterThan(0);
		expect(JSON.stringify(sim.snapshot())).toBe(before);
	});

	test("grading levels a slope apartments refused", () => {
		let sim = createSmallWorld();
		let footprint = { x: 3, y: 3, width: 3, height: 3 };
		paint(sim, footprint, TERRAIN.grass, 10);
		paint(sim, { x: 5, y: 3, width: 1, height: 3 }, TERRAIN.grass, 12);
		let site = BUILDING_TYPES.apartments?.site;
		let steep = checkSite(sim.world, null, footprint, site);
		expect(isFailure(steep) && steep.error.code).toBe("uneven-ground");

		expect(rejection(sim, grade(sim, 20, footprint))).toBeNull();

		expect(isSuccess(checkSite(sim.world, null, footprint, site))).toBe(true);
	});
});
