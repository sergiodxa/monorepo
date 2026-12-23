/**
 * Specifies shaping ground: levelling an area to a height, raising, lowering and flattening it,
 * the slope graded round it, the land in the way left as it stands, the floors the water table
 * and the river set, and the price of earth moved within a job against earth brought or hauled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Command } from "./commands";
import type { Simulation } from "./engine";
import type { Point, Rect } from "./geometry";
import type { ShapeMode } from "./ground-shaping";

import { ROAD, TERRAIN, VEGETATION } from "./catalog";
import { rectTiles } from "./geometry";
import { HAULAGE_FACTOR, WALL_PRICE_PER_M2 } from "./ground-shaping";
import { toCentavos } from "./money";

/** The patch every test shapes, inside the painted ground. */
const AREA: Rect = { x: 8, y: 8, width: 4, height: 4 };

/** A town-sized patch of flat grass at `level` steps, with no road, aquifer or water on it. */
function flatGround(level: number): Simulation {
	let sim = createSmallWorld();
	sim.world.data.aquifers = [];
	let treasury = sim.world.data.accounts["a-g-ar-caba"];
	if (treasury !== undefined) treasury.balance = toCentavos(100_000_000);
	for (let tile of rectTiles({ x: 0, y: 0, width: 24, height: 22 })) {
		sim.world.setTile("terrain", tile, TERRAIN.grass);
		sim.world.setTile("elevation", tile, level);
		sim.world.setTile("vegetation", tile, VEGETATION.none);
		sim.world.setTile("transport", tile, ROAD.none);
	}
	return sim;
}

/** A shaping command for the player. */
function shape(sim: Simulation, mode: ShapeMode, elevation?: number, area = AREA): Command {
	return { type: "shape-ground", actor: sim.player, area, mode, elevation };
}

/** The tile's height in steps. */
function level(sim: Simulation, tile: Point): number {
	return sim.world.layers.elevation.get(tile);
}

/** m³ of earth a tile holds for each step of height. */
function stepVolume(sim: Simulation): number {
	let { tileSizeMeters, elevationStep } = sim.world.data.config;
	return tileSizeMeters ** 2 * elevationStep;
}

