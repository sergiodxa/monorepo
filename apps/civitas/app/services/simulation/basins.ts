/**
 * Drainage basins from elevation: every land tile drains to its lowest strictly lower
 * neighbour, and a basin is every tile that ends at the same outlet, a water tile or a pit. A
 * storm's runoff ponds within its basin, so grading that raises a ridge splits one in two.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "./geometry";

/** What basins read of a map: its size, each tile's height in metres and where water lies. */
export interface DrainageReader {
	width: number;
	height: number;
	elevation(point: Point): number;
	isWater(point: Point): boolean;
}

/**
 * The drainage of a whole map, by tile index (`y × width + x`). `flow` is the tile a tile drains
 * to, or `NO_FLOW` for an outlet; `outlet` is the index of the outlet its flow ends at.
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

/** The four orthogonal offsets, north, east, south, west: the order ties are broken in. */
const STEPS: ReadonlyArray<Point> = [
	{ x: 0, y: -1 },
	{ x: 1, y: 0 },
	{ x: 0, y: 1 },
	{ x: -1, y: 0 },
];

/** The point of a tile index. */
export function pointOf(drainage: { width: number }, index: number): Point {
	return { x: index % drainage.width, y: Math.floor(index / drainage.width) };
}

/** The index of a point inside the map, or `NO_FLOW` outside it. */
function indexOf(reader: { width: number; height: number }, point: Point): number {
	if (point.x < 0 || point.y < 0 || point.x >= reader.width || point.y >= reader.height) {
		return NO_FLOW;
	}
	return point.y * reader.width + point.x;
}

/**
 * Where a tile drains: water is an outlet; land drains to its lowest strictly lower neighbour,
 * the first in north, east, south, west order among equals, and is a pit when none is lower.
 */
function flowOf(reader: DrainageReader, index: number): number {
	let point = pointOf(reader, index);
	if (reader.isWater(point)) return NO_FLOW;
	let best = NO_FLOW;
	let bestHeight = reader.elevation(point);
	for (let step of STEPS) {
		let neighbour = indexOf(reader, { x: point.x + step.x, y: point.y + step.y });
		if (neighbour === NO_FLOW) continue;
		let height = reader.elevation(pointOf(reader, neighbour));
		if (height < bestHeight) {
			best = neighbour;
			bestHeight = height;
		}
	}
	return best;
}

/** Fills `outlet` for each of `indices` by following flow, memoising along the way. */
function resolveOutlets(drainage: Drainage, indices: Iterable<number>, stale: Set<number>) {
	for (let start of indices) {
		if (!stale.has(start)) continue;
		let path: number[] = [];
		let current = start;
		while (stale.has(current) && drainage.flow[current] !== NO_FLOW) {
			path.push(current);
			current = drainage.flow[current]!;
		}
		let outlet = stale.has(current) ? current : drainage.outlet[current]!;
		if (stale.has(current)) {
			drainage.outlet[current] = outlet;
			stale.delete(current);
		}
		for (let index of path) {
			drainage.outlet[index] = outlet;
			stale.delete(index);
		}
	}
}

/** The drainage of every tile of the map. */
export function buildDrainage(reader: DrainageReader): Drainage {
	let size = reader.width * reader.height;
	let drainage: Drainage = {
		width: reader.width,
		height: reader.height,
		flow: new Int32Array(size),
		outlet: new Int32Array(size),
	};
	let stale = new Set<number>();
	for (let index = 0; index < size; index++) {
		drainage.flow[index] = flowOf(reader, index);
		stale.add(index);
	}
	resolveOutlets(
		drainage,
		Array.from({ length: size }, (_, index) => index),
		stale,
	);
	return drainage;
}

/**
 * Updates `drainage` in place after the heights or water in `touched` changed. It recomputes
 * flow for the touched tiles and the ring around them, then the outlet of every tile upstream of
 * them; every other tile's path is unchanged, so the result equals a full rebuild.
 *
 * @returns The indices whose outlet was recomputed.
 */
export function rebuildDrainage(
	drainage: Drainage,
	reader: DrainageReader,
	touched: Rect,
): number[] {
	let changed: number[] = [];
	for (let y = touched.y - 1; y < touched.y + touched.height + 1; y++) {
		for (let x = touched.x - 1; x < touched.x + touched.width + 1; x++) {
			let index = indexOf(reader, { x, y });
			if (index === NO_FLOW) continue;
			drainage.flow[index] = flowOf(reader, index);
			changed.push(index);
		}
	}
	let stale = new Set<number>(changed);
	let queue = [...changed];
	while (queue.length > 0) {
		let index = queue.pop()!;
		let point = pointOf(drainage, index);
		for (let step of STEPS) {
			let neighbour = indexOf(reader, { x: point.x + step.x, y: point.y + step.y });
			if (neighbour === NO_FLOW || stale.has(neighbour)) continue;
			if (drainage.flow[neighbour] !== index) continue;
			stale.add(neighbour);
			queue.push(neighbour);
		}
	}
	let recomputed = [...stale].sort((a, b) => a - b);
	resolveOutlets(drainage, recomputed, stale);
	return recomputed;
}

/** Every basin of the map, ordered by outlet index, with its tiles and lowest land height. */
export function basinsOf(drainage: Drainage, reader: DrainageReader): Basin[] {
	let byOutlet = new Map<number, Basin>();
	for (let index = 0; index < drainage.outlet.length; index++) {
		let outlet = drainage.outlet[index]!;
		let basin = byOutlet.get(outlet);
		if (basin === undefined) {
			basin = {
				outlet,
				pit: !reader.isWater(pointOf(drainage, outlet)),
				tiles: [],
				lowest: Infinity,
			};
			byOutlet.set(outlet, basin);
		}
		basin.tiles.push(index);
		let point = pointOf(drainage, index);
		if (!reader.isWater(point)) basin.lowest = Math.min(basin.lowest, reader.elevation(point));
	}
	return [...byOutlet.values()].sort((a, b) => a.outlet - b.outlet);
}

/**
 * The height in metres at which water ponding in `basin` pours over into a neighbouring basin:
 * the lowest, over every pair of a basin tile and an outside neighbour, of the higher of the
 * two. Water above it spills downhill; a basin with no neighbour never spills.
 */
export function spillHeight(basin: Basin, drainage: Drainage, reader: DrainageReader): number {
	let lowest = Infinity;
	for (let index of basin.tiles) {
		let point = pointOf(drainage, index);
		for (let step of STEPS) {
			let neighbour = indexOf(reader, { x: point.x + step.x, y: point.y + step.y });
			if (neighbour === NO_FLOW || drainage.outlet[neighbour] === basin.outlet) continue;
			let pour = Math.max(reader.elevation(point), reader.elevation(pointOf(drainage, neighbour)));
			lowest = Math.min(lowest, pour);
		}
	}
	return lowest;
}
