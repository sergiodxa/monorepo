/**
 * Tests for parcel geometry: cutting and joining rectangular parcels, measuring frontage and
 * depth against a road predicate, and platting a block into lots, so the land rules built on
 * them can rely on exact, deterministic shapes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Point, Rect } from "./geometry";

import { rectContains, rectsOverlap, rectTiles, tileKey } from "./geometry";
import {
	depthOf,
	frontSide,
	frontageOf,
	lotPatternInTiles,
	mergeParcels,
	platBlock,
	splitParcel,
	subtractRect,
} from "./parcels";

/** A road predicate true on every tile of the given rectangles. */
function roadsOn(...rects: Rect[]): (point: Point) => boolean {
	return (point) => rects.some((rect) => rectContains(rect, point));
}

/** Asserts `parts` tile `whole` exactly: no overlap, no gap, nothing outside. */
function expectTiling(whole: Rect, parts: Rect[]) {
	let covered = new Set<string>();
	for (let part of parts) {
		for (let tile of rectTiles(part)) {
			expect(rectContains(whole, tile)).toBe(true);
			expect(covered.has(tileKey(tile))).toBe(false);
			covered.add(tileKey(tile));
		}
	}
	expect(covered.size).toBe(whole.width * whole.height);
}

describe("splitParcel", () => {
	let parcel = { x: 2, y: 3, width: 6, height: 4 };

	test("a column cut yields a west and an east part that tile the parcel", () => {
		let result = splitParcel(parcel, { axis: "column", at: 5 });
		if (!isSuccess(result)) throw result.error;
		expect(result.data).toEqual([
			{ x: 2, y: 3, width: 3, height: 4 },
			{ x: 5, y: 3, width: 3, height: 4 },
		]);
		expectTiling(parcel, result.data);
	});

	test("a row cut yields a north and a south part", () => {
		let result = splitParcel(parcel, { axis: "row", at: 4 });
		if (!isSuccess(result)) throw result.error;
		expect(result.data).toEqual([
			{ x: 2, y: 3, width: 6, height: 1 },
			{ x: 2, y: 4, width: 6, height: 3 },
		]);
	});

	test.each([
		{ axis: "column" as const, at: 2 },
		{ axis: "column" as const, at: 8 },
		{ axis: "row" as const, at: 3 },
		{ axis: "row" as const, at: 0 },
		{ axis: "row" as const, at: 4.5 },
	])("a cut on or outside an edge is refused ($axis at $at)", (cut) => {
		let result = splitParcel(parcel, cut);
		expect(isFailure(result) && result.error.code).toBe("cut-outside-parcel");
	});
});

describe("mergeParcels", () => {
	test("two parcels sharing a whole edge merge into their union", () => {
		let result = mergeParcels(
			{ x: 0, y: 0, width: 3, height: 4 },
			{ x: 3, y: 0, width: 2, height: 4 },
		);
		if (!isSuccess(result)) throw result.error;
		expect(result.data).toEqual({ x: 0, y: 0, width: 5, height: 4 });
	});

	test("order does not matter", () => {
		let north = { x: 1, y: 1, width: 4, height: 2 };
		let south = { x: 1, y: 3, width: 4, height: 5 };
		expect(mergeParcels(south, north)).toEqual(mergeParcels(north, south));
	});

	test("a split followed by a merge restores the parcel", () => {
		let parcel = { x: 4, y: 4, width: 7, height: 3 };
		let split = splitParcel(parcel, { axis: "column", at: 9 });
		if (!isSuccess(split)) throw split.error;
		expect(mergeParcels(...split.data)).toEqual({ status: "success", data: parcel });
	});

	test.each([
		{
			name: "edges of different length",
			a: { x: 0, y: 0, width: 3, height: 4 },
			b: { x: 3, y: 0, width: 2, height: 3 },
		},
		{
			name: "offset edges",
			a: { x: 0, y: 0, width: 3, height: 4 },
			b: { x: 3, y: 1, width: 2, height: 4 },
		},
		{
			name: "a gap",
			a: { x: 0, y: 0, width: 3, height: 4 },
			b: { x: 4, y: 0, width: 2, height: 4 },
		},
		{
			name: "overlap",
			a: { x: 0, y: 0, width: 3, height: 4 },
			b: { x: 2, y: 0, width: 3, height: 4 },
		},
	])("parcels whose union is no rectangle are refused: $name", ({ a, b }) => {
		let result = mergeParcels(a, b);
		expect(isFailure(result) && result.error.code).toBe("union-not-rectangular");
	});
});

describe("frontageOf", () => {
	let parcel = { x: 2, y: 2, width: 4, height: 3 };

	test("counts the road tiles beside each edge, corners excluded", () => {
		let isRoad = roadsOn({ x: 0, y: 1, width: 10, height: 1 }, { x: 6, y: 3, width: 1, height: 1 });
		expect(frontageOf(parcel, isRoad)).toEqual({ north: 4, east: 1, south: 0, west: 0, total: 5 });
	});

	test("a parcel with no road beside it has no frontage", () => {
		expect(frontageOf(parcel, () => false).total).toBe(0);
	});
});

