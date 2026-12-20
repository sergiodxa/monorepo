/**
 * Tests for the terrain generator: one seed always yields the same ground, and every map reads
 * like Buenos Aires on the Río de la Plata: sea along the east at 0 m, a low coastal strip under a
 * bluff, a rolling plateau, a river draining into the sea, and a level highway corridor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { TerrainLayers, TerrainOptions } from "./terrain";

import { TERRAIN, VEGETATION } from "./catalog";
import { neighbors } from "./geometry";
import { TileLayer } from "./layer";
import { generateTerrain } from "./terrain";

/** Metres each elevation step stands for in these tests, the world's default. */
const STEP = 2;

/** Generates fresh layers of the given size from a seed, highway entering at mid-height. */
function generate(
	seed: string,
	width = 128,
	height = 96,
	options: Partial<TerrainOptions> = {},
): TerrainLayers {
	let layers = {
		terrain: new TileLayer(width, height),
		elevation: new TileLayer(width, height),
		vegetation: new TileLayer(width, height),
	};
	generateTerrain(layers, createRandom(seed), {
		highwayRow: Math.floor(height / 2),
		elevationStep: STEP,
		...options,
	});
	return layers;
}

/** A tile's height in metres. */
function metres(layers: TerrainLayers, point: { x: number; y: number }): number {
	return layers.elevation.get(point) * STEP;
}

/** Whether a tile is water. */
function isWater(layers: TerrainLayers, point: { x: number; y: number }): boolean {
	return layers.terrain.inBounds(point) && layers.terrain.get(point) === TERRAIN.water;
}

/** The layers as JSON, for comparing two generations whole. */
function snapshot(layers: TerrainLayers) {
	return {
		terrain: layers.terrain.toJSON(),
		elevation: layers.elevation.toJSON(),
		vegetation: layers.vegetation.toJSON(),
	};
}

/**
 * Every tile of a layer, row by row.
 *
 * @yields Each tile coordinate.
 */
function* tiles(layer: TileLayer) {
	for (let y = 0; y < layer.height; y++) {
		for (let x = 0; x < layer.width; x++) yield { x, y };
	}
}

const SIZES = [
	{ width: 16, height: 16 },
	{ width: 128, height: 96 },
	{ width: 40, height: 17 },
];

const SEEDS = ["civitas-1", "civitas-2", "civitas-3", "river-town", "42"];

describe("generateTerrain", () => {
	test("the same seed yields identical layers", () => {
		expect(snapshot(generate("same-seed"))).toEqual(snapshot(generate("same-seed")));
	});

	test("different seeds yield different layers", () => {
		expect(snapshot(generate("seed-a"))).not.toEqual(snapshot(generate("seed-b")));
	});

	for (let { width, height } of SIZES) {
		describe(`on a ${width}×${height} map`, () => {
			for (let seed of SEEDS) {
				test(`seed ${seed} keeps the invariants`, () => {
					let layers = generate(seed, width, height);
					let highwayRow = Math.floor(height / 2);
					let water = 0;
					let sand = 0;
					let grass = 0;
					let trees = 0;
					let corridor = new Set<number>();
					for (let point of tiles(layers.terrain)) {
						let terrain = layers.terrain.get(point);
						if (point.x < width * 0.4 && Math.abs(point.y - highwayRow) <= 3) {
							expect(terrain).toBe(TERRAIN.grass);
							corridor.add(layers.elevation.get(point));
						}
						if (terrain === TERRAIN.water) water++;
						else {
							for (let next of neighbors(point)) {
								if (isWater(layers, next)) {
									expect(metres(layers, point)).toBeGreaterThanOrEqual(metres(layers, next));
								}
							}
						}
						if (terrain === TERRAIN.grass) grass++;
						if (terrain === TERRAIN.sand) {
							sand++;
							expect(neighbors(point).some((next) => isWater(layers, next))).toBe(true);
						}
						if (layers.vegetation.get(point) === VEGETATION.trees) {
							trees++;
							expect(terrain).toBe(TERRAIN.grass);
						}
					}
					let total = width * height;
					expect(corridor.size).toBe(1);
					expect(water).toBeGreaterThan(0);
					expect(sand).toBeGreaterThan(0);
					expect((total - water) / total).toBeGreaterThanOrEqual(0.6);
					expect(trees / (total - water)).toBeGreaterThanOrEqual(0.08);
					expect(trees / (total - water)).toBeLessThanOrEqual(0.2);
					expect(grass).toBeGreaterThan(0);
				});

				test(`seed ${seed} has sea along the east edge at 0 m`, () => {
					let layers = generate(seed, width, height);
					for (let y = 0; y < height; y++) {
						let point = { x: width - 1, y };
						expect(isWater(layers, point)).toBe(true);
						expect(metres(layers, point)).toBe(0);
					}
				});
			}
		});
	}

	test("land rises from a low coastal strip over a bluff to a rolling plateau", () => {
		for (let seed of SEEDS) {
			let layers = generate(seed);
			let row = 48;
			let coast = 0;
			while (!isWater(layers, { x: coast, y: row })) coast++;
			let strip = [1, 2, 3].map((offset) => metres(layers, { x: coast - offset, y: row }));
			for (let height of strip) expect(height).toBeLessThanOrEqual(6);
			let plateau: number[] = [];
			for (let x = 0; x < coast - 20; x++) plateau.push(metres(layers, { x, y: row - 10 }));
			expect(Math.min(...plateau)).toBeGreaterThanOrEqual(18);
			expect(Math.max(...plateau)).toBeLessThanOrEqual(36);
			expect(metres(layers, { x: coast - 16, y: row })).toBeGreaterThanOrEqual(18);
		}
	});

	test("a river crosses the south and drains into the sea at its own surface height", () => {
		for (let seed of SEEDS) {
			let layers = generate(seed);
			let highwayRow = 48;
			let river = [...tiles(layers.terrain)].filter(
				(point) => isWater(layers, point) && metres(layers, point) > 0,
			);
			expect(river.length).toBeGreaterThan(20);
			for (let point of river) expect(point.y).toBeGreaterThan(highwayRow + 3);
			let byColumn = new Map<number, number>();
			for (let point of river) byColumn.set(point.x, metres(layers, point));
			let columns = [...byColumn.keys()].sort((a, b) => a - b);
			for (let [index, column] of columns.entries()) {
				let next = columns[index + 1];
				if (next !== undefined) {
					expect(byColumn.get(next) ?? 0).toBeLessThanOrEqual(byColumn.get(column) ?? 0);
				}
			}
			let mouth = river.some((point) =>
				neighbors(point).some((next) => isWater(layers, next) && metres(layers, next) === 0),
			);
			expect(mouth).toBe(true);
		}
	});

	test("the highway corridor is level and steps at most one step into the land around it", () => {
		let layers = generate("corridor");
		let row = 48;
		for (let x = 0; x < 128 * 0.4 + 6; x++) {
			let here = layers.elevation.get({ x, y: row });
			let next = layers.elevation.get({ x: x + 1, y: row });
			expect(Math.abs(next - here)).toBeLessThanOrEqual(1);
		}
	});

	test("relief raises the plateau into mountains", () => {
		let layers = generate("mountains", 64, 48, { relief: 500 });
		let highest = Math.max(...[...tiles(layers.elevation)].map((point) => metres(layers, point)));

		expect(highest).toBeGreaterThanOrEqual(400);
	});
});
