/**
 * Tests for the junction assignment's gravity weights: rebuilding each district's trips from the
 * stored column weights gives the doubly constrained model's trips, which a week of junction
 * assignment depends on to spread commutes the way the exact assignment does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { distribute } from "./traffic";
import { gravityColumns } from "./traffic-run";

/** Three districts, one without homes, one cut off from another. */
const PRODUCTIONS = [120, 0, 80, 40];
const ATTRACTIONS = [30, 90, 0, 120];
const MINUTES = [
	[0, 6, 9, 14],
	[6, 0, 5, Infinity],
	[9, 5, 0, 7],
	[14, Infinity, 7, 0],
];
const BETA = 0.08;

describe("gravityColumns", () => {
	test("rebuilds the doubly constrained model's trips row by row", () => {
		let columns = gravityColumns(PRODUCTIONS, ATTRACTIONS, MINUTES, BETA);
		let expected = distribute(PRODUCTIONS, ATTRACTIONS, MINUTES, BETA, true);
		PRODUCTIONS.forEach((production, from) => {
			let weights = columns.map((column, to) => {
				let minutes = MINUTES[from]?.[to] ?? Infinity;
				return Number.isFinite(minutes) ? column * Math.exp(-BETA * minutes) : 0;
			});
			let sum = weights.reduce((a, b) => a + b, 0);
			weights.forEach((weight, to) => {
				let trips = sum > 0 ? (weight * production) / sum : 0;
				expect(trips).toBeCloseTo(expected[from]?.[to] ?? 0, 9);
			});
		});
	});

	test("a district with neither homes nor jobs weighs nothing", () => {
		let columns = gravityColumns(
			[10, 0, 0],
			[0, 0, 10],
			[
				[0, 1, 2],
				[1, 0, 1],
				[2, 1, 0],
			],
			BETA,
		);
		expect(columns[1]).toBe(0);
		expect(columns[2]).toBeGreaterThan(0);
	});
});
