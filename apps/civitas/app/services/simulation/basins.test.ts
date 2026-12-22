/**
 * Tests for drainage basins: flow follows the steepest strictly lower neighbour with a fixed tie
 * order, basins group tiles by outlet, flats drain as one surface or pond as one pit, and a full
 * hollow spills into the basin beyond its pour point.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { DrainageReader } from "./basins";
import type { Point } from "./geometry";

import { basinsOf, buildDrainage, NO_FLOW, spillHeight, spillOf } from "./basins";

/** A reader over rows of heights, where `null` marks water at 0 m. */
function grid(rows: (number | null)[][]): DrainageReader & { set(p: Point, h: number): void } {
	let cells = rows.map((row) => [...row]);
	return {
		width: cells[0]!.length,
		height: cells.length,
		elevation: (p) => cells[p.y]![p.x] ?? 0,
		isWater: (p) => cells[p.y]![p.x] === null,
		set(p, h) {
			cells[p.y]![p.x] = h;
		},
	};
}

describe("buildDrainage", () => {
	test("land flows to its lowest lower neighbour and water is an outlet", () => {
		let reader = grid([
			[6, 4, 6],
			[4, 2, 4],
			[6, null, 6],
		]);
		let drainage = buildDrainage(reader);
		expect(drainage.flow[0]).toBe(1);
		expect(drainage.flow[4]).toBe(7);
		expect(drainage.flow[7]).toBe(NO_FLOW);
		expect([...drainage.outlet]).toEqual([7, 7, 7, 7, 7, 7, 7, 7, 7]);
	});

	test("ties go north, then east, south and west", () => {
		let reader = grid([
			[2, 2, 2],
			[2, 4, 2],
			[2, 2, 2],
		]);
		expect(buildDrainage(reader).flow[4]).toBe(1);
	});

	test("a hollow with no lower neighbour is a pit basin", () => {
		let reader = grid([
			[6, 6, 6, null],
			[6, 2, 6, null],
			[6, 6, 6, null],
		]);
		let drainage = buildDrainage(reader);
		let basins = basinsOf(drainage, reader);
		let hollow = basins.find((basin) => basin.outlet === 5)!;
		expect(hollow.pit).toBe(true);
		expect(hollow.lowest).toBe(2);
		expect(spillHeight(hollow, drainage, reader)).toBe(6);
	});

	test("a plain drains toward its edge as one surface", () => {
		let reader = grid([[4, 4, 4, 4, 2]]);
		let drainage = buildDrainage(reader);

		expect([...drainage.flow]).toEqual([1, 2, 3, 4, NO_FLOW]);
		expect([...drainage.outlet]).toEqual([4, 4, 4, 4, 4]);
	});

	test("a flat-floored hollow is one pit", () => {
		let reader = grid([
			[6, 6, 6, 6, null],
			[6, 2, 2, 6, null],
			[6, 6, 6, 6, null],
		]);
		let drainage = buildDrainage(reader);
		let hollow = basinsOf(drainage, reader).find((basin) => basin.tiles.includes(7));

		expect(hollow?.outlet).toBe(6);
		expect(hollow?.tiles).toEqual([0, 1, 2, 5, 6, 7, 10, 11, 12]);
		expect(hollow?.pit).toBe(true);
	});

	test("a whole map's drainage, basins and spills read each tile's height and water once", () => {
		let rows = Array.from({ length: 40 }, (_, y) =>
			Array.from({ length: 40 }, (_, x) => (x === 0 ? null : 2 * Math.floor((x + y) / 7))),
		);
		let base = grid(rows);
		let reads = { elevation: 0, water: 0 };
		let reader: DrainageReader = {
			width: base.width,
			height: base.height,
			elevation(point) {
				reads.elevation += 1;
				return base.elevation(point);
			},
			isWater(point) {
				reads.water += 1;
				return base.isWater(point);
			},
		};
		let drainage = buildDrainage(reader);
		for (let basin of basinsOf(drainage, reader)) spillOf(basin, drainage, reader);

		expect(reads).toEqual({ elevation: 40 * 40, water: 40 * 40 });
	});

	test("a full hollow spills into the basin beyond its pour point", () => {
		let reader = grid([[8, 2, 5, 1, 8]]);
		let drainage = buildDrainage(reader);
		let [upper] = basinsOf(drainage, reader);

		expect(upper?.outlet).toBe(1);
		expect(upper && spillOf(upper, drainage, reader)).toEqual({ height: 5, into: 3 });
	});
});
