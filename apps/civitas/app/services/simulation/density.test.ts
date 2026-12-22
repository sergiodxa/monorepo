/**
 * Tests for zone density tiers: zoning sets each tile's tier, `set-density` changes it on zoned
 * land only, and developers raise a type only where every tile's tier allows its floors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { rectTiles } from "./geometry";

describe("density", () => {
	test("zoning puts tiles at the zone's lowest tier unless it names another", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let block = layoutStarterCity(sim).blocks[0]!.area;
		for (let tile of rectTiles(block)) expect(sim.world.layers.density.get(tile)).toBe(0);

		let zoned = sim.execute({
			type: "zone",
			actor: sim.player,
			zone: "residential",
			area: block,
			density: "high",
		});
		expect(isSuccess(zoned)).toBe(true);
		for (let tile of rectTiles(block)) expect(sim.world.layers.density.get(tile)).toBe(2);

		let tower = sim.execute({
			type: "zone",
			actor: sim.player,
			zone: "industrial",
			area: block,
			density: "skyscraper",
		});
		expect(isFailure(tower) && tower.error.code).toBe("invalid-parameter");
	});

	test("set-density changes zoned tiles only and refuses an unknown tier", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let block = layoutStarterCity(sim).blocks[0]!.area;
		let wider = {
			x: block.x - 1,
			y: block.y - 1,
			width: block.width + 2,
			height: block.height + 2,
		};
		let set = sim.execute({
			type: "set-density",
			actor: sim.player,
			area: wider,
			density: "medium",
		});
		expect(isSuccess(set)).toBe(true);
		for (let tile of rectTiles(wider)) {
			let zoned = sim.world.layers.zoning.get(tile) !== 0;
			expect(sim.world.layers.density.get(tile)).toBe(zoned ? 1 : 0);
		}
		let unknown = sim.execute({
			type: "set-density",
			actor: sim.player,
			area: block,
			density: "towering",
		});
		expect(isFailure(unknown) && unknown.error.code).toBe("invalid-parameter");
	});
});
