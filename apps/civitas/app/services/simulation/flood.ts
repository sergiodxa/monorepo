/**
 * Flood extents as pure functions of the ground. A storm's excess runoff ponds in its basin up to
 * the level that holds its volume, spilling what rises past the basin's pour point; a surge
 * spreads inland from the sea over every connected tile lower than the raised water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";

/** A tile under water, with the water's depth above the ground in metres. */
export interface FloodedTile {
	x: number;
	y: number;
	depth: number;
}

/** Years of floods a world keeps on record, for the inspector and households' sense of risk. */
export const FLOOD_HISTORY_YEARS = 10;

/** One flood as the world remembers it: what caused it, how bad, and whom it reached. */
export interface FloodRecord {
	kind: "storm" | "surge";
	/** Minute the flood was drawn at. */
	start: number;
	/** mm/h of rain for a storm, metres of sea for a surge. */
	magnitude: number;
	/** Land tiles under water. */
	tiles: number;
	/** Metres of water at the deepest flooded tile. */
	deepest: number;
	/** Every flooded building with its deepest water, in id order. */
	buildings: Array<{ id: string; depth: number }>;
	/** Residents of the flooded buildings, who stay in the city. */
	displaced: number;
}

/** Where a basin's excess water stands, and what it could not hold. */
export interface Pond {
	/** The water surface in metres above sea level, or `-Infinity` when nothing ponds. */
	level: number;
	tiles: FloodedTile[];
	/** m³ held in the basin. */
	ponded: number;
	/** m³ that rose past the spill height and leaves for the basin downhill. */
	spilled: number;
}

/** What a surge reads of the map: its size, each tile's height, and where water and sea lie. */
export interface SurgeReader {
	width: number;
	height: number;
	elevation(point: Point): number;
	isWater(point: Point): boolean;
	isSea(point: Point): boolean;
}

/** The four orthogonal offsets, north, east, south, west, the order every walk follows. */
const STEPS: ReadonlyArray<Point> = [
	{ x: 0, y: -1 },
	{ x: 1, y: 0 },
	{ x: 0, y: 1 },
	{ x: -1, y: 0 },
];

/** Volume error in m³ below which a ponding level counts as exact. */
const POND_TOLERANCE = 1e-9;

/**
 * Ponds `excess` m³ of water over a basin's tiles. Tiles fill from the lowest up: the level
 * rises through the sorted heights until the volume between it and the ground equals the excess,
 * capped at `spillHeight`, beyond which the rest spills. Ties keep the tiles' given order.
 *
 * @param tileArea m² of one tile.
 * @param spillHeight The basin's pour point in metres; `Infinity` when it never spills.
 */
export function pondBasin(
	tiles: ReadonlyArray<Point>,
	elevation: (point: Point) => number,
	excess: number,
	tileArea: number,
	spillHeight = Infinity,
): Pond {
	if (excess <= 0 || tiles.length === 0) {
		return { level: -Infinity, tiles: [], ponded: 0, spilled: Math.max(0, excess) };
	}
	return pondSorted(byHeight(tiles, elevation), excess, tileArea, spillHeight);
}

/** A basin tile with its ground height. */
export interface GroundTile {
	point: Point;
	height: number;
}

/**
 * A basin's tiles from the lowest up, ties in their given order: the order `pondBasin` fills
 * them in, which a caller ponding the same basin again can keep and pass to `pondSorted`.
 */
export function byHeight(
	tiles: ReadonlyArray<Point>,
	elevation: (point: Point) => number,
): GroundTile[] {
	return tiles
		.map((point, order) => ({ point, height: elevation(point), order }))
		.sort((a, b) => a.height - b.height || a.order - b.order)
		.map(({ point, height }) => ({ point, height }));
}

/** `pondBasin` over tiles already in `byHeight` order. */
export function pondSorted(
	sorted: ReadonlyArray<GroundTile>,
	excess: number,
	tileArea: number,
	spillHeight = Infinity,
): Pond {
	if (excess <= 0 || sorted.length === 0) {
		return { level: -Infinity, tiles: [], ponded: 0, spilled: Math.max(0, excess) };
	}
	let level = spillHeight;
	let volumeBelow = 0;
	for (let count = 1; count <= sorted.length; count++) {
		let floor = sorted[count - 1]!.height;
		let ceiling = count < sorted.length ? sorted[count]!.height : Infinity;
		let top = Math.min(ceiling, spillHeight);
		if (top < floor) break;
		let capacity = (top - floor) * count * tileArea;
		if (volumeBelow + capacity + POND_TOLERANCE >= excess) {
			level = floor + (excess - volumeBelow) / (count * tileArea);
			break;
		}
		volumeBelow += capacity;
		if (top === spillHeight) break;
	}
	level = Math.min(level, spillHeight);
	let flooded: FloodedTile[] = [];
	let ponded = 0;
	for (let entry of sorted) {
		if (entry.height >= level) continue;
		let depth = level - entry.height;
		ponded += depth * tileArea;
		flooded.push({ x: entry.point.x, y: entry.point.y, depth });
	}
	flooded.sort((a, b) => a.y - b.y || a.x - b.x);
	return { level, tiles: flooded, ponded, spilled: Math.max(0, excess - ponded) };
}

/**
 * The land a surge to `level` metres floods: a walk from every sea tile below the level across
 * water and land lower than it. Ground at or above the level stops the walk, so a raised
 * embankment holds back the water behind it, and a river below the level carries it inland.
 * Tiles come in row order.
 */
export function spreadSurge(reader: SurgeReader, level: number): FloodedTile[] {
	let size = reader.width * reader.height;
	let reached = new Uint8Array(size);
	let queue: Point[] = [];
	for (let y = 0; y < reader.height; y++) {
		for (let x = 0; x < reader.width; x++) {
			let point = { x, y };
			if (reader.isSea(point) && reader.elevation(point) < level) {
				reached[y * reader.width + x] = 1;
				queue.push(point);
			}
		}
	}
	for (let head = 0; head < queue.length; head++) {
		let point = queue[head]!;
		for (let step of STEPS) {
			let next = { x: point.x + step.x, y: point.y + step.y };
			if (next.x < 0 || next.y < 0 || next.x >= reader.width || next.y >= reader.height) {
				continue;
			}
			let index = next.y * reader.width + next.x;
			if (reached[index] === 1 || reader.elevation(next) >= level) continue;
			reached[index] = 1;
			queue.push(next);
		}
	}
	let flooded: FloodedTile[] = [];
	for (let index = 0; index < size; index++) {
		if (reached[index] !== 1) continue;
		let point = { x: index % reader.width, y: Math.floor(index / reader.width) };
		if (reader.isWater(point)) continue;
		flooded.push({ ...point, depth: level - reader.elevation(point) });
	}
	return flooded;
}
