/**
 * The terrain generator for a new world: rolling elevation from layered value noise, a river
 * meandering north to south through the east with sand banks, a few low-lying lakes, and forest
 * clusters. Every draw comes from the given `Random` in a fixed order, so a seed names one map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { TileLayer } from "./layer";

import { TERRAIN, VEGETATION } from "./catalog";

/** The three layers a new world's ground lives in, all the same width and height. */
export interface TerrainLayers {
	terrain: TileLayer;
	elevation: TileLayer;
	vegetation: TileLayer;
}

/** Where the regional highway enters from the west edge, the strip kept clear for it. */
export interface TerrainOptions {
	highwayRow: number;
}

/** Rows above and below the highway row kept as open grass. */
const CORRIDOR_HALF_HEIGHT = 3;

/** The share of the width, from the west edge, the highway corridor spans. */
const CORRIDOR_WIDTH_SHARE = 0.4;

/** The band of the width, as shares from the west edge, the river stays inside. */
const RIVER_BAND = { from: 0.55, to: 0.85 } as const;

/** Lakes stay east of this share of the width, so the west stays open for the first town. */
const LAKE_WEST_LIMIT = 1 / 3;

/** Normalized elevation below which a tile may hold a lake. */
const LAKE_ELEVATION = 0.12;

/** At most this share of the map becomes lake, which keeps small maps mostly land. */
const LAKE_BUDGET = 0.04;

/** The share of land (every tile that is not water) that becomes forest. */
const FOREST_SHARE = 0.15;

/** Octaves summed for every noise field: coarse shapes first, finer detail at half the weight. */
const NOISE_OCTAVES = 3;

/**
 * Fills the three layers with a new world's ground, overwriting every tile. The highway corridor
 * (`highwayRow` ± 3 rows across the west 40%) stays treeless grass, and at least ~60% of the map
 * stays land on any map 16 tiles or more on each side.
 *
 * @param layers The layers to fill, all `width` by `height`.
 * @param random The stream every draw comes from; the same seed yields the same layers.
 * @param options Where the regional highway enters.
 * @example generateTerrain(world.layers, createRandom(seed), { highwayRow: 48 })
 */
export function generateTerrain(layers: TerrainLayers, random: Random, options: TerrainOptions) {
	let { width, height } = layers.terrain;
	let corridor = corridorTest(width, options.highwayRow);
	let elevation = valueNoise(width, height, random);
	let water = new Uint8Array(width * height);

	carveRiver(water, width, height, random);
	floodLakes(water, elevation, width, height, corridor);

	let terrain = new Uint8Array(width * height);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			if (water[index] === 1) terrain[index] = TERRAIN.water;
			else if (touchesWater(water, width, height, x, y) && !corridor(x, y, 0)) {
				terrain[index] = TERRAIN.sand;
			} else terrain[index] = TERRAIN.grass;
		}
	}

	let forest = plantForests(terrain, width, height, random, corridor);

	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			let point = { x, y };
			layers.elevation.set(point, Math.round((elevation[index] ?? 0) * 255));
			layers.terrain.set(point, terrain[index] ?? TERRAIN.grass);
			layers.vegetation.set(point, forest[index] === 1 ? VEGETATION.trees : VEGETATION.none);
		}
	}
}

/**
 * Whether a tile lies in the highway corridor grown by `margin` tiles on its east, north and
 * south sides; a margin keeps water far enough away that its banks stay outside the corridor.
 */
interface CorridorTest {
	(x: number, y: number, margin: number): boolean;
}

/** Builds the corridor test for a map `width` tiles wide with the highway on `highwayRow`. */
function corridorTest(width: number, highwayRow: number): CorridorTest {
	let east = width * CORRIDOR_WIDTH_SHARE;
	return function inCorridor(x, y, margin) {
		return x < east + margin && Math.abs(y - highwayRow) <= CORRIDOR_HALF_HEIGHT + margin;
	};
}

/**
 * A smooth field in 0–1: octaves of bilinearly interpolated lattice noise, stretched so the
 * lowest tile is 0 and the highest 1. Lattice values are drawn row by row, octave by octave.
 */
function valueNoise(width: number, height: number, random: Random): Float64Array {
	let field = new Float64Array(width * height);
	let baseCell = Math.max(4, Math.round(Math.min(width, height) / 3));
	let amplitude = 1;
	for (let octave = 0; octave < NOISE_OCTAVES; octave++) {
		let cell = Math.max(2, Math.round(baseCell / 2 ** octave));
		let latticeWidth = Math.floor((width - 1) / cell) + 2;
		let latticeHeight = Math.floor((height - 1) / cell) + 2;
		let lattice = new Float64Array(latticeWidth * latticeHeight);
		for (let index = 0; index < lattice.length; index++) lattice[index] = random.next();
		let at = (cx: number, cy: number) => lattice[cy * latticeWidth + cx] ?? 0;
		for (let y = 0; y < height; y++) {
			let row = Math.floor(y / cell);
			let ty = smoothstep(y / cell - row);
			for (let x = 0; x < width; x++) {
				let column = Math.floor(x / cell);
				let tx = smoothstep(x / cell - column);
				let top = lerp(at(column, row), at(column + 1, row), tx);
				let bottom = lerp(at(column, row + 1), at(column + 1, row + 1), tx);
				let index = y * width + x;
				field[index] = (field[index] ?? 0) + lerp(top, bottom, ty) * amplitude;
			}
		}
		amplitude /= 2;
	}
	return normalize(field);
}

