/**
 * Tests for where a building may stand on the ground: the slope its footprint spans, the heights
 * it accepts, and the sea or water it needs beside it, checked for placed buildings and for
 * developers alike.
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

import { BUILDING_TYPES, TERRAIN } from "./catalog";
import { checkSite } from "./commands";
import { rectTiles } from "./geometry";
import { toCentavos } from "./money";

/** The nation, which holds the ports power the city lacks. */
const NATION = "g-ar";

/** A clear patch of the small world, away from the highway and the map's own water. */
const PATCH: Rect = { x: 2, y: 2, width: 12, height: 8 };

/**
 * Paints every tile of `area` as `terrain` at `level` elevation steps, so a test controls the
 * ground under a footprint whatever the seed generated.
 */
function paint(sim: Simulation, area: Rect, terrain: number, level: number) {
	for (let tile of rectTiles(area)) {
		sim.world.setTile("terrain", tile, terrain);
		sim.world.setTile("elevation", tile, level);
		sim.world.setTile("vegetation", tile, 0);
	}
}

/** The rejection code a preview of `command` gives, or null when it would be accepted. */
function rejection(sim: Simulation, command: Command): RejectionCode | null {
	let result = sim.preview(command);
	return isFailure(result) ? result.error.code : null;
}

/** A small world whose nation has money to build with, since the scenario funds the city. */
function fundedWorld(): Simulation {
	let sim = createSmallWorld();
	sim.world.transfer(sim.world.data.city.external, "a-g-ar", toCentavos(10_000_000), "test-grant");
	return sim;
}

/** A port for the nation with its corner at `x`,`y`. */
function port(x: number, y: number): Command {
	return { type: "place-building", actor: NATION, building: "port", x, y };
}

describe("ports", () => {
	test("the port is a 6×4 government building the nation may place", () => {
		let type = BUILDING_TYPES.port;

		expect(type).toMatchObject({ width: 6, height: 4, label: "PRT", developer: "government" });
		expect(type?.site).toMatchObject({ coastal: true, maxElevation: 6 });
		let sim = fundedWorld();
		paint(sim, PATCH, TERRAIN.grass, 1);
		paint(sim, { x: 8, y: 2, width: 6, height: 8 }, TERRAIN.water, 0);
		expect(rejection(sim, { ...port(2, 3), actor: sim.player } as Command)).toBe("unauthorized");
	});

	test("stands on the shore beside the sea", () => {
		let sim = fundedWorld();
		paint(sim, PATCH, TERRAIN.grass, 2);
		paint(sim, { x: 8, y: 2, width: 6, height: 8 }, TERRAIN.water, 0);

		expect(rejection(sim, port(2, 3))).toBeNull();
		expect(isSuccess(sim.execute(port(2, 3)))).toBe(true);
	});

	test("refuses a site 500 m above the sea", () => {
		let sim = fundedWorld();
		paint(sim, PATCH, TERRAIN.grass, 250);
		paint(sim, { x: 8, y: 2, width: 6, height: 8 }, TERRAIN.water, 0);

		expect(rejection(sim, port(2, 3))).toBe("elevation-out-of-range");
		let high = sim.preview(port(2, 3));
		expect(isFailure(high) && high.error.detail).toEqual({ measured: 500, allowed: 6, unit: "m" });
	});

	test("refuses an inland site, and one that meets only a river", () => {
		let sim = fundedWorld();
		paint(sim, PATCH, TERRAIN.grass, 2);

		expect(rejection(sim, port(2, 3))).toBe("needs-coast");

		paint(sim, { x: 8, y: 2, width: 6, height: 8 }, TERRAIN.water, 1);
		expect(rejection(sim, port(2, 3))).toBe("needs-coast");
	});
});

describe("site requirements", () => {
	test("apartments need level ground, so a 4 m slope is refused", () => {
		let sim = createSmallWorld();
		let footprint = { x: 3, y: 3, width: 3, height: 3 };
		paint(sim, PATCH, TERRAIN.grass, 10);
		paint(sim, { x: 5, y: 3, width: 1, height: 3 }, TERRAIN.grass, 12);
		let site = BUILDING_TYPES.apartments?.site;

		let result = checkSite(sim.world, null, footprint, site);

		expect(isFailure(result) && result.error.code).toBe("uneven-ground");
		expect(isFailure(result) && result.error.detail).toEqual({
			measured: 4,
			allowed: 1,
			unit: "m",
		});
		paint(sim, footprint, TERRAIN.grass, 10);
		expect(isSuccess(checkSite(sim.world, null, footprint, site))).toBe(true);
	});

	test("a house takes one step of slope but not two, and a park takes any", () => {
		let sim = createSmallWorld();
		let footprint = { x: 3, y: 3, width: 2, height: 2 };
		paint(sim, PATCH, TERRAIN.grass, 10);
		paint(sim, { x: 4, y: 3, width: 1, height: 2 }, TERRAIN.grass, 11);
		expect(isSuccess(checkSite(sim.world, null, footprint, BUILDING_TYPES.house?.site))).toBe(true);

		paint(sim, { x: 4, y: 3, width: 1, height: 2 }, TERRAIN.grass, 12);
		let steep = checkSite(sim.world, null, footprint, BUILDING_TYPES.house?.site);
		expect(isFailure(steep) && steep.error.code).toBe("uneven-ground");
		expect(
			rejection(sim, { type: "place-building", actor: sim.player, building: "park", x: 3, y: 3 }),
		).toBeNull();
	});

	test("a water pump stands only beside water, of any kind", () => {
		let sim = createSmallWorld();
		paint(sim, PATCH, TERRAIN.grass, 10);
		let pump: Command = {
			type: "place-building",
			actor: sim.player,
			building: "waterPump",
			x: 3,
			y: 3,
		};

		expect(rejection(sim, pump)).toBe("needs-water");

		paint(sim, { x: 5, y: 3, width: 1, height: 2 }, TERRAIN.water, 9);
		expect(rejection(sim, pump)).toBeNull();
	});

	test("a refused site leaves the world as it was", () => {
		let sim = createSmallWorld();
		paint(sim, PATCH, TERRAIN.grass, 250);
		paint(sim, { x: 8, y: 2, width: 6, height: 8 }, TERRAIN.water, 0);
		let before = JSON.stringify(sim.snapshot());

		expect(isFailure(sim.execute(port(2, 3)))).toBe(true);
		expect(JSON.stringify(sim.snapshot())).toBe(before);
	});
});
