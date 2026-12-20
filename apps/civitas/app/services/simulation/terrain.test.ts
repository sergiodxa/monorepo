/**
 * Tests for the terrain generator: one seed always yields the same ground, and every map keeps
 * the highway corridor open, stays mostly land, carries water with sand banks, and grows forest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { TerrainLayers } from "./terrain";

import { TERRAIN, VEGETATION } from "./catalog";
import { neighbors } from "./geometry";
import { TileLayer } from "./layer";
import { generateTerrain } from "./terrain";

/** Generates fresh layers of the given size from a seed, highway entering at mid-height. */
function generate(seed: string, width = 128, height = 96): TerrainLayers {
	let layers = {
		terrain: new TileLayer(width, height),
		elevation: new TileLayer(width, height),
		vegetation: new TileLayer(width, height),
	};
	generateTerrain(layers, createRandom(seed), { highwayRow: Math.floor(height / 2) });
	return layers;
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
					for (let point of tiles(layers.terrain)) {
						let terrain = layers.terrain.get(point);
						let elevation = layers.elevation.get(point);
						expect(elevation).toBeGreaterThanOrEqual(0);
						expect(elevation).toBeLessThanOrEqual(255);
						if (point.x < width * 0.4 && Math.abs(point.y - highwayRow) <= 3) {
							expect(terrain).toBe(TERRAIN.grass);
						}
						if (terrain === TERRAIN.water) water++;
						if (terrain === TERRAIN.grass) grass++;
						if (terrain === TERRAIN.sand) {
							sand++;
							let banks = neighbors(point).some(
								(next) =>
									layers.terrain.inBounds(next) && layers.terrain.get(next) === TERRAIN.water,
							);
							expect(banks).toBe(true);
						}
						if (layers.vegetation.get(point) === VEGETATION.trees) {
							trees++;
							expect(terrain).toBe(TERRAIN.grass);
						}
					}
					let total = width * height;
					expect(water).toBeGreaterThan(0);
					expect(sand).toBeGreaterThan(0);
					expect((total - water) / total).toBeGreaterThanOrEqual(0.6);
					expect(trees / (total - water)).toBeGreaterThanOrEqual(0.08);
					expect(trees / (total - water)).toBeLessThanOrEqual(0.2);
					expect(grass).toBeGreaterThan(0);
				});
			}
		});
	}

	test("the river runs from the north edge to the south edge in the eastern band", () => {
		let layers = generate("river-check");
		for (let y = 0; y < layers.terrain.height; y++) {
			let row: number[] = [];
			for (let x = 0; x < layers.terrain.width; x++) {
				if (layers.terrain.get({ x, y }) === TERRAIN.water) row.push(x);
			}
			expect(row.some((x) => x >= 128 * 0.55 && x < 128 * 0.85)).toBe(true);
		}
	});

	test("lakes stay out of the west third", () => {
		for (let seed of SEEDS) {
			let layers = generate(seed);
			for (let point of tiles(layers.terrain)) {
				if (point.x < 128 / 3) expect(layers.terrain.get(point)).not.toBe(TERRAIN.water);
			}
		}
	});
});
