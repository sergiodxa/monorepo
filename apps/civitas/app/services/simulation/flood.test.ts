/**
 * Tests for flood extents: ponding holds exactly the excess volume and spills what rises past
 * the pour point, and a surge floods connected low land, follows a river inland and stops at a
 * raised embankment, so floods keep their volumes and respect defences the player builds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { SurgeReader } from "./flood";
import type { Point } from "./geometry";

import { pondBasin, spreadSurge } from "./flood";

const TILE_AREA = 100;

/** The points of a row of tiles. */
function row(length: number): Point[] {
	return Array.from({ length }, (_, x) => ({ x, y: 0 }));
}

/** A reader over rows of heights, where "S" is sea at 0 m and "W" is a river at the given cell. */
function coast(rows: (number | "S")[][], river: Point[] = []): SurgeReader {
	let isRiver = (p: Point) => river.some((r) => r.x === p.x && r.y === p.y);
	return {
		width: rows[0]!.length,
		height: rows.length,
		elevation(p) {
			let cell = rows[p.y]![p.x]!;
			return cell === "S" ? 0 : cell;
		},
		isSea: (p) => rows[p.y]![p.x] === "S",
		isWater: (p) => rows[p.y]![p.x] === "S" || isRiver(p),
	};
}

describe("pondBasin", () => {
	test("holds exactly the excess volume, filling the lowest tiles first", () => {
		let heights = [2, 4, 6, 8];
		let pond = pondBasin(row(4), (p) => heights[p.x]!, 300, TILE_AREA);
		expect(pond.ponded).toBeCloseTo(300);
		expect(pond.spilled).toBe(0);
		expect(pond.level).toBeCloseTo(4.5);
		expect(pond.tiles.map((tile) => tile.x)).toEqual([0, 1]);
		expect(pond.tiles[0]!.depth).toBeCloseTo(2.5);
	});

	test("spills what rises past the pour point", () => {
		let heights = [2, 2, 6];
		let pond = pondBasin(row(3), (p) => heights[p.x]!, 1_000, TILE_AREA, 4);
		expect(pond.level).toBe(4);
		expect(pond.ponded).toBeCloseTo(400);
		expect(pond.spilled).toBeCloseTo(600);
		expect(pond.ponded + pond.spilled).toBeCloseTo(1_000);
	});

	test("ponds nothing without excess", () => {
		let pond = pondBasin(row(3), () => 2, 0, TILE_AREA);
		expect(pond.tiles).toEqual([]);
		expect(pond.ponded).toBe(0);
	});
});

describe("spreadSurge", () => {
	test("floods connected land below the surge, with its depth", () => {
		let reader = coast([["S", 2, 4, 2]]);
		let flooded = spreadSurge(reader, 3);
		expect(flooded).toEqual([{ x: 1, y: 0, depth: 1 }]);
	});

	test("a raised embankment holds back the water behind it", () => {
		let open = coast([["S", 2, 2, 2]]);
		let leveed = coast([["S", 4, 2, 2]]);
		expect(spreadSurge(open, 3)).toHaveLength(3);
		expect(spreadSurge(leveed, 3)).toEqual([]);
	});

	test("a river below the surge carries it inland", () => {
		let reader = coast(
			[
				["S", 1, 6, 6],
				[6, 6, 6, 2],
				[6, 6, 6, 6],
			],
			[{ x: 1, y: 0 }],
		);
		expect(spreadSurge(reader, 3)).toEqual([]);
		let withChannel = coast(
			[
				["S", 1, 1, 1],
				[6, 6, 6, 2],
				[6, 6, 6, 6],
			],
			[
				{ x: 1, y: 0 },
				{ x: 2, y: 0 },
				{ x: 3, y: 0 },
			],
		);
		expect(spreadSurge(withChannel, 3)).toEqual([{ x: 3, y: 1, depth: 1 }]);
	});
});
