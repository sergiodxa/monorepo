/**
 * The terrain generator for a new world, shaped like Buenos Aires on the Río de la Plata: the
 * estuary along the east edge at sea level, a low coastal strip under a bluff, the pampa plateau
 * rolling gently to the west, and a river crossing the south into the sea. Every draw comes from
 * the given `Random` in a fixed order, so a seed names one map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { TileLayer } from "./layer";

import { TERRAIN, VEGETATION } from "./catalog";
import { levelFor, SEA_LEVEL } from "./elevation";

/** The three layers a new world's ground lives in, all the same width and height. */
export interface TerrainLayers {
	terrain: TileLayer;
	elevation: TileLayer;
	vegetation: TileLayer;
}

/** How a new world's ground is shaped. */
export interface TerrainOptions {
	/** The row the regional highway enters on from the west edge; its corridor stays level. */
	highwayRow: number;
	/**
	 * Metres each step of the elevation layer stands for.
	 * @default 2
	 */
	elevationStep?: number;
	/**
	 * Metres the plateau rolls above its base; a mountain scenario raises it into the hundreds.
	 * @default 15
	 */
	relief?: number;
}

/** Rows above and below the highway row kept as open, level grass. */
const CORRIDOR_HALF_HEIGHT = 3;

/** The share of the width, from the west edge, the highway corridor spans. */
const CORRIDOR_WIDTH_SHARE = 0.4;

/** Tiles over which the level corridor blends back into the land around it. */
const CORRIDOR_BLEND = 4;

/** The plateau's lowest height in metres; `relief` rolls it up from here. */
const PLATEAU_BASE = 20;

/** Where the coastline runs on average, as a share of the width from the west edge. */
const COAST_SHARE = 0.84;

/** How far the coastline wanders east and west of its average, as a share of the width. */
const COAST_WANDER = 0.03;

/** The low strip between the sea and the bluff: its width as a share of the map, and its top. */
const COASTAL_STRIP = { share: 0.08, top: 6 } as const;

/** Tiles across the low strip between the sea and the bluff on a map `width` tiles wide. */
export function coastalStripTiles(width: number): number {
	return Math.max(2, Math.round(width * COASTAL_STRIP.share));
}

/** Tiles the bluff (the barranca) takes to climb from the coastal strip to the plateau. */
const BLUFF_WIDTH = 2;

/** Where the river rises on the south edge, as a share of the width from the west edge. */
const RIVER_SOURCE_SHARE = 0.45;

/** Where the river meets the sea, as a share of the height from the north edge. */
const RIVER_MOUTH_SHARE = 0.8;

/** The river's surface where it rises, in metres; it falls evenly to sea level at its mouth. */
const RIVER_HEAD = 12;

/**
 * The most elevation steps the default relief climbs from one tile to the next off the bluff, so
 * a street can follow the pampa anywhere and the river runs in a valley; higher relief scales it.
 */
const MAX_LAND_STEP = 1;

/** Metres the plateau rolls when a scenario names no relief. */
const DEFAULT_RELIEF = 15;

/** The share of land (every tile that is not water) that becomes forest. */
const FOREST_SHARE = 0.15;

/** Octaves summed for every noise field: coarse shapes first, finer detail at half the weight. */
const NOISE_OCTAVES = 3;

/**
 * Fills the three layers with a new world's ground, overwriting every tile. Water stores its
 * surface's height, the sea at 0 m; no land lies below the water beside it. The highway
 * corridor (`highwayRow` ± 3 rows across the west 40%) is level, treeless grass.
 *
 * @param layers The layers to fill, all `width` by `height`.
 * @param random The stream every draw comes from; the same seed yields the same layers.
 * @param options Where the regional highway enters, the elevation step and the relief.
 * @example generateTerrain(world.layers, createRandom(seed), { highwayRow: 48 })
 */
