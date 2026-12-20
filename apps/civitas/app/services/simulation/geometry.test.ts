/**
 * Tests for the tile geometry every spatial rule in the engine is phrased in: rectangle
 * overlap and containment, tile walks in a fixed order, edge neighbours and road paths.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Point } from "./geometry";

import {
	neighbors,
	orthogonalPath,
	rectContains,
	rectEdgeNeighbors,
	rectFromCorners,
	rectInside,
	rectsOverlap,
	rectTiles,
	tileKey,
} from "./geometry";

/** Asserts a path has no repeated tile and moves exactly one orthogonal step at a time. */
function expectContiguous(path: Point[]) {
	expect(new Set(path.map(tileKey)).size).toBe(path.length);
	for (let index = 1; index < path.length; index++) {
		let previous = path[index - 1];
		let current = path[index];
		if (previous === undefined || current === undefined) throw new Error("hole in path");
		expect(Math.abs(current.x - previous.x) + Math.abs(current.y - previous.y)).toBe(1);
	}
}

describe("rectsOverlap", () => {
	test("rectangles sharing a tile overlap", () => {
		expect(
			rectsOverlap({ x: 0, y: 0, width: 2, height: 2 }, { x: 1, y: 1, width: 2, height: 2 }),
		).toBe(true);
	});

	test("a rectangle inside another overlaps it", () => {
		expect(
			rectsOverlap({ x: 0, y: 0, width: 5, height: 5 }, { x: 2, y: 2, width: 1, height: 1 }),
		).toBe(true);
	});

	test("touching edges do not overlap", () => {
		let a = { x: 0, y: 0, width: 2, height: 2 };
		expect(rectsOverlap(a, { x: 2, y: 0, width: 2, height: 2 })).toBe(false);
		expect(rectsOverlap(a, { x: 0, y: 2, width: 2, height: 2 })).toBe(false);
		expect(rectsOverlap(a, { x: 2, y: 2, width: 1, height: 1 })).toBe(false);
	});

	test("separate rectangles do not overlap", () => {
		expect(
			rectsOverlap({ x: 0, y: 0, width: 1, height: 1 }, { x: 5, y: 5, width: 1, height: 1 }),
		).toBe(false);
	});
});

describe("rectContains", () => {
	let rect = { x: 2, y: 3, width: 2, height: 2 };

	test("contains its corner tiles", () => {
		expect(rectContains(rect, { x: 2, y: 3 })).toBe(true);
		expect(rectContains(rect, { x: 3, y: 4 })).toBe(true);
	});

	test("excludes the tiles just past its far edges", () => {
		expect(rectContains(rect, { x: 4, y: 3 })).toBe(false);
		expect(rectContains(rect, { x: 2, y: 5 })).toBe(false);
		expect(rectContains(rect, { x: 1, y: 3 })).toBe(false);
	});
});

describe("rectInside", () => {
	let outer = { x: 0, y: 0, width: 4, height: 4 };

	test("accepts a rectangle flush with every edge", () => {
		expect(rectInside(outer, outer)).toBe(true);
		expect(rectInside(outer, { x: 2, y: 2, width: 2, height: 2 })).toBe(true);
	});

	test("rejects a rectangle poking out of any side", () => {
		expect(rectInside(outer, { x: 3, y: 0, width: 2, height: 1 })).toBe(false);
		expect(rectInside(outer, { x: 0, y: 3, width: 1, height: 2 })).toBe(false);
		expect(rectInside(outer, { x: -1, y: 0, width: 1, height: 1 })).toBe(false);
	});
});

describe("rectTiles", () => {
	test("walks row by row from the north-west corner", () => {
		expect([...rectTiles({ x: 1, y: 1, width: 2, height: 2 })]).toEqual([
			{ x: 1, y: 1 },
			{ x: 2, y: 1 },
			{ x: 1, y: 2 },
			{ x: 2, y: 2 },
		]);
	});

	test("yields nothing for an empty rectangle", () => {
		expect([...rectTiles({ x: 0, y: 0, width: 0, height: 3 })]).toEqual([]);
	});
});

