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
	resolveFlats(drainage, reader);
	resolveOutlets(
		drainage,
		Array.from({ length: size }, (_, index) => index),
		stale,
	);
	return drainage;
}

/**
 * Routes every tile of a flat, a connected run of land at one height, toward the nearest of its
 * tiles that has a lower neighbour, so a plain drains as one surface. A flat with no way down is
 * one pit, outlet at its first tile, so a flat-floored hollow ponds as a whole.
 */
function resolveFlats(drainage: Drainage, reader: DrainageReader) {
	let size = drainage.flow.length;
	let done = new Uint8Array(size);
	for (let start = 0; start < size; start++) {
		if (done[start] === 1 || drainage.flow[start] !== NO_FLOW) continue;
		if (reader.isWater(pointOf(reader, start))) continue;
		let flat = flatAround(reader, start);
		for (let index of flat) done[index] = 1;
		let exits = flat.filter((index) => drainage.flow[index] !== NO_FLOW);
		let queue = exits.length > 0 ? exits : [Math.min(...flat)];
		let members = new Set(flat);
		let reached = new Set(queue);
		for (let head = 0; head < queue.length; head++) {
			let index = queue[head]!;
			let point = pointOf(reader, index);
			for (let step of STEPS) {
				let neighbour = indexOf(reader, { x: point.x + step.x, y: point.y + step.y });
				if (neighbour === NO_FLOW || !members.has(neighbour) || reached.has(neighbour)) continue;
				reached.add(neighbour);
				drainage.flow[neighbour] = index;
				queue.push(neighbour);
			}
		}
	}
}

/** The land tiles at `start`'s height connected to it, in ascending index order. */
function flatAround(reader: DrainageReader, start: number): number[] {
	let height = reader.elevation(pointOf(reader, start));
	let found = new Set([start]);
	let queue = [start];
	for (let head = 0; head < queue.length; head++) {
		let point = pointOf(reader, queue[head]!);
		for (let step of STEPS) {
			let neighbour = indexOf(reader, { x: point.x + step.x, y: point.y + step.y });
			if (neighbour === NO_FLOW || found.has(neighbour)) continue;
			let next = pointOf(reader, neighbour);
			if (reader.isWater(next) || reader.elevation(next) !== height) continue;
			found.add(neighbour);
			queue.push(neighbour);
		}
	}
	return [...found].sort((a, b) => a - b);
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
	let spill: Spill = { height: Infinity, into: null };
	for (let index of basin.tiles) {
		let point = pointOf(drainage, index);
		for (let step of STEPS) {
			let neighbour = indexOf(reader, { x: point.x + step.x, y: point.y + step.y });
			if (neighbour === NO_FLOW || drainage.outlet[neighbour] === basin.outlet) continue;
			let pour = Math.max(reader.elevation(point), reader.elevation(pointOf(drainage, neighbour)));
			if (pour < spill.height) spill = { height: pour, into: drainage.outlet[neighbour]! };
		}
	}
	return spill;
}
