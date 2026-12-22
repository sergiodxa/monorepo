/**
 * Drainage basins from elevation: every land tile drains to its lowest strictly lower
 * neighbour, and a basin is every tile that ends at the same outlet, a water tile or a pit. A
 * storm's runoff ponds within its basin, so grading that raises a ridge splits one in two.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";

/** What basins read of a map: its size, each tile's height in metres and where water lies. */
export interface DrainageReader {
	width: number;
	height: number;
	elevation(point: Point): number;
	isWater(point: Point): boolean;
}

/**
 * The drainage of a whole map, by tile index (`y × width + x`). `flow` is the tile a tile drains
 * to, or `NO_FLOW` for an outlet; `outlet` is the index of the outlet its flow ends at. Basins and
 * spills of a drainage read the heights it was traced from.
 */
export interface Drainage {
	width: number;
	height: number;
	flow: Int32Array;
	outlet: Int32Array;
}

/** One basin: its outlet, its tiles in index order and its lowest land height. */
export interface Basin {
	outlet: number;
	/** Whether the outlet is a land pit, where water ponds, rather than water it drains into. */
	pit: boolean;
	tiles: number[];
	/** The lowest land height in metres, or `Infinity` for a basin of water alone. */
	lowest: number;
}

/** The `flow` of an outlet: a tile that drains nowhere further. */
export const NO_FLOW = -1;

/** The point of a tile index. */
export function pointOf(drainage: { width: number }, index: number): Point {
	return { x: index % drainage.width, y: Math.floor(index / drainage.width) };
}

/**
 * A map's heights and water sampled once into flat arrays by tile index, so tracing drainage
 * over a whole map reads each tile from the reader a single time.
 */
interface Grid {
	width: number;
	height: number;
	elevation: Float64Array;
	water: Uint8Array;
}

/** Each drainage's sampled grid, so basins and spills read the heights it was traced from. */
const GRIDS = new WeakMap<Drainage, Grid>();

/** The heights and water of every tile of the reader's map. */
function sample(reader: DrainageReader): Grid {
	let size = reader.width * reader.height;
	let grid: Grid = {
		width: reader.width,
		height: reader.height,
		elevation: new Float64Array(size),
		water: new Uint8Array(size),
	};
	let point = { x: 0, y: 0 };
	for (let y = 0, index = 0; y < reader.height; y++) {
		for (let x = 0; x < reader.width; x++, index++) {
			point.x = x;
			point.y = y;
			grid.water[index] = reader.isWater(point) ? 1 : 0;
			grid.elevation[index] = reader.elevation(point);
		}
	}
	return grid;
}

/** The grid `drainage` was traced from, sampling the reader when it is not known. */
function gridOf(drainage: Drainage, reader: DrainageReader): Grid {
	let grid = GRIDS.get(drainage);
	if (grid !== undefined) return grid;
	grid = sample(reader);
	GRIDS.set(drainage, grid);
	return grid;
}

/**
 * Fills `into` with the neighbours of `index` north, east, south and west, `NO_FLOW` past the
 * map's edge, so a walk over millions of tiles allocates nothing per step.
 */
function neighboursOf(grid: { width: number; height: number }, index: number, into: Int32Array) {
	let x = index % grid.width;
	into[0] = index >= grid.width ? index - grid.width : NO_FLOW;
	into[1] = x < grid.width - 1 ? index + 1 : NO_FLOW;
	into[2] = index < grid.width * (grid.height - 1) ? index + grid.width : NO_FLOW;
	into[3] = x > 0 ? index - 1 : NO_FLOW;
}

/** Scratch space for `neighboursOf`, one walk at a time. */
const AROUND = new Int32Array(4);

/**
 * Where a tile drains: water is an outlet; land drains to its lowest strictly lower neighbour,
 * the first in north, east, south, west order among equals, and is a pit when none is lower.
 */
function flowOf(grid: Grid, index: number): number {
	if (grid.water[index] === 1) return NO_FLOW;
	let best = NO_FLOW;
	let bestHeight = grid.elevation[index]!;
	neighboursOf(grid, index, AROUND);
	for (let step = 0; step < 4; step++) {
		let neighbour = AROUND[step]!;
		if (neighbour === NO_FLOW) continue;
		let height = grid.elevation[neighbour]!;
		if (height < bestHeight) {
			best = neighbour;
			bestHeight = height;
		}
	}
	return best;
}

/** Fills every tile's `outlet` by following flow, memoising along the way. */
function resolveOutlets(drainage: Drainage) {
	let size = drainage.flow.length;
	let stale = new Uint8Array(size).fill(1);
	let path: number[] = [];
	for (let start = 0; start < size; start++) {
		if (stale[start] === 0) continue;
		path.length = 0;
		let current = start;
		while (stale[current] === 1 && drainage.flow[current] !== NO_FLOW) {
			path.push(current);
			current = drainage.flow[current]!;
		}
		let outlet = stale[current] === 1 ? current : drainage.outlet[current]!;
		if (stale[current] === 1) {
			drainage.outlet[current] = outlet;
			stale[current] = 0;
		}
		for (let index of path) {
			drainage.outlet[index] = outlet;
			stale[index] = 0;
		}
	}
}

