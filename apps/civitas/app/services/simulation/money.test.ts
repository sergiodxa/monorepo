/**
 * Tests for money as whole centavos: amounts priced in currency units round once to the centavo
 * grid, half to even, and stocks converted back read as currency units.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { CENTAVOS_PER_UNIT, roundCentavos, toCentavos, toUnits } from "./money";

describe("toCentavos", () => {
	test("converts currency units to whole centavos", () => {
		expect(CENTAVOS_PER_UNIT).toBe(100);
		expect(toCentavos(18_000)).toBe(1_800_000);
		expect(toCentavos(0.14)).toBe(14);
		expect(toCentavos(12.34)).toBe(1_234);
	});

	test("rounds an amount between centavos half to even", () => {
		expect(toCentavos(0.005)).toBe(0);
		expect(toCentavos(0.015)).toBe(2);
		expect(toCentavos(0.025)).toBe(2);
		expect(toCentavos(1.006)).toBe(101);
		expect(toCentavos(-0.015)).toBe(-2);
	});

	test("keeps every centavo of a national budget", () => {
		expect(toCentavos(12_345_678_901.23)).toBe(1_234_567_890_123);
	});

	test("answers zero for an amount that is no number", () => {
		expect(toCentavos(Number.NaN)).toBe(0);
		expect(toCentavos(Infinity)).toBe(0);
	});
});

describe("roundCentavos", () => {
	test("rounds a computed centavo amount to a whole one, half to even", () => {
		expect(roundCentavos(1_234.5)).toBe(1_234);
		expect(roundCentavos(1_235.5)).toBe(1_236);
		expect(roundCentavos(99.4)).toBe(99);
		expect(roundCentavos(99.6)).toBe(100);
		expect(roundCentavos(-2.5)).toBe(-2);
	});
});

describe("toUnits", () => {
	test("reads centavos as currency units", () => {
		expect(toUnits(1_800_000)).toBe(18_000);
		expect(toUnits(14)).toBe(0.14);
	});
});
