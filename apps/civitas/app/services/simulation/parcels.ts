/**
 * Parcel geometry: a parcel is one tile rectangle, so subdivision is a single cut, assembly
 * joins two rectangles that share a whole edge, and frontage and depth come straight from the
 * rectangle and the roads beside it. Pure functions, so land rules and tests share one shape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Point, Rect } from "./geometry";

/** A side of a parcel, named by the compass direction it faces. */
export type Side = "north" | "east" | "south" | "west";

/** The order sides are visited and ties are broken in, matching the neighbour walk. */
const SIDES: ReadonlyArray<Side> = ["north", "east", "south", "west"];

/** Why a parcel operation was refused, as a code the page can explain. */
export type ParcelGeometryCode = "cut-outside-parcel" | "union-not-rectangular";

/** A refused parcel operation. */
export class ParcelGeometryError extends Error {
	readonly code: ParcelGeometryCode;

	/** @param code The reason, shown to the player through its translation. */
	constructor(code: ParcelGeometryCode, message: string) {
		super(message);
		this.name = "ParcelGeometryError";
		this.code = code;
	}
}

/**
 * A straight cut through a parcel: `column` cuts north to south and `at` is the first column of
 * the eastern part; `row` cuts west to east and `at` is the first row of the southern part.
 */
export interface Cut {
	axis: "row" | "column";
	at: number;
}

/** Road tiles beside each side of a parcel, corners excluded, and their sum. */
export interface Frontage {
	north: number;
	east: number;
	south: number;
	west: number;
	total: number;
}

/** A lot's frontage along its street and its depth back from it. */
export interface LotPattern {
	frontage: number;
	depth: number;
}

/**
 * Splits `parcel` in two along `cut`, west before east or north before south. A cut must fall
 * on a whole tile strictly inside the parcel, so both parts keep at least one tile.
 */
export function splitParcel(parcel: Rect, cut: Cut): Result<[Rect, Rect], ParcelGeometryError> {
	let start = cut.axis === "column" ? parcel.x : parcel.y;
	let extent = cut.axis === "column" ? parcel.width : parcel.height;
	if (!Number.isInteger(cut.at) || cut.at <= start || cut.at >= start + extent) {
		return failure(
			new ParcelGeometryError(
				"cut-outside-parcel",
				`A ${cut.axis} cut at ${cut.at} misses the parcel`,
			),
		);
	}
	let first = cut.at - start;
	if (cut.axis === "column") {
		return success([
			{ ...parcel, width: first },
			{ ...parcel, x: cut.at, width: extent - first },
		]);
	}
	return success([
		{ ...parcel, height: first },
		{ ...parcel, y: cut.at, height: extent - first },
	]);
}

/**
 * Joins two parcels into one when they share a whole edge, so their union is a rectangle.
 * Larger sites are assembled by a chain of merges.
 */
export function mergeParcels(a: Rect, b: Rect): Result<Rect, ParcelGeometryError> {
	let [west, east] = a.x <= b.x ? [a, b] : [b, a];
	if (west.y === east.y && west.height === east.height && west.x + west.width === east.x) {
		return success({ ...west, width: west.width + east.width });
	}
	let [north, south] = a.y <= b.y ? [a, b] : [b, a];
	if (north.x === south.x && north.width === south.width && north.y + north.height === south.y) {
		return success({ ...north, height: north.height + south.height });
	}
	return failure(
		new ParcelGeometryError("union-not-rectangular", "The parcels do not share a whole edge"),
	);
}

/** The tiles just outside one side of `rect`, corners excluded, in row order. */
function besideSide(rect: Rect, side: Side): Point[] {
	let tiles: Point[] = [];
	if (side === "north" || side === "south") {
		let y = side === "north" ? rect.y - 1 : rect.y + rect.height;
		for (let x = rect.x; x < rect.x + rect.width; x++) tiles.push({ x, y });
	} else {
		let x = side === "west" ? rect.x - 1 : rect.x + rect.width;
		for (let y = rect.y; y < rect.y + rect.height; y++) tiles.push({ x, y });
	}
	return tiles;
}

/**
 * Counts the road tiles beside each side of `parcel`. `isRoad` answers for any tile, including
 * ones outside the map, so the caller decides what a road is (in service, any kind).
 */
export function frontageOf(parcel: Rect, isRoad: (point: Point) => boolean): Frontage {
	let frontage: Frontage = { north: 0, east: 0, south: 0, west: 0, total: 0 };
	for (let side of SIDES) {
		let count = besideSide(parcel, side).filter(isRoad).length;
		frontage[side] = count;
		frontage.total += count;
	}
	return frontage;
}

/**
 * The side a parcel faces: the one with the most road tiles beside it, ties going to the first
 * in north, east, south, west order. A parcel without frontage faces nowhere.
 */
