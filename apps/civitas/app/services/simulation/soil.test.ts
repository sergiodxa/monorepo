/**
 * Tests for soil: generated ground gets sand on the shore, silt in the lowlands, wet clay beside
 * low water and loess on the plateau, reproducibly, and weak ground surcharges heavy buildings
 * for piled foundations while ground that bears the load costs nothing extra.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Point } from "./geometry";
import type { SoilGround } from "./soil";

import { SOIL, SOIL_CLASSES, foundationSurcharge, generateSoil, soilClass } from "./soil";

/**
 * A 12 × 4 strip: sea in the last column, sand before it, then lowland rising from 2 m to the
 * plateau at 26 m in the west.
 */
function strip(): SoilGround {
	return {
		width: 12,
		height: 4,
		elevation: (point: Point) => (point.x < 6 ? 26 : 2 * (11 - point.x)),
		isWater: (point: Point) => point.x === 11,
		isSand: (point: Point) => point.x === 10,
	};
}

/** The soil `generateSoil` lays on the strip from a seed, row-major. */
function soilOf(ground: SoilGround, seed: string): number[] {
	let codes: number[] = Array.from({ length: ground.width * ground.height }, () => SOIL.loess);
	generateSoil(ground, createRandom(seed), (point, code) => {
		codes[point.y * ground.width + point.x] = code;
	});
	return codes;
}

describe("generateSoil", () => {
	test("lays sand, silt, wet clay and loess by height and water", () => {
		let codes = soilOf(strip(), "soil");
		let row = codes.slice(0, 12);
		expect(row[11]).toBe(SOIL.alluvial);
		expect(row[10]).toBe(SOIL.sand);
		expect(row[0]).toBe(SOIL.loess);
		expect(row[6]).toBe(SOIL.loess);
		expect(
			row.slice(7, 10).every((code) => code === SOIL.alluvial || code === SOIL.hydromorphic),
		).toBe(true);
	});

	test("wet clay forms beside low water", () => {
		let ground: SoilGround = {
			width: 3,
			height: 1,
			elevation: () => 2,
			isWater: (point) => point.x === 2,
			isSand: () => false,
		};
		expect(soilOf(ground, "wet")[1]).toBe(SOIL.hydromorphic);
	});

	test("the same seed lays the same soil", () => {
		expect(soilOf(strip(), "a")).toEqual(soilOf(strip(), "a"));
	});
});

describe("soil classes", () => {
	test("every class keeps its code, and unknown codes read as loess", () => {
		for (let [code, soil] of Object.entries(SOIL_CLASSES)) expect(soil.code).toBe(Number(code));
		expect(soilClass(99)).toBe(SOIL_CLASSES[SOIL.loess]);
	});

	test("heavy buildings pay to pile into weak ground", () => {
		expect(foundationSurcharge(100, [SOIL.loess, SOIL.loess], 900)).toBe(0);
		expect(foundationSurcharge(100, [SOIL.loess, SOIL.alluvial], 900)).toBe(180 * 900);
		expect(foundationSurcharge(40, [SOIL.alluvial], 900)).toBe(0);
		expect(foundationSurcharge(100, [SOIL.alluvial, SOIL.hydromorphic], 900)).toBe(260 * 900);
	});
});
