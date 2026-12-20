/**
 * Tests for drainage basins: flow follows the steepest strictly lower neighbour with a fixed tie
 * order, basins group tiles by outlet, a raised ridge splits a basin, and an incremental rebuild
 * after a change equals a full one, so floods can trust basins kept up to date cheaply.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { DrainageReader } from "./basins";
import type { Point } from "./geometry";

import { basinsOf, buildDrainage, NO_FLOW, rebuildDrainage, spillHeight } from "./basins";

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
			[6, 6, 6],
			[6, 2, 6],
			[6, 6, 6],
		]);
		let drainage = buildDrainage(reader);
		let basins = basinsOf(drainage, reader);
		let hollow = basins.find((basin) => basin.outlet === 4)!;
		expect(hollow.pit).toBe(true);
		expect(hollow.lowest).toBe(2);
		expect(spillHeight(hollow, drainage, reader)).toBe(6);
	});
});

describe("rebuildDrainage", () => {
	test("a raised ridge splits a basin, and the incremental rebuild equals a full one", () => {
		let reader = grid([
			[12, 10, 8, 10, 12],
			[12, 10, 6, 10, 12],
			[12, 10, 4, 10, 12],
			[12, 10, 2, 10, 12],
			[12, 10, 0, 10, 12],
		]);
		let drainage = buildDrainage(reader);
		expect(basinsOf(drainage, reader)).toHaveLength(1);
		reader.set({ x: 2, y: 2 }, 14);
		rebuildDrainage(drainage, reader, { x: 2, y: 2, width: 1, height: 1 });
		let full = buildDrainage(reader);
		expect([...drainage.flow]).toEqual([...full.flow]);
		expect([...drainage.outlet]).toEqual([...full.outlet]);
		expect(basinsOf(drainage, reader).length).toBeGreaterThan(1);
	});

	test("matches a full rebuild after random edits", () => {
		let size = 12;
		let seed = 7;
		/** A small deterministic sequence for test heights. */
		function next() {
			seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
			return seed / 2_147_483_648;
		}
		let rows = Array.from({ length: size }, (_, y) =>
			Array.from({ length: size }, (_, x) =>
				x === size - 1 ? null : Math.floor(next() * 10) * 2 + y,
			),
		);
		let reader = grid(rows);
		let drainage = buildDrainage(reader);
		for (let edit = 0; edit < 40; edit++) {
			let x = Math.floor(next() * (size - 1));
			let y = Math.floor(next() * size);
			reader.set({ x, y }, Math.floor(next() * 20) * 2);
			rebuildDrainage(drainage, reader, { x, y, width: 1, height: 1 });
			let full = buildDrainage(reader);
			expect([...drainage.outlet]).toEqual([...full.outlet]);
		}
	});
});