/** Stretches a field to span 0–1 exactly; a flat field becomes 0.5 everywhere. */
function normalize(field: Float64Array): Float64Array {
	let min = Infinity;
	let max = -Infinity;
	for (let value of field) {
		min = Math.min(min, value);
		max = Math.max(max, value);
	}
	let span = max - min;
	for (let index = 0; index < field.length; index++) {
		field[index] = span === 0 ? 0.5 : ((field[index] ?? 0) - min) / span;
	}
	return field;
}

/** Eases interpolation so lattice cells blend without visible creases along their edges. */
function smoothstep(t: number): number {
	return t * t * (3 - 2 * t);
}

/** Linear interpolation from `a` to `b`. */
function lerp(a: number, b: number, t: number): number {
	return a + (b - a) * t;
}

/**
 * Marks a 2–4 tile wide river from the north edge to the south edge, inside the eastern band.
 * Its west bank moves at most one tile a row and its width keeps at least two tiles of overlap
 * with the row above, so the water is one 4-connected channel.
 */
function carveRiver(water: Uint8Array, width: number, height: number, random: Random) {
	let bandStart = Math.floor(width * RIVER_BAND.from);
	let bandEnd = Math.max(bandStart + 2, Math.floor(width * RIVER_BAND.to));
	let riverWidth = random.int(2, 4);
	let left = random.int(bandStart, Math.max(bandStart, bandEnd - riverWidth));
	let drift = random.float(-1, 1);
	for (let y = 0; y < height; y++) {
		if (y > 0) {
			drift = Math.max(-1, Math.min(1, drift + random.float(-0.5, 0.5)));
			let step = Math.round(drift + random.float(-0.4, 0.4));
			left += Math.max(-1, Math.min(1, step));
			riverWidth = Math.max(2, Math.min(4, riverWidth + random.int(-1, 1)));
		}
		left = Math.max(bandStart, Math.min(left, bandEnd - riverWidth));
		if (left === bandStart || left === bandEnd - riverWidth) drift = -drift;
		for (let x = left; x < left + riverWidth && x < width; x++) water[y * width + x] = 1;
	}
}

/**
 * Turns the lowest-lying tiles east of the west third into lakes, lowest first, up to a share of
 * the map. Ties break by tile index, so the order is stable, and the corridor's surroundings stay
 * dry so neither water nor its sand bank reaches the highway.
 */
function floodLakes(
	water: Uint8Array,
	elevation: Float64Array,
	width: number,
	height: number,
	corridor: CorridorTest,
) {
	let west = width * LAKE_WEST_LIMIT;
	let candidates: number[] = [];
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			if (x < west || corridor(x, y, 2) || water[index] === 1) continue;
			if ((elevation[index] ?? 1) < LAKE_ELEVATION) candidates.push(index);
		}
	}
	candidates.sort((a, b) => (elevation[a] ?? 0) - (elevation[b] ?? 0) || a - b);
	let budget = Math.floor(width * height * LAKE_BUDGET);
	for (let index of candidates.slice(0, budget)) water[index] = 1;
}

/** Whether one of the tile's four orthogonal neighbours is water. */
function touchesWater(water: Uint8Array, width: number, height: number, x: number, y: number) {
	return (
		(y > 0 && water[(y - 1) * width + x] === 1) ||
		(x < width - 1 && water[y * width + x + 1] === 1) ||
		(y < height - 1 && water[(y + 1) * width + x] === 1) ||
		(x > 0 && water[y * width + x - 1] === 1)
	);
}

/**
 * Marks forest on the open grass tiles where a fresh noise field peaks, taking the top share so
 * coverage stays near {@link FOREST_SHARE} of land on every seed; the smooth field groups the
 * chosen tiles into clusters. The highway corridor stays clear for building.
 */
function plantForests(
	terrain: Uint8Array,
	width: number,
	height: number,
	random: Random,
	corridor: CorridorTest,
): Uint8Array {
	let density = valueNoise(width, height, random);
	let forest = new Uint8Array(width * height);
	let grass: number[] = [];
	let land = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			if (terrain[index] !== TERRAIN.water) land++;
			if (terrain[index] === TERRAIN.grass && !corridor(x, y, 0)) grass.push(index);
		}
	}
	grass.sort((a, b) => (density[b] ?? 0) - (density[a] ?? 0) || a - b);
	let count = Math.min(grass.length, Math.round(land * FOREST_SHARE));
	for (let index of grass.slice(0, count)) forest[index] = 1;
	return forest;
}
