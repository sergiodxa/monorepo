/**
 * Tests for the per-building figures several rules share: how many households a building's
 * residents form, and the rent those households pay by the floor area of their dwellings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Building } from "./types";

import { households, monthlyRent } from "./indicators";

/** An operating building of `type` with `residents` living in it. */
function building(type: string, residents: number): Building {
	return {
		id: "b-1",
		type,
		x: 0,
		y: 0,
		width: 2,
		height: 2,
		owner: "a-businesses",
		status: "operating",
		network: 0,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents,
		workers: 0,
	};
}

describe("households", () => {
	test("a partly filled dwelling is still one household", () => {
		expect(households(building("house", 0))).toBe(0);
		expect(households(building("house", 1))).toBe(1);
		expect(households(building("house", 3))).toBe(1);
		expect(households(building("house", 4))).toBe(2);
		expect(households(building("house", 6))).toBe(2);
		expect(households(building("apartments", 60))).toBe(24);
	});

	test("buildings without homes hold no households", () => {
		expect(households(building("shop", 0))).toBe(0);
		expect(households(building("school", 0))).toBe(0);
	});
});

describe("monthlyRent", () => {
	test("charges each household its dwelling's floor area, however many share it", () => {
		expect(monthlyRent(building("house", 4), 10)).toBe(2 * 110 * 10);
		expect(monthlyRent(building("house", 6), 10)).toBe(2 * 110 * 10);
		expect(monthlyRent(building("apartments", 5), 10)).toBe(2 * 62 * 10);
	});

	test("a larger dwelling costs one household more", () => {
		let house = monthlyRent(building("house", 3), 9);
		let flat = monthlyRent(building("apartments", 2), 9);

		expect(house).toBeGreaterThan(flat);
	});
});