describe("shaping ground", () => {
	test("levelling takes the area to the height and slopes the ground round it a step a tile", () => {
		let sim = flatGround(3);
		let preview = sim.preview(shape(sim, "level", 10));
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));

		let { earthworks } = sim.world.data.config.prices;
		let fill = (16 * 2 + 16 * 1) * stepVolume(sim);
		expect(preview.data.shape?.fill).toBe(fill);
		expect(preview.data.shape?.cut).toBe(0);
		expect(preview.data.cost).toBe(toCentavos(fill * earthworks * HAULAGE_FACTOR));
		expect(preview.data.shape?.slope).toHaveLength(16);
		expect(preview.data.shape?.raised).toHaveLength(32);
		expect(preview.data.shape?.lowered).toEqual([]);

		expect(isSuccess(sim.execute(shape(sim, "level", 10)))).toBe(true);
		for (let tile of rectTiles(AREA)) expect(level(sim, tile)).toBe(5);
		expect(level(sim, { x: 7, y: 9 })).toBe(4);
		expect(level(sim, { x: 12, y: 10 })).toBe(4);
		expect(level(sim, { x: 6, y: 9 })).toBe(3);
		expect(level(sim, { x: 7, y: 7 })).toBe(3);
	});

	test("an area the city cannot afford is refused with what the work would have done", () => {
		let sim = flatGround(3);
		let treasury = sim.world.data.accounts["a-g-ar-caba"];
		if (treasury !== undefined) treasury.balance = 0;
		let refused = sim.preview(shape(sim, "level", 10));
		if (!isFailure(refused)) throw new Error("levelling with no money was accepted");
		expect(refused.error.code).toBe("insufficient-funds");
		expect(refused.error.shape?.slope).toHaveLength(16);
		expect(refused.error.shape?.raised).toHaveLength(32);
		expect(refused.error.shape?.fill).toBe((16 * 2 + 16 * 1) * stepVolume(sim));
	});

	test("raising and lowering move every tile a step, keeping the ground's shape", () => {
		let sim = flatGround(4);
		sim.world.setTile("elevation", { x: 9, y: 9 }, 5);
		expect(isSuccess(sim.execute(shape(sim, "raise")))).toBe(true);
		expect(level(sim, { x: 9, y: 9 })).toBe(6);
		expect(level(sim, { x: 10, y: 10 })).toBe(5);

		expect(isSuccess(sim.execute(shape(sim, "lower")))).toBe(true);
		expect(isSuccess(sim.execute(shape(sim, "lower")))).toBe(true);
		expect(level(sim, { x: 9, y: 9 })).toBe(4);
		expect(level(sim, { x: 10, y: 10 })).toBe(3);
	});

	test("flattening cuts the high half into the low half and pays only for earth moved", () => {
		let sim = flatGround(4);
		for (let tile of rectTiles({ x: 8, y: 8, width: 2, height: 4 })) {
			sim.world.setTile("elevation", tile, 5);
		}
		for (let tile of rectTiles({ x: 10, y: 8, width: 2, height: 4 })) {
			sim.world.setTile("elevation", tile, 3);
		}
		let result = sim.preview(shape(sim, "flatten"));
		if (isFailure(result)) throw new Error(JSON.stringify(result.error));

		let moved = 8 * stepVolume(sim);
		expect(result.data.shape?.cut).toBe(moved);
		expect(result.data.shape?.fill).toBe(moved);
		expect(result.data.cost).toBe(toCentavos(moved * sim.world.data.config.prices.earthworks));
		expect(result.data.shape?.slope).toEqual([]);
		expect(result.data.shape?.raised).toHaveLength(8);
		expect(result.data.shape?.lowered).toHaveLength(8);
		expect(result.data.shape?.lowered).toContainEqual({ x: 8, y: 8 });
		expect(result.data.shape?.raised).toContainEqual({ x: 10, y: 8 });
	});

	test("a road in the area keeps its height, the ground ramps to it, and the rest is levelled", () => {
		let sim = flatGround(3);
		let road = { x: 8, y: 8 };
		sim.world.setTile("transport", road, ROAD.street);
		let result = sim.execute(shape(sim, "level", 12));
		if (isFailure(result)) throw new Error(JSON.stringify(result.error));

		expect(level(sim, road)).toBe(3);
		expect(level(sim, { x: 9, y: 8 })).toBe(4);
		expect(level(sim, { x: 10, y: 8 })).toBe(5);
		expect(level(sim, { x: 11, y: 11 })).toBe(6);
		let preview = sim.preview(shape(sim, "raise"));
		expect(isSuccess(preview) && preview.data.shape?.blocked).toContainEqual({
			...road,
			reason: "road",
		});
	});

	test("refuses an area where nothing could move, and one already of that shape", () => {
		let sim = flatGround(3);
		for (let tile of rectTiles(AREA)) sim.world.setTile("transport", tile, ROAD.street);
		let refused = sim.preview(shape(sim, "level", 12));
		expect(isFailure(refused) && refused.error.code).toBe("occupied");

		let flat = flatGround(3);
		let same = flat.preview(shape(flat, "level", 6));
		expect(isFailure(same) && same.error.code).toBe("nothing-to-shape");
	});

	test("digging beside water stops a step above it, so the river stays in its bed", () => {
		let sim = flatGround(4);
		for (let tile of rectTiles({ x: 12, y: 8, width: 2, height: 4 })) {
			sim.world.setTile("terrain", tile, TERRAIN.water);
			sim.world.setTile("elevation", tile, 2);
		}
		let result = sim.execute(shape(sim, "level", 0));
		if (isFailure(result)) throw new Error(JSON.stringify(result.error));

		expect(level(sim, { x: 11, y: 9 })).toBe(3);
		expect(level(sim, { x: 8, y: 9 })).toBe(0);
		let water = sim.world.layers.terrain.get({ x: 12, y: 9 });
		expect(water).toBe(TERRAIN.water);
	});

	test("digging stops at the water table, and the area's tiles held there say so", () => {
		let sim = flatGround(6);
		sim.world.data.aquifers = [
			{
				id: "test",
				name: "Test",
				kind: "unconfined",
				extent: [{ x: 0, y: 0, width: 24, height: 22 }],
				base: 4,
				top: 12,
				specificYield: 0.2,
				storage: 0,
				nitrate: 0,
				boundaryInflow: 0,
				drainsTo: { level: 0, conductance: 0 },
			},
		];
		let preview = sim.preview(shape(sim, "level", 0));
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));
		let held = preview.data.shape?.blocked.filter((tile) => tile.reason === "groundwater") ?? [];
		expect(held).toHaveLength(16);
		expect(isSuccess(sim.execute(shape(sim, "level", 0)))).toBe(true);
		expect(level(sim, { x: 9, y: 9 })).toBe(2);
	});

	test("lines under ground moved more than a step are re-laid and priced", () => {
		let sim = flatGround(3);
		sim.world.setUtilities("water", [{ x: 9, y: 9 }], "water-main", sim.player);
		let result = sim.preview(shape(sim, "level", 12));
		if (isFailure(result)) throw new Error(JSON.stringify(result.error));
		expect(result.data.shape?.relaid).toBe(sim.world.data.config.tileSizeMeters);
	});

	test("a retaining wall keeps the ground beyond the area as it stands, priced by its face", () => {
		let sim = flatGround(3);
		let walled: Command = { ...shape(sim, "level", 12), edge: "wall" } as Command;
		let preview = sim.preview(walled);
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));

		let { earthworks } = sim.world.data.config.prices;
		let { tileSizeMeters, elevationStep } = sim.world.data.config;
		let fill = 16 * 3 * stepVolume(sim);
		let length = 16 * tileSizeMeters;
		let face = length * 3 * elevationStep;
		expect(preview.data.shape?.slope).toEqual([]);
		expect(preview.data.shape?.wall).toEqual({ length, face });
		expect(preview.data.cost).toBe(
			toCentavos(fill * earthworks * HAULAGE_FACTOR + face * WALL_PRICE_PER_M2),
		);

		expect(isSuccess(sim.execute(walled))).toBe(true);
		for (let tile of rectTiles(AREA)) expect(level(sim, tile)).toBe(6);
		expect(level(sim, { x: 7, y: 9 })).toBe(3);
		expect(level(sim, { x: 12, y: 10 })).toBe(3);
	});

	test("a wall lets an area rise right beside a building a slope would have to ramp down to", () => {
		let walledBeside = (edge: "slope" | "wall") => {
			let sim = flatGround(3);
			sim.world.setTile("transport", { x: 7, y: 10 }, ROAD.street);
			let command = { ...shape(sim, "level", 12), edge } as Command;
			expect(isSuccess(sim.execute(command))).toBe(true);
			return level(sim, { x: 8, y: 10 });
		};
		expect(walledBeside("slope")).toBe(4);
		expect(walledBeside("wall")).toBe(6);
	});

	test("a step of one between the area and its neighbours needs no wall, and the preview says none", () => {
		let sim = flatGround(3);
		let preview = sim.preview({ ...shape(sim, "raise"), edge: "wall" } as Command);
		if (isFailure(preview)) throw new Error(JSON.stringify(preview.error));
		expect(preview.data.shape?.wall).toEqual({ length: 0, face: 0 });
		let sloped = sim.preview(shape(sim, "raise"));
		if (isFailure(sloped)) throw new Error(JSON.stringify(sloped.error));
		expect(sloped.data.shape?.wall).toBeUndefined();
	});

	test("a wall is recorded on each side of the area it stands on, and taken down when levelled", () => {
		let sim = flatGround(3);
		expect(sim.world.data.walls).toBeUndefined();
		expect(isSuccess(sim.execute({ ...shape(sim, "level", 12), edge: "wall" } as Command))).toBe(
			true,
		);
		let { width } = sim.world.data.config;
		let walls = sim.world.data.walls ?? {};
		let at = (x: number, y: number) => walls[String(y * width + x)];
		expect(Object.keys(walls)).toHaveLength(12);
		expect(at(8, 8)).toBe(1 | 8);
		expect(at(9, 8)).toBe(1);
		expect(at(11, 11)).toBe(2 | 4);
		expect(at(9, 9)).toBeUndefined();
		let bits = Object.values(walls).reduce((sum, mask) => sum + popcount(mask), 0);
		expect(bits).toBe(16);
		expect(sim.takeChanges()).toContainEqual({ type: "walls", walls });

		expect(isSuccess(sim.execute(shape(sim, "level", 6)))).toBe(true);
		expect(sim.world.data.walls).toBeUndefined();
	});
});

/** The number of bits set in a wall mask. */
function popcount(mask: number): number {
	let count = 0;
	for (let bit = mask; bit > 0; bit >>= 1) count += bit & 1;
	return count;
}