/**
 * The drainage of every tile of the map, traced over flat arrays so a 1,420 × 1,420 map costs
 * tens of milliseconds.
 */
export function buildDrainage(reader: DrainageReader): Drainage {
	let grid = sample(reader);
	let size = grid.width * grid.height;
	let drainage: Drainage = {
		width: grid.width,
		height: grid.height,
		flow: new Int32Array(size),
		outlet: new Int32Array(size),
	};
	GRIDS.set(drainage, grid);
	for (let index = 0; index < size; index++) drainage.flow[index] = flowOf(grid, index);
	resolveFlats(drainage, grid);
	resolveOutlets(drainage);
	return drainage;
}

/**
 * Routes every tile of a flat, a connected run of land at one height, toward the nearest of its
 * tiles that has a lower neighbour, so a plain drains as one surface. A flat with no way down is
 * one pit, outlet at its first tile, so a flat-floored hollow ponds as a whole.
 */
function resolveFlats(drainage: Drainage, grid: Grid) {
	let size = drainage.flow.length;
	let done = new Uint8Array(size);
	let member = new Int32Array(size).fill(NO_FLOW);
	let reached = new Int32Array(size).fill(NO_FLOW);
	for (let start = 0; start < size; start++) {
		if (done[start] === 1 || drainage.flow[start] !== NO_FLOW || grid.water[start] === 1) continue;
		let flat = flatAround(grid, start, member);
		for (let index of flat) done[index] = 1;
		let exits = Array.from(flat.filter((index) => drainage.flow[index] !== NO_FLOW));
		let queue = exits.length > 0 ? exits : [flat[0]!];
		for (let index of queue) reached[index] = start;
		for (let head = 0; head < queue.length; head++) {
			let index = queue[head]!;
			neighboursOf(grid, index, AROUND);
			for (let step = 0; step < 4; step++) {
				let neighbour = AROUND[step]!;
				if (neighbour === NO_FLOW || member[neighbour] !== start || reached[neighbour] === start) {
					continue;
				}
				reached[neighbour] = start;
				drainage.flow[neighbour] = index;
				queue.push(neighbour);
			}
		}
	}
}

/**
 * The land tiles at `start`'s height connected to it, in ascending index order, each marked in
 * `member` with `start`.
 */
function flatAround(grid: Grid, start: number, member: Int32Array): Int32Array {
	let height = grid.elevation[start];
	member[start] = start;
	let found = [start];
	for (let head = 0; head < found.length; head++) {
		let index = found[head]!;
		neighboursOf(grid, index, AROUND);
		for (let step = 0; step < 4; step++) {
			let neighbour = AROUND[step]!;
			if (neighbour === NO_FLOW || member[neighbour] === start) continue;
			if (grid.water[neighbour] === 1 || grid.elevation[neighbour] !== height) continue;
			member[neighbour] = start;
			found.push(neighbour);
		}
	}
	return Int32Array.from(found).sort();
}

/** Every basin of the map, ordered by outlet index, with its tiles and lowest land height. */
export function basinsOf(drainage: Drainage, reader: DrainageReader): Basin[] {
	let grid = gridOf(drainage, reader);
	let byOutlet = new Map<number, Basin>();
	for (let index = 0; index < drainage.outlet.length; index++) {
		let outlet = drainage.outlet[index]!;
		let basin = byOutlet.get(outlet);
		if (basin === undefined) {
			basin = {
				outlet,
				pit: grid.water[outlet] === 0,
				tiles: [],
				lowest: Infinity,
			};
			byOutlet.set(outlet, basin);
		}
		basin.tiles.push(index);
		if (grid.water[index] === 0) basin.lowest = Math.min(basin.lowest, grid.elevation[index]!);
	}
	return [...byOutlet.values()].sort((a, b) => a.outlet - b.outlet);
}

/**
 * The height in metres at which water ponding in `basin` pours over into a neighbouring basin:
 * the lowest, over every pair of a basin tile and an outside neighbour, of the higher of the
 * two. Water above it spills downhill; a basin with no neighbour never spills.
 */
export function spillHeight(basin: Basin, drainage: Drainage, reader: DrainageReader): number {
	return spillOf(basin, drainage, reader).height;
}

/** Where a basin pours over: the height, and the outlet of the basin on the other side. */
export interface Spill {
	height: number;
	/** The neighbouring basin's outlet, or null for a basin that never spills. */
	into: number | null;
}

/**
 * The pour point of `basin`, as `spillHeight` finds it, with the basin its overflow runs into;
 * ties keep the first pair in tile order, so the same map always spills the same way.
 */
export function spillOf(basin: Basin, drainage: Drainage, reader: DrainageReader): Spill {
	let grid = gridOf(drainage, reader);
	let spill: Spill = { height: Infinity, into: null };
	for (let index of basin.tiles) {
		neighboursOf(grid, index, AROUND);
		for (let step = 0; step < 4; step++) {
			let neighbour = AROUND[step]!;
			if (neighbour === NO_FLOW || drainage.outlet[neighbour] === basin.outlet) continue;
			let pour = Math.max(grid.elevation[index]!, grid.elevation[neighbour]!);
			if (pour < spill.height) spill = { height: pour, into: drainage.outlet[neighbour]! };
		}
	}
	return spill;
}