describe("frontSide and depthOf", () => {
	test("the front is the side with the longest frontage", () => {
		expect(frontSide({ north: 1, east: 3, south: 3, west: 0, total: 7 })).toBe("east");
	});

	test("ties go to the first side in north, east, south, west order", () => {
		expect(frontSide({ north: 2, east: 0, south: 2, west: 0, total: 4 })).toBe("north");
	});

	test("a parcel without frontage has no front", () => {
		expect(frontSide({ north: 0, east: 0, south: 0, west: 0, total: 0 })).toBeNull();
	});

	test("depth runs perpendicular to the front", () => {
		let parcel = { x: 0, y: 0, width: 2, height: 5 };
		expect(depthOf(parcel, "north")).toBe(5);
		expect(depthOf(parcel, "south")).toBe(5);
		expect(depthOf(parcel, "east")).toBe(2);
		expect(depthOf(parcel, "west")).toBe(2);
	});
});

describe("lotPatternInTiles", () => {
	test("converts metres to whole tiles, rounding to the nearest", () => {
		expect(lotPatternInTiles({ frontage: 10, depth: 34 }, 10)).toEqual({ frontage: 1, depth: 3 });
	});

	test("never yields a lot smaller than one tile", () => {
		expect(lotPatternInTiles({ frontage: 2, depth: 4 }, 10)).toEqual({ frontage: 1, depth: 1 });
	});
});

describe("platBlock", () => {
	/** A 10 × 8 block with streets on every side. */
	let block = { x: 1, y: 1, width: 10, height: 8 };
	let ringRoad = roadsOn(
		{ x: 0, y: 0, width: 12, height: 1 },
		{ x: 0, y: 9, width: 12, height: 1 },
		{ x: 0, y: 0, width: 1, height: 10 },
		{ x: 11, y: 0, width: 1, height: 10 },
	);

	test("lots and the interior tile the block exactly", () => {
		let parcels = platBlock(block, { frontage: 2, depth: 3 }, ringRoad);
		expectTiling(block, parcels);
	});

	test("every lot but the interior fronts a street", () => {
		let parcels = platBlock(block, { frontage: 2, depth: 3 }, ringRoad);
		let unfronted = parcels.filter((parcel) => frontageOf(parcel, ringRoad).total === 0);
		expect(unfronted).toEqual([{ x: 4, y: 4, width: 4, height: 2 }]);
	});

	test("lots along one street run back from it at the pattern's depth", () => {
		let northRoad = roadsOn({ x: 0, y: 0, width: 12, height: 1 });
		let parcels = platBlock(block, { frontage: 2, depth: 3 }, northRoad);
		expect(parcels).toEqual([
			{ x: 1, y: 1, width: 2, height: 3 },
			{ x: 3, y: 1, width: 2, height: 3 },
			{ x: 5, y: 1, width: 2, height: 3 },
			{ x: 7, y: 1, width: 2, height: 3 },
			{ x: 9, y: 1, width: 2, height: 3 },
			{ x: 1, y: 4, width: 10, height: 5 },
		]);
	});

	test("a remainder narrower than the frontage joins the last lot", () => {
		let northRoad = roadsOn({ x: 0, y: 0, width: 12, height: 1 });
		let parcels = platBlock(block, { frontage: 3, depth: 3 }, northRoad);
		expect(parcels.slice(0, 3)).toEqual([
			{ x: 1, y: 1, width: 3, height: 3 },
			{ x: 4, y: 1, width: 3, height: 3 },
			{ x: 7, y: 1, width: 4, height: 3 },
		]);
	});

	test("opposite strips never overlap in a block shallower than two lots", () => {
		let shallow = { x: 1, y: 1, width: 10, height: 4 };
		let streets = roadsOn(
			{ x: 0, y: 0, width: 12, height: 1 },
			{ x: 0, y: 5, width: 12, height: 1 },
		);
		let parcels = platBlock(shallow, { frontage: 2, depth: 3 }, streets);
		expectTiling(shallow, parcels);
		for (let parcel of parcels) expect(frontageOf(parcel, streets).total).toBeGreaterThan(0);
	});

	test("a block with no street stays one parcel", () => {
		expect(platBlock(block, { frontage: 2, depth: 3 }, () => false)).toEqual([block]);
	});

	test("parcels come in row order, so the same block always plats the same way", () => {
		let parcels = platBlock(block, { frontage: 2, depth: 3 }, ringRoad);
		let sorted = [...parcels].sort((a, b) => a.y - b.y || a.x - b.x);
		expect(parcels).toEqual(sorted);
		for (let index = 1; index < parcels.length; index++) {
			let previous = parcels[index - 1];
			let current = parcels[index];
			if (previous === undefined || current === undefined) throw new Error("hole in list");
			expect(rectsOverlap(previous, current)).toBe(false);
		}
	});
});

describe("subtractRect", () => {
	test("leaves the rows above and below, then the columns beside, tiling the rest", () => {
		let pieces = subtractRect(
			{ x: 0, y: 0, width: 4, height: 4 },
			{ x: 1, y: 1, width: 2, height: 2 },
		);
		expect(pieces).toEqual([
			{ x: 0, y: 0, width: 4, height: 1 },
			{ x: 0, y: 3, width: 4, height: 1 },
			{ x: 0, y: 1, width: 1, height: 2 },
			{ x: 3, y: 1, width: 1, height: 2 },
		]);
	});

	test("a hole that misses leaves the parcel whole, and one that covers it leaves nothing", () => {
		let parcel = { x: 0, y: 0, width: 2, height: 2 };
		expect(subtractRect(parcel, { x: 5, y: 5, width: 1, height: 1 })).toEqual([parcel]);
		expect(subtractRect(parcel, { x: -1, y: -1, width: 4, height: 4 })).toEqual([]);
	});
});