export function generateTerrain(layers: TerrainLayers, random: Random, options: TerrainOptions) {
	let { width, height } = layers.terrain;
	let step = options.elevationStep ?? 2;
	let relief = options.relief ?? DEFAULT_RELIEF;
	let maxStep = Math.max(MAX_LAND_STEP, Math.round((MAX_LAND_STEP * relief) / DEFAULT_RELIEF));
	let corridor = corridorTest(width, options.highwayRow);
	let rolling = valueNoise(width, height, random, 2, Math.min(width, height) / 2);
	let ground = new Float64Array(width * height);
	for (let index = 0; index < ground.length; index++) {
		ground[index] = PLATEAU_BASE + relief * (rolling[index] ?? 0);
	}

	let water = new Uint8Array(width * height);
	let surface = new Float64Array(width * height);
	let coast = traceCoast(width, height, random);
	let bluff = shapeCoast(ground, water, coast, width, height);
	carveRiver(water, surface, coast, width, height, options.highwayRow, random);
	levelCorridor(ground, width, height, options.highwayRow);

	let terrain = new Uint8Array(width * height);
	let levels = new Uint8Array(width * height);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			if (water[index] === 1) {
				terrain[index] = TERRAIN.water;
				levels[index] = levelFor(surface[index] ?? SEA_LEVEL, step);
				continue;
			}
			levels[index] = levelFor(ground[index] ?? PLATEAU_BASE, step);
			terrain[index] =
				touchesWater(water, width, height, x, y) && !corridor(x, y, 0)
					? TERRAIN.sand
					: TERRAIN.grass;
		}
	}
	keepLandAboveWater(levels, water, width, height);
	easeSlopes(levels, water, bluff, { width, height, corridor, maxStep });
	keepLandAboveWater(levels, water, width, height);

	let forest = plantForests(terrain, width, height, random, corridor);

	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			let point = { x, y };
			layers.elevation.set(point, levels[index] ?? 0);
			layers.terrain.set(point, terrain[index] ?? TERRAIN.grass);
			layers.vegetation.set(point, forest[index] === 1 ? VEGETATION.trees : VEGETATION.none);
		}
	}
}

/**
 * The column where the sea begins on each row: a wandering line around {@link COAST_SHARE} of
 * the width that moves at most one tile a row and always leaves the east edge under water.
 */
function traceCoast(width: number, height: number, random: Random): number[] {
	let average = Math.round(width * COAST_SHARE);
	let wander = Math.max(1, Math.round(width * COAST_WANDER));
	let column = average;
	let coast: number[] = [];
	for (let y = 0; y < height; y++) {
		column += random.int(-1, 1);
		column = Math.max(average - wander, Math.min(average + wander, column));
		coast.push(Math.min(column, width - 1));
	}
	return coast;
}

/**
 * Floods every tile from the coastline east as sea at 0 m, lowers the strip beside it to rise
 * evenly to {@link COASTAL_STRIP} metres, and blends the bluff up to the plateau behind it.
 *
 * @returns A mask of the strip and the bluff below its top, whose slopes stay as shaped here.
 */
function shapeCoast(
	ground: Float64Array,
	water: Uint8Array,
	coast: number[],
	width: number,
	height: number,
): Uint8Array {
	let bluff = new Uint8Array(width * height);
	let strip = Math.max(2, Math.round(width * COASTAL_STRIP.share));
	for (let y = 0; y < height; y++) {
		let shore = coast[y] ?? width - 1;
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			let inland = shore - x;
			if (inland <= 0) {
				water[index] = 1;
				ground[index] = SEA_LEVEL;
			} else if (inland <= strip) {
				ground[index] = (COASTAL_STRIP.top * inland) / strip;
				bluff[index] = 1;
			} else if (inland <= strip + BLUFF_WIDTH) {
				let t = (inland - strip) / BLUFF_WIDTH;
				ground[index] = lerp(COASTAL_STRIP.top, ground[index] ?? PLATEAU_BASE, t);
				if (t < 1) bluff[index] = 1;
			}
		}
	}
	return bluff;
}

/**
 * Carves a 2–3 tile wide river that rises on the south edge and meanders north-east to the sea,
 * staying south of the highway corridor. Its surface falls evenly from {@link RIVER_HEAD} metres
 * to sea level where it meets the coast.
 */
function carveRiver(
	water: Uint8Array,
	surface: Float64Array,
	coast: number[],
	width: number,
	height: number,
	highwayRow: number,
	random: Random,
) {
	let north = Math.min(height - 2, highwayRow + CORRIDOR_HALF_HEIGHT + CORRIDOR_BLEND + 2);
	let mouth = Math.max(north, Math.min(height - 2, Math.round(height * RIVER_MOUTH_SHARE)));
	let source = Math.round(width * RIVER_SOURCE_SHARE);
	let end = Math.max(...coast);
	let y = height - 2;
	let riverWidth = 2;
	let channel: Array<{ x: number; top: number; bottom: number; level: number }> = [];
	for (let x = source; x <= end; x++) {
		let pull = Math.sign(mouth - y);
		y += Math.max(-1, Math.min(1, pull + random.int(-1, 1)));
		y = Math.max(north, Math.min(height - riverWidth, y));
		riverWidth = Math.max(2, Math.min(3, riverWidth + random.int(-1, 1)));
		let bottom = x === source ? height - 1 : Math.min(height - 1, y + riverWidth - 1);
		let shore = Math.min(...coast.slice(y, bottom + 1));
		let progress = Math.min(1, (x - source) / Math.max(1, shore - source));
		let level = RIVER_HEAD * (1 - progress);
		channel.push({ x, top: y, bottom, level });
	}
	for (let { x, top, bottom, level } of channel) {
		for (let row = top; row <= bottom; row++) {
			let index = row * width + x;
			if (water[index] === 1) continue;
			water[index] = 1;
			surface[index] = level;
		}
	}
}