describe("rectFromCorners", () => {
	test("spans the same rectangle whichever corners were picked", () => {
		let expected = { x: 1, y: 2, width: 4, height: 3 };
		expect(rectFromCorners({ x: 1, y: 2 }, { x: 4, y: 4 })).toEqual(expected);
		expect(rectFromCorners({ x: 4, y: 4 }, { x: 1, y: 2 })).toEqual(expected);
		expect(rectFromCorners({ x: 4, y: 2 }, { x: 1, y: 4 })).toEqual(expected);
		expect(rectFromCorners({ x: 1, y: 4 }, { x: 4, y: 2 })).toEqual(expected);
	});

	test("one tile picked twice is a one-tile rectangle", () => {
		expect(rectFromCorners({ x: 3, y: 3 }, { x: 3, y: 3 })).toEqual({
			x: 3,
			y: 3,
			width: 1,
			height: 1,
		});
	});
});

describe("neighbors", () => {
	test("answers north, east, south, west in that order, off-map ones included", () => {
		expect(neighbors({ x: 0, y: 0 })).toEqual([
			{ x: 0, y: -1 },
			{ x: 1, y: 0 },
			{ x: 0, y: 1 },
			{ x: -1, y: 0 },
		]);
	});
});

describe("rectEdgeNeighbors", () => {
	let rect = { x: 2, y: 2, width: 3, height: 2 };

	test("counts two tiles per column and per row", () => {
		expect(rectEdgeNeighbors(rect)).toHaveLength(2 * rect.width + 2 * rect.height);
	});

	test("every tile touches the rectangle orthogonally and lies outside it", () => {
		for (let tile of rectEdgeNeighbors(rect)) {
			expect(rectContains(rect, tile)).toBe(false);
			expect(neighbors(tile).some((next) => rectContains(rect, next))).toBe(true);
		}
	});

	test("leaves out the diagonal corners", () => {
		let keys = new Set(rectEdgeNeighbors(rect).map(tileKey));
		expect(keys.size).toBe(10);
		for (let corner of [
			{ x: 1, y: 1 },
			{ x: 5, y: 1 },
			{ x: 1, y: 4 },
			{ x: 5, y: 4 },
		]) {
			expect(keys.has(tileKey(corner))).toBe(false);
		}
	});
});

describe("orthogonalPath", () => {
	test("a single tile is its own path", () => {
		expect(orthogonalPath({ x: 2, y: 2 }, { x: 2, y: 2 })).toEqual([{ x: 2, y: 2 }]);
	});

	test("a horizontal drag is a straight line in either direction", () => {
		expect(orthogonalPath({ x: 0, y: 1 }, { x: 3, y: 1 })).toEqual([
			{ x: 0, y: 1 },
			{ x: 1, y: 1 },
			{ x: 2, y: 1 },
			{ x: 3, y: 1 },
		]);
		expect(orthogonalPath({ x: 3, y: 1 }, { x: 0, y: 1 })).toEqual([
			{ x: 3, y: 1 },
			{ x: 2, y: 1 },
			{ x: 1, y: 1 },
			{ x: 0, y: 1 },
		]);
	});

	test("a vertical drag is a straight line", () => {
		expect(orthogonalPath({ x: 1, y: 3 }, { x: 1, y: 0 })).toEqual([
			{ x: 1, y: 3 },
			{ x: 1, y: 2 },
			{ x: 1, y: 1 },
			{ x: 1, y: 0 },
		]);
	});

	test("a wider drag runs horizontally first, then turns", () => {
		expect(orthogonalPath({ x: 0, y: 0 }, { x: 3, y: 1 })).toEqual([
			{ x: 0, y: 0 },
			{ x: 1, y: 0 },
			{ x: 2, y: 0 },
			{ x: 3, y: 0 },
			{ x: 3, y: 1 },
		]);
	});

	test("a taller drag runs vertically first, then turns", () => {
		expect(orthogonalPath({ x: 0, y: 0 }, { x: -1, y: 3 })).toEqual([
			{ x: 0, y: 0 },
			{ x: 0, y: 1 },
			{ x: 0, y: 2 },
			{ x: 0, y: 3 },
			{ x: -1, y: 3 },
		]);
	});

	test("every L-shape includes both ends, repeats no tile and steps one tile at a time", () => {
		let from = { x: 5, y: 5 };
		for (let to of [
			{ x: 9, y: 2 },
			{ x: 1, y: 8 },
			{ x: 7, y: 7 },
			{ x: 2, y: 2 },
			{ x: 5, y: 9 },
		]) {
			let path = orthogonalPath(from, to);
			expect(path[0]).toEqual(from);
			expect(path.at(-1)).toEqual(to);
			expect(path).toHaveLength(Math.abs(to.x - from.x) + Math.abs(to.y - from.y) + 1);
			expectContiguous(path);
		}
	});
});
