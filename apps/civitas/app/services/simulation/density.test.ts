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

import type { DevelopmentReport } from "./diagnostics";

import { MONTH } from "./calendar";
import { BUILDING_TYPES, TERRAIN } from "./catalog";
import { checkSite } from "./commands";
import { rectTiles } from "./geometry";
import { housingCapacity } from "./indicators";
import { DEFAULT_SETTINGS } from "./settings";
import { carryingLimit, SOIL } from "./soil";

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

	test("piles carry four times the weakest soil's bearing capacity, and heavier towers are refused", () => {
		expect(carryingLimit([SOIL.loess, SOIL.hydromorphic])).toBe(160);
		let sim = createSmallWorld({}, { trackChanges: false });
		let site = { x: 2, y: 2, width: 4, height: 4 };
		let level = sim.world.layers.elevation.get(site);
		for (let tile of rectTiles(site)) {
			sim.world.setTile("soil", tile, SOIL.hydromorphic);
			sim.world.setTile("elevation", tile, level);
			sim.world.setTile("terrain", tile, TERRAIN.grass);
		}

		let tower = checkSite(sim.world, null, site, BUILDING_TYPES.highrise?.site);
		let midrise = checkSite(sim.world, null, site, BUILDING_TYPES.midrise?.site);

		expect(isFailure(tower) && tower.error.code).toBe("soft-ground");
		expect(isSuccess(midrise)).toBe(true);
	});

	test("developers build up only where the tier allows it, and say what keeps them low", () => {
		let low = createSmallWorld({}, { trackChanges: false });
		layoutStarterCity(low);
		low.advanceTo(3 * MONTH);
		let lowTypes = new Set(low.world.buildings().map((building) => building.type));
		expect(lowTypes.has("midrise")).toBe(false);
		expect(lowTypes.has("officeBuilding")).toBe(false);

		let sim = createSmallWorld({}, { trackChanges: false });
		let layout = layoutStarterCity(sim);
		for (let block of layout.blocks) {
			let set = sim.execute({
				type: "set-density",
				actor: sim.player,
				area: block.area,
				density: "medium",
			});
			expect(isSuccess(set)).toBe(true);
		}
		let reasons = new Set<string>();
		for (let month = 1; month <= 6; month++) {
			sim.advanceTo(month * MONTH);
			let reports = (sim.diagnostics().development ?? []) as DevelopmentReport[];
			for (let report of reports) if (report.taller) reasons.add(report.taller.block);
		}
		let floors = sim.world
			.buildings()
			.map((building) => BUILDING_TYPES[building.type]?.floors ?? 0);
		expect(Math.max(...floors)).toBeGreaterThan(3);
		expect(Math.max(...floors)).toBeLessThanOrEqual(8);
		expect(reasons.size).toBeGreaterThan(0);
	});

	test("raising density rebuilds full land taller on the same lots, and lowering it demolishes nothing", () => {
		let sim = createSmallWorld(
			{ settings: { ...DEFAULT_SETTINGS, wageLevel: "city", sewerRequirement: "nowhere" } },
			{ trackChanges: false },
		);
		let layout = layoutStarterCity(sim);
		sim.advanceTo(12 * MONTH);
		let apartments = sim.world.buildings().find((building) => building.type === "apartments");
		expect(apartments).toBeDefined();
		let lot = { x: apartments!.x, y: apartments!.y };
		let capacity = housingCapacity(sim.world);

		for (let block of layout.blocks) {
			sim.execute({ type: "set-density", actor: sim.player, area: block.area, density: "medium" });
		}
		sim.advanceTo(24 * MONTH);

		let rebuilt = sim.world
			.buildings()
			.find((building) => building.x === lot.x && building.y === lot.y);
		expect(rebuilt?.type).toBe("midrise");
		expect(housingCapacity(sim.world)).toBeGreaterThan(capacity);

		let standing = sim.world.buildings().map((building) => building.id);
		for (let block of layout.blocks) {
			sim.execute({ type: "set-density", actor: sim.player, area: block.area, density: "low" });
		}
		sim.advanceTo(30 * MONTH);
		let ids = new Set(sim.world.buildings().map((building) => building.id));
		for (let id of standing) expect(ids.has(id)).toBe(true);
	});
});