/** The map's size, its highway corridor, and the most steps land climbs between two tiles. */
interface SlopeLimits {
	width: number;
	height: number;
	corridor: CorridorTest;
	maxStep: number;
}

/**
 * Lowers land until no tile off the bluff stands more than `maxStep` above a neighbour, with the
 * river's surface as a floor the land falls to, and keeps the highway corridor at one level by
 * lowering it whole. Lowering only, so the loop always settles.
 */
function easeSlopes(levels: Uint8Array, water: Uint8Array, bluff: Uint8Array, limits: SlopeLimits) {
	let { width, height, corridor } = limits;
	let corridorTiles: number[] = [];
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) if (corridor(x, y, 0)) corridorTiles.push(y * width + x);
	}
	let changed = true;
	while (changed) {
		changed = sweepSlopes(levels, water, bluff, limits, 1);
		changed = sweepSlopes(levels, water, bluff, limits, -1) || changed;
		let floor = Math.min(...corridorTiles.map((index) => levels[index] ?? 0));
		for (let index of corridorTiles) {
			if ((levels[index] ?? 0) === floor) continue;
			levels[index] = floor;
			changed = true;
		}
	}
}

/**
 * One pass over the map, forward (`1`) or backward (`-1`), lowering each land tile off the bluff
 * to `maxStep` above its lowest neighbour that is water or land off the bluff.
 *
 * @returns Whether any tile changed.
 */
function sweepSlopes(
	levels: Uint8Array,
	water: Uint8Array,
	bluff: Uint8Array,
	limits: SlopeLimits,
	direction: 1 | -1,
): boolean {
	let { width, height, maxStep } = limits;
	let changed = false;
	let total = width * height;
	for (let visit = 0; visit < total; visit++) {
		let index = direction === 1 ? visit : total - 1 - visit;
		if (water[index] === 1 || bluff[index] === 1) continue;
		let x = index % width;
		let y = (index - x) / width;
		for (let [nx, ny] of [
			[x, y - 1],
			[x + 1, y],
			[x, y + 1],
			[x - 1, y],
		] as const) {
			if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
			let next = ny * width + nx;
			if (bluff[next] === 1 && water[next] !== 1) continue;
			let limit = (levels[next] ?? 0) + maxStep;
			if ((levels[index] ?? 0) <= limit) continue;
			levels[index] = limit;
			changed = true;
		}
	}
	return changed;
}

/**
 * Levels the highway corridor at the mean height of its tiles and blends the land around it
 * back to its own height over {@link CORRIDOR_BLEND} tiles, so the highway and the streets
 * leaving it climb gently.
 */
function levelCorridor(ground: Float64Array, width: number, height: number, highwayRow: number) {
	let east = Math.ceil(width * CORRIDOR_WIDTH_SHARE) - 1;
	let total = 0;
	let count = 0;
	for (let y = highwayRow - CORRIDOR_HALF_HEIGHT; y <= highwayRow + CORRIDOR_HALF_HEIGHT; y++) {
		for (let x = 0; x <= east; x++) {
			if (y < 0 || y >= height) continue;
			total += ground[y * width + x] ?? 0;
			count++;
		}
	}
	let level = count === 0 ? PLATEAU_BASE : total / count;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let outside = Math.max(
				Math.max(0, x - east),
				Math.max(0, Math.abs(y - highwayRow) - CORRIDOR_HALF_HEIGHT),
			);
			if (outside > CORRIDOR_BLEND) continue;
			let index = y * width + x;
			ground[index] = lerp(level, ground[index] ?? level, outside / (CORRIDOR_BLEND + 1));
		}
	}
}

/** Raises any land tile that rounded below the water beside it up to that water's surface. */
function keepLandAboveWater(levels: Uint8Array, water: Uint8Array, width: number, height: number) {
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let index = y * width + x;
			if (water[index] === 1) continue;
			for (let [nx, ny] of [
				[x, y - 1],
				[x + 1, y],
				[x, y + 1],
				[x - 1, y],
			] as const) {
				if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
				let next = ny * width + nx;
				if (water[next] !== 1) continue;
				levels[index] = Math.max(levels[index] ?? 0, levels[next] ?? 0);
			}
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
 * lowest tile is 0 and the highest 1. Lattice values are drawn row by row, octave by octave;
 * fewer octaves and larger cells give gentler slopes.
 */
function valueNoise(
	width: number,
	height: number,
	random: Random,
	octaves = NOISE_OCTAVES,
	cellSize = Math.min(width, height) / 3,
): Float64Array {
	let field = new Float64Array(width * height);
	let baseCell = Math.max(4, Math.round(cellSize));
	let amplitude = 1;
	for (let octave = 0; octave < octaves; octave++) {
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
