/**
 * Tests for the air and noise fields: the plume falls with the square of distance and leans
 * downwind, a stamp and its removal leave the background exactly, and
 * noise adds on an energy scale, so the incremental fields stay faithful to their sources.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	AIR_CELL_TILES,
	airKernel,
	airTaps,
	decibels,
	Field,
	lineSegmentEnergy,
	lineSourceLevel,
	noiseLineTaps,
	noisePointTaps,
	PLUME_FACTOR,
	pointSourceLevel,
	soundEnergy,
} from "./environment";

/** Metres along one cell on a map of 10 m tiles. */
const CELL_METRES = AIR_CELL_TILES * 10;

describe("airKernel", () => {
	test("falls with the square of distance in calm air", () => {
		let kernel = airKernel(CELL_METRES);
		let weightAt = (dx: number, dy: number) =>
			kernel.find((entry) => entry.dx === dx && entry.dy === dy)?.weight ?? 0;

		expect(weightAt(0, 2) / weightAt(0, 4)).toBeCloseTo(4, 12);
		expect(weightAt(1, 0)).toBeCloseTo(PLUME_FACTOR / CELL_METRES ** 2, 12);
		expect(Number.isFinite(weightAt(0, 0))).toBe(true);
	});

	test("leans downwind and keeps crosswind cells even", () => {
		let kernel = airKernel(CELL_METRES, { x: 4, y: 0 });
		let weightAt = (dx: number, dy: number) =>
			kernel.find((entry) => entry.dx === dx && entry.dy === dy)?.weight ?? 0;
		expect(weightAt(0, 0)).toBeGreaterThan(weightAt(0, 2));
		expect(weightAt(3, 0)).toBeCloseTo(3 * weightAt(-3, 0), 12);
		expect(weightAt(0, 3)).toBeCloseTo(weightAt(0, -3), 12);
	});
});

describe("Field", () => {
	test("returns to the background after a stamp is removed", () => {
		let field = new Field(32, 24, 14);
		let kernel = airKernel(CELL_METRES, { x: 3, y: 1 });
		let factory = airTaps(10, 10, 1.2, kernel, 4);
		let generator = airTaps(12, 9, 2, kernel, 4);
		field.stamp(factory);
		field.stamp(generator);
		expect(field.get(10, 10)).toBeGreaterThan(14);
		field.stamp(factory, -1);
		field.stamp(generator, -1);
		for (let cellY = 0; cellY < field.height; cellY++) {
			for (let cellX = 0; cellX < field.width; cellX++) {
				expect(field.get(cellX, cellY)).toBe(14);
			}
		}
	});

	test("stamps removed in another order still leave exactly the background", () => {
		let field = new Field(32, 24, 14);
		let kernel = airKernel(CELL_METRES, { x: 1, y: -2 });
		let stamps = [0, 1, 2, 3].map((index) => airTaps(8 + index, 12, 0.37 * (index + 1), kernel, 3));
		for (let taps of stamps) field.stamp(taps);
		for (let taps of [...stamps].reverse()) field.stamp(taps, -1);

		expect(field.get(9, 12)).toBe(14);
	});

	test("never reads below zero", () => {
		let field = new Field(2, 2, 1);
		field.stamp([{ cellX: 0, cellY: 0, amount: 3 }], -1);

		expect(field.get(0, 0)).toBe(0);
	});

	test("drops taps off the grid and answers the background there", () => {
		let field = new Field(4, 4, 2);
		field.stamp([
			{ cellX: -1, cellY: 0, amount: 5 },
			{ cellX: 1, cellY: 1, amount: 3 },
		]);
		expect(field.get(-1, 0)).toBe(2);
		expect(field.get(1, 1)).toBe(5);
	});
});

describe("airTaps", () => {
	test("a factory's 1.2 kg a day adds a few µg/m³ in the next cell in a 3 m/s wind", () => {
		let [tap] = airTaps(0, 0, 1.2, [{ dx: 1, dy: 0, weight: PLUME_FACTOR / CELL_METRES ** 2 }], 3);

		expect(tap?.amount).toBeCloseTo(
			(((1.2 * 1e9) / 86_400) * PLUME_FACTOR) / (3 * CELL_METRES ** 2),
			9,
		);
		expect(tap?.amount).toBeGreaterThan(2);
		expect(tap?.amount).toBeLessThan(10);
	});

	test("disperses less in calm air than in wind", () => {
		let kernel = [{ dx: 0, dy: 0, weight: 1 }];
		let calm = airTaps(0, 0, 1, kernel, 0)[0]?.amount ?? 0;
		let windy = airTaps(0, 0, 1, kernel, 5)[0]?.amount ?? 0;
		expect(calm).toBeGreaterThan(windy);
		expect(Number.isFinite(calm)).toBe(true);
	});
});

describe("noise", () => {
	test("two equal sources add 3 dB", () => {
		let one = soundEnergy(60);
		expect(decibels(one + one)).toBeCloseTo(60 + 10 * Math.log10(2), 9);
	});

	test("silence has no level", () => {
		expect(decibels(0)).toBe(-Infinity);
	});

	test("a point source falls 6 dB per doubling of distance", () => {
		expect(pointSourceLevel(100, 10) - pointSourceLevel(100, 20)).toBeCloseTo(
			20 * Math.log10(2),
			9,
		);
		expect(pointSourceLevel(100, 1)).toBe(89);
	});

	test("point taps fall with distance and stay finite at the source", () => {
		let field = new Field(25, 25);
		field.stamp(noisePointTaps(12, 12, 100, CELL_METRES));
		let at = (cellX: number) => decibels(field.get(cellX, 12));
		expect(Number.isFinite(at(12))).toBe(true);
		expect(at(12)).toBeGreaterThan(at(14));
		expect(at(14)).toBeGreaterThan(at(20));
	});

	test("stretches laid end to end approach the endless line", () => {
		let receiver = { x: 0, y: 50 };
		let total = 0;
		for (let start = -100_000; start < 100_000; start += 10) {
			total += lineSegmentEnergy(80, receiver, { x: start, y: 0 }, { x: start + 10, y: 0 }, 5);
		}
		expect(decibels(total)).toBeCloseTo(lineSourceLevel(80, 50), 2);
	});

	test("line taps fall with distance from the road", () => {
		let field = new Field(25, 25);
		field.stamp(noiseLineTaps({ x: 480, y: 500 }, { x: 520, y: 500 }, 80, CELL_METRES));
		let at = (cellY: number) => decibels(field.get(12, cellY));
		expect(at(12)).toBeGreaterThan(at(15));
		expect(at(15)).toBeGreaterThan(at(20));
	});
});