export function frontSide(frontage: Frontage): Side | null {
	let best: Side | null = null;
	for (let side of SIDES) {
		if (frontage[side] > 0 && (best === null || frontage[side] > frontage[best])) best = side;
	}
	return best;
}

/** How far `parcel` runs back from `front`, in tiles. */
export function depthOf(parcel: Rect, front: Side): number {
	return front === "north" || front === "south" ? parcel.height : parcel.width;
}

/**
 * Converts a lot pattern in metres to whole tiles, rounding to the nearest and never below one
 * tile, so a scenario can state lots in the units its planning rules use.
 */
export function lotPatternInTiles(pattern: LotPattern, tileSizeMeters: number): LotPattern {
	return {
		frontage: Math.max(1, Math.round(pattern.frontage / tileSizeMeters)),
		depth: Math.max(1, Math.round(pattern.depth / tileSizeMeters)),
	};
}

/**
 * How deep the strips on two opposite sides run into an `extent` tiles deep. A fronted side
 * takes the pattern's depth; when both are fronted the first takes at most half, so the strips
 * never overlap and a shallow block is shared between its two streets.
 */
function stripDepths(
	extent: number,
	depth: number,
	first: boolean,
	second: boolean,
): [number, number] {
	let near = first ? Math.min(depth, second ? Math.floor(extent / 2) : extent) : 0;
	let far = second ? Math.min(depth, extent - near) : 0;
	return [near, far];
}

/**
 * Cuts a strip into lots of `frontage` tiles along `axis`, the last lot taking any remainder
 * so no lot is narrower than the pattern.
 */
function cutStrip(strip: Rect, frontage: number, axis: "row" | "column"): Rect[] {
	let length = axis === "row" ? strip.width : strip.height;
	if (length <= 0) return [];
	let count = Math.max(1, Math.floor(length / frontage));
	let lots: Rect[] = [];
	for (let index = 0; index < count; index++) {
		let offset = index * frontage;
		let size = index === count - 1 ? length - offset : frontage;
		lots.push(
			axis === "row"
				? { ...strip, x: strip.x + offset, width: size }
				: { ...strip, y: strip.y + offset, height: size },
		);
	}
	return lots;
}

/**
 * Plats a block into lots that run back from each street beside it, by `pattern` in tiles.
 * North and south strips span the block's width; east and west strips fill the rows between
 * them. What no strip covers stays one interior parcel. The parcels tile the block exactly and
 * come in row order, so the same block and streets always plat the same way.
 */
export function platBlock(
	block: Rect,
	pattern: LotPattern,
	isRoad: (point: Point) => boolean,
): Rect[] {
	let frontage = frontageOf(block, isRoad);
	let [north, south] = stripDepths(
		block.height,
		pattern.depth,
		frontage.north > 0,
		frontage.south > 0,
	);
	let middle = { ...block, y: block.y + north, height: block.height - north - south };
	let [west, east] = stripDepths(middle.width, pattern.depth, frontage.west > 0, frontage.east > 0);

	let parcels = [
		...cutStrip({ ...block, height: north }, pattern.frontage, "row"),
		...cutStrip(
			{ ...block, y: block.y + block.height - south, height: south },
			pattern.frontage,
			"row",
		),
		...(middle.height > 0
			? [
					...cutStrip({ ...middle, width: west }, pattern.frontage, "column"),
					...cutStrip(
						{ ...middle, x: middle.x + middle.width - east, width: east },
						pattern.frontage,
						"column",
					),
				]
			: []),
	].filter((lot) => lot.width > 0 && lot.height > 0);

	let interior = { ...middle, x: middle.x + west, width: middle.width - west - east };
	if (interior.width > 0 && interior.height > 0) parcels.push(interior);
	return parcels.sort((a, b) => a.y - b.y || a.x - b.x);
}

/**
 * What remains of `parcel` once `hole` is taken out, as at most four rectangles: the full-width
 * rows above and below the hole, then the columns beside it. A hole that misses leaves the parcel.
 */
export function subtractRect(parcel: Rect, hole: Rect): Rect[] {
	let left = Math.max(parcel.x, hole.x);
	let top = Math.max(parcel.y, hole.y);
	let right = Math.min(parcel.x + parcel.width, hole.x + hole.width);
	let bottom = Math.min(parcel.y + parcel.height, hole.y + hole.height);
	if (left >= right || top >= bottom) return [parcel];
	let pieces: Rect[] = [
		{ x: parcel.x, y: parcel.y, width: parcel.width, height: top - parcel.y },
		{ x: parcel.x, y: bottom, width: parcel.width, height: parcel.y + parcel.height - bottom },
		{ x: parcel.x, y: top, width: left - parcel.x, height: bottom - top },
		{ x: right, y: top, width: parcel.x + parcel.width - right, height: bottom - top },
	];
	return pieces.filter((piece) => piece.width > 0 && piece.height > 0);
}
